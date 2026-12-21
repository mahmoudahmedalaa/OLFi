-- Retain the legacy FK for existing clients and rows. Verify every selected
-- facility on insert, without requiring historical loans to remain active.
alter table public.refinance_applications
    add column user_loan_ids uuid[],
    add column quote_snapshot jsonb,
    add constraint application_quote_selection check (
        (user_loan_ids is null and quote_snapshot is null) or
        (user_loan_ids is not null and cardinality(user_loan_ids) > 0
         and user_loan_id is not distinct from user_loan_ids[1]
         and quote_snapshot is not null
         and (quote_snapshot->'debtIds') is not distinct from to_jsonb(user_loan_ids)
         and selected_tenure_months is not null
         and (quote_snapshot->'months') is not distinct from to_jsonb(selected_tenure_months))
    );

alter table public.refinance_applications
    drop constraint refinance_applications_user_loan_id_fkey,
    add foreign key (user_loan_id) references public.user_loans(id) on delete no action;

drop policy "Users can create own applications" on public.refinance_applications;
revoke insert, update, delete, truncate on public.refinance_applications from public, anon, authenticated;

-- The Edge function computes p_quote. Lock and recheck its inputs before saving.
create function public.submit_refinance(
    p_user uuid, p_loans jsonb, p_salary numeric, p_product jsonb, p_quote jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
    ids uuid[];
    product uuid := (p_product->>'id')::uuid;
    application uuid;
begin
    -- Serialize retries by this applicant, even for overlapping selections.
    perform 1 from public.profiles
    where id = p_user and salary is not distinct from p_salary for update;
    if not found then
        raise sqlstate 'PT409' using message = 'Profile changed';
    end if;

    select array_agg(locked.id order by locked.id) into ids from (
        select l.id from public.user_loans l
        where l.user_id = p_user and l.status = 'active'
          and exists (
              select 1 from jsonb_array_elements(p_loans) as submitted(item)
              where to_jsonb(l) @> item
                and item->>'remaining_as_of' = p_quote->>'valuationDate'
          )
        order by l.id for share
    ) locked;
    if ids is null or cardinality(ids) <> jsonb_array_length(p_loans)
       or p_quote->>'valuationDate' is distinct from (now() at time zone 'UTC')::date::text then
        raise sqlstate 'PT409' using message = 'Loans changed';
    end if;

    perform 1 from public.bank_products p join public.banks b on b.id = p.bank_id
    where p.id = product and p.is_active and p.product_type = 'personal'
      and to_jsonb(p) @> (p_product - 'bank')
      and to_jsonb(b) @> (p_product->'bank')
    for share of p,b;
    if not found then
        raise sqlstate 'PT409' using message = 'Product changed';
    end if;

    if exists (
        select 1 from public.refinance_applications
        where user_id = p_user and bank_product_id = product
          and status <> 'rejected'
          and coalesce(user_loan_ids, array[user_loan_id]) = ids
    ) then
        raise sqlstate 'PT409' using message = 'Already submitted';
    end if;
    insert into public.refinance_applications (
        user_id, user_loan_id, user_loan_ids, bank_product_id, selected_tenure_months,
        monthly_savings, total_savings, new_rate, new_emi, quote_snapshot
    ) values (
        p_user, ids[1], ids, product, (p_quote->>'months')::integer,
        (p_quote->>'monthlySavings')::numeric, (p_quote->>'netSavings')::numeric,
        (p_quote->>'annualRate')::numeric, (p_quote->>'monthlyPayment')::numeric, p_quote
    ) returning id into application;
    return application;
end;
$$;
revoke all on function public.submit_refinance(uuid,jsonb,numeric,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.submit_refinance(uuid,jsonb,numeric,jsonb,jsonb) to service_role;
