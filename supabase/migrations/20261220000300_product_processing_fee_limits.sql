alter table public.bank_products
    add column processing_fee_min_aed numeric(14,2),
    add column processing_fee_max_aed numeric(14,2),
    add constraint processing_fee_limits_valid check (
        processing_fee_min_aed between 0 and 999999999999.99
        and processing_fee_max_aed between 0 and 999999999999.99
        and processing_fee_min_aed <= processing_fee_max_aed
    );
