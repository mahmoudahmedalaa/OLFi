import { handler } from "./handler.ts";
import { compareProduct } from "../_shared/refinance.ts";

const user = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const a = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const b = "cccccccc-cccc-cccc-cccc-cccccccccccc";
function assert(ok: unknown) {
  if (!ok) throw Error("Unexpected result");
}
const loan = {
  id: a,
  user_id: user,
  status: "active",
  remaining_amount: 12000,
  monthly_emi: 1000,
  interest_rate: 0,
  tenure_months: 12,
  loan_type: "personal",
  remaining_as_of: new Date().toISOString().slice(0, 10),
  settlement_fee_aed: 0,
};
const product = {
  id: b,
  name: "Personal",
  bank: { id: a, name: "Bank", is_islamic: false, min_salary: 5000 },
  min_amount: 10000,
  max_amount: 25000,
  min_tenure_months: 6,
  max_tenure_months: 24,
  interest_rate_min: 4,
  interest_rate_max: 8,
  processing_fee_pct: 1,
};
function run(body: unknown, loans = [loan], token = "ok", limits = {}) {
  function mock(input: string, init: RequestInit) {
    const url = new URL(String(input));
    if (url.pathname === "/rest/v1/rpc/submit_refinance") {
      assert(
        new Headers(init.headers).get("authorization") === "Bearer secret" &&
          init.method === "POST",
      );
      const data = JSON.parse(String(init.body));
      assert(
        data.p_user === user && data.p_quote.principal === 12000 &&
          data.p_product.id === b && !data.status,
      );
      return Response.json(a);
    }
    assert(
      new Headers(init?.headers).get("authorization") === "Bearer " + token,
    );
    assert(!init?.method || init.method === "GET");
    const q = url.searchParams;
    switch (url.pathname) {
      case "/auth/v1/user":
        return Response.json({ id: user }, {
          status: token === "ok" ? 200 : 401,
        });
      case "/rest/v1/user_loans":
        assert(
          q.get("status") === "eq.active" &&
            q.get("user_id") === "eq." + user && q.get("id")?.includes(a),
        );
        return Response.json(loans);
      case "/rest/v1/profiles":
        assert(q.get("id") === "eq." + user);
        return Response.json([{ salary: 5000 }]);
      case "/rest/v1/bank_products":
        assert(q.get("is_active") === "eq.true");
        assert(q.get("select")?.includes("processing_fee_min_aed,processing_fee_max_aed"));
        return Response.json([{ ...product, ...limits }, { ...product, min_amount: 26000 }, {
          ...product,
          bank: { ...product.bank, min_salary: 5001 },
        }]);
      default:
        throw Error("Unexpected query");
    }
  }
  return handler(
    "https://mock.invalid",
    "anon",
    (input, init) => Promise.resolve(mock(input, init)),
    "secret",
  )(
    new Request("https://mock.invalid", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { authorization: "Bearer " + token },
    }),
  );
}
Deno.test("legacy request uses stored amount and midpoint, preserves negative savings", async () => {
  const res = await run({
    user_id: user,
    user_loan_id: a,
    requested_amount: 1,
    salary: 999999,
  });
  const offers = await res.json();
  assert(offers.length === 1);
  const [o] = offers;
  assert(
    o.approved_amount === 12000 && o.interest_rate === 6 &&
      o.total_savings < 0 && o.monthly_savings > 0 && o.warnings.length,
  );
});
Deno.test("two loans with shorter term match the shared calculator", async () => {
  const res = await run({ user_loan_ids: [b, a], tenure_months: 6 }, [loan, {
    ...loan,
    id: b,
  }]);
  const [o] = await res.json();
  const expected = compareProduct(
    [a, b].map((id) => ({
      id,
      balance: 12000,
      annualRate: 0,
      monthlyPayment: 1000,
      remainingMonths: 12,
      kind: "personal",
      remainingAsOf: loan.remaining_as_of,
      settlementFee: 0,
      settlementFeeTreatment: "upfront" as const,
    })),
    { minRate: 4, maxRate: 8, minMonths: 6, maxMonths: 24, processingPct: 1 },
    o.quote.valuationDate,
    6,
  );
  assert(
    JSON.stringify(o.quote) === JSON.stringify({
      ...expected,
      productId: b,
      productName: product.name,
      bankId: a,
      bankName: product.bank.name,
    }) &&
      o.monthly_savings < 0 && o.total_savings < 0,
  );
});
Deno.test("auth, ownership, completeness and limits", async () => {
  assert((await run({}, [], "bad")).status === 401);
  assert((await run({ user_id: a })).status === 403);
  assert((await run({ user_loan_ids: [a, a] })).status === 400);
  assert((await run({ user_loan_ids: [a, b] })).status === 404);
  for (const row of [{ ...loan, status: "closed" }, { ...loan, user_id: b }]) {
    assert((await run({ user_loan_id: a }, [row])).status === 404);
  }
  assert(
    (await (await run({ user_loan_id: a, tenure_months: 25 })).json())
      .length === 0,
  );
});
Deno.test("trusted submit rejects stale terms and ignores caller status", async () => {
  const params = { user_loan_ids: [a], tenure_months: 12 };
  const [offer] = await (await run(params)).json();
  const body = {
    ...params,
    action: "submit",
    product_id: b,
    expected_quote: offer.quote,
    status: "approved",
  };
  for (const changed of [
    { productId: a },
    { productName: "Other" },
    { bankId: b },
    { bankName: "Other" },
  ]) {
    const expected_quote = { ...offer.quote, ...changed };
    assert((await run({ ...body, expected_quote })).status === 409);
  }
  assert((await (await run(body)).json()).id === a);
  assert(
    (await run({ ...body, expected_quote: { ...offer.quote, principal: 1 } }))
      .status === 409,
  );
  assert((await run(body, [])).status === 404);
});
Deno.test("stale balances can be compared but cannot be submitted even with an exact quote", async () => {
  const params = { user_loan_ids: [a], tenure_months: 12 };
  const loans = [{
    ...loan,
    remaining_as_of: "2000-01-01",
    settlement_fee_aed: 300,
  }];
  const [offer] = await (await run(params, loans)).json();
  const [fresh] = await (await run(params)).json();
  assert(offer.quote.netSavings === fresh.quote.netSavings - 300);
  assert(
    (await run({
      ...params,
      action: "submit",
      product_id: b,
      expected_quote: offer.quote,
    }, loans)).status === 409,
  );
});

Deno.test("product processing fees respect optional limits and explicit zero", async () => {
  for (const [limits, expected] of [
    [{}, 120],
    [{ processing_fee_min_aed: 150.25 }, 150.25],
    [{ processing_fee_max_aed: 100 }, 100],
    [{ processing_fee_max_aed: 0 }, 0],
  ] as const) {
    const res = await run({ user_loan_id: a }, [loan], "ok", limits);
    const [offer] = await res.json();
    assert(offer.processing_fee_aed === expected);
  }
});
