import { compareProduct } from "../_shared/refinance.ts";

interface Loan {
  id: string;
  user_id: string;
  status: string;
  loan_type: string;
  settlement_fee_aed: number | null;
  remaining_as_of: string | null;
  remaining_amount: number;
  interest_rate: number;
  monthly_emi: number;
  tenure_months: number;
}
interface Product {
  name: string;
  id: string;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
  min_tenure_months: number | null;
  max_tenure_months: number | null;
  processing_fee_min_aed?: number | null;
  processing_fee_max_aed?: number | null;
  processing_fee_pct: number | null;
  early_settlement_fee_pct: number | null;
  min_amount: number | null;
  max_amount: number | null;
  bank: { id: string; name: string; is_islamic: boolean; min_salary: number | null } | null;
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};
const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: cors });
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function canonical(value: unknown): string {
  return JSON.stringify(
    value,
    (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
        : v,
  );
}
export function handler(
  url: string,
  apikey: string,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
  serviceKey?: string,
) {
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return fail(405, "Use POST");
    const authorization = req.headers.get("Authorization");
    if (!authorization?.match(/^Bearer \S+$/i)) {
      return fail(401, "Sign in again");
    }
    const headers = { authorization, apikey };
    try {
      const auth = await request(url + "/auth/v1/user", { headers });
      if (!auth.ok) return fail(401, "Sign in again");
      const { id } = await auth.json();
      if (typeof id !== "string" || !uuid.test(id)) {
        return fail(401, "Sign in again");
      }
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return fail(400, "Invalid request");
      }
      if (body.user_id !== undefined && body.user_id !== id) {
        return fail(403, "Invalid account");
      }
      const { user_loan_ids, user_loan_id, tenure_months: months } = body;
      const selected = user_loan_ids === undefined
        ? [user_loan_id]
        : user_loan_ids;
      if (
        (user_loan_ids !== undefined && user_loan_id !== undefined) ||
        !Array.isArray(selected) || !selected.length || selected.length > 500 ||
        selected.some((x) => typeof x !== "string" || !uuid.test(x))
      ) return fail(400, "Select valid loans");
      const ids: string[] = selected.map((x) => x.toLowerCase()).sort();
      if (new Set(ids).size !== ids.length) return fail(400, "Duplicate loan");
      if (
        months !== undefined &&
        (!Number.isInteger(months) || months < 1 || months > 1200)
      ) return fail(400, "Invalid term");

      const submit = body.action === "submit";
      if (
        submit &&
        (!user_loan_ids || !months || typeof body.product_id !== "string" ||
          !uuid.test(body.product_id) || !body.expected_quote)
      ) return fail(400, "Invalid submission");
      // Forward the caller token so RLS applies to every read.
      const rows = async <T>(
        table: string,
        params: Record<string, string>,
      ): Promise<T[]> => {
        const response = await request(
          url + "/rest/v1/" + table + "?" + new URLSearchParams(params),
          { headers },
        );
        if (!response.ok) throw new Error("Read failed");
        return response.json();
      };
      const loans = await rows<Loan>("user_loans", {
        select:
          "id,user_id,status,loan_type,remaining_amount,interest_rate,monthly_emi,tenure_months,remaining_as_of,settlement_fee_aed",
        user_id: "eq." + id,
        status: "eq.active",
        id: "in.(" + ids.join(",") + ")",
        order: "id.asc",
      });
      if (
        loans.length !== ids.length ||
        loans.some((l, i) =>
          l.id !== ids[i] || l.user_id !== id || l.status !== "active"
        )
      ) return fail(404, "Selected loans unavailable");
      const debts = loans.map((l) => ({
        id: l.id,
        balance: l.remaining_amount,
        annualRate: l.interest_rate,
        monthlyPayment: l.monthly_emi,
        remainingMonths: l.tenure_months,
        kind: l.loan_type,
        settlementFee: l.settlement_fee_aed ?? undefined,
        settlementFeeTreatment: "upfront" as const,
        remainingAsOf: l.remaining_as_of ?? null,
      }));
      const [profile] = await rows<{ salary: number | null }>("profiles", {
        select: "salary",
        id: "eq." + id,
      });
      const products = await rows<Product>("bank_products", {
        select:
          "id,name,interest_rate_min,interest_rate_max,min_tenure_months,max_tenure_months,processing_fee_pct,processing_fee_min_aed,processing_fee_max_aed,early_settlement_fee_pct,min_amount,max_amount,bank:banks!bank_products_bank_id_fkey(id,name,is_islamic,min_salary)",
        is_active: "eq.true",
        product_type: "eq.personal",
      });
      const today = new Date().toISOString().slice(0, 10);
      const offers = products.flatMap((p) => {
        if (!p.bank || (profile?.salary ?? 0) < (p.bank.min_salary ?? 0)) {
          return [];
        }
        let quote;
        try {
          quote = compareProduct(
            debts,
            {
              minRate: p.interest_rate_min,
              maxRate: p.interest_rate_max,
              minMonths: p.min_tenure_months,
              maxMonths: p.max_tenure_months,
              minFee: p.processing_fee_min_aed ?? undefined,
              maxFee: p.processing_fee_max_aed ?? undefined,
              processingPct: p.processing_fee_pct,
              minAmount: p.min_amount,
              maxAmount: p.max_amount,
            },
            today,
            months,
          );
        } catch {
          return [];
        }
        return [{
          provider_id: p.id,
          bank_name: p.bank.name,
          is_islamic: p.bank.is_islamic,
          user_loan_ids: ids,
          approved_amount: quote.principal,
          interest_rate: quote.annualRate,
          tenure_months: quote.months,
          monthly_emi: quote.monthlyPayment,
          processing_fee_aed: quote.processingFee,
          early_settlement_fee_pct: p.early_settlement_fee_pct,
          monthly_savings: quote.monthlySavings,
          total_savings: quote.netSavings,
          warnings: quote.warnings,
          quote: {
            ...quote,
            productId: p.id,
            productName: p.name,
            bankId: p.bank.id,
            bankName: p.bank.name,
          },
        }];
      }).sort((a, b) =>
        b.total_savings - a.total_savings ||
        a.provider_id.localeCompare(b.provider_id)
      );
      if (submit) {
        const offer = offers.find((o) => o.provider_id === body.product_id);
        if (
          !offer || !profile || loans.some((l) =>
            l.remaining_as_of !== today
          ) ||
          canonical(offer.quote) !== canonical(body.expected_quote)
        ) return fail(409, "Offer changed. Compare again");
        if (!serviceKey) return fail(503, "Submission unavailable");
        const response = await request(url + "/rest/v1/rpc/submit_refinance", {
          method: "POST",
          headers: {
            apikey: serviceKey,
            authorization: "Bearer " + serviceKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            p_user: id,
            p_loans: loans,
            p_salary: profile.salary,
            p_product: products.find((p) => p.id === offer.provider_id),
            p_quote: offer.quote,
          }),
        });
        if (response.status === 409) {
          return fail(
            409,
            "Application already submitted or offer changed. Check your applications",
          );
        }
        if (!response.ok) return fail(503, "Submission unavailable");
        const application = await response.json();
        if (typeof application !== "string" || !uuid.test(application)) {
          return fail(503, "Check your applications");
        }
        return Response.json({ id: application }, { headers: cors });
      }
      return Response.json(offers, { headers: cors });
    } catch {
      return fail(500, "Unable to compare offers");
    }
  };
}
