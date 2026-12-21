import assert from 'node:assert/strict';
import { DEMO_DEBTS } from '../lib/demo-data';
import { quoteProduct, type BankProduct } from '../lib/quotes';
import { strategies } from '../lib/strategy';

const loans = DEMO_DEBTS.map(d => ({
    id: d.id, bank_name: d.bankName, loan_type: d.loanType, interest_rate: d.annualRate,
    remaining_amount: d.remainingAmount, monthly_emi: d.monthlyPayment, tenure_months: d.remainingMonths,
}));
const product: BankProduct = {
    id: 'personal', name: 'Personal', product_type: 'personal',
    bank: { id: 'bank', name: 'Bank', is_islamic: false },
    interest_rate_min: 12, interest_rate_max: null, processing_fee_pct: 0,
    min_tenure_months: 12, max_tenure_months: 48, min_amount: null, max_amount: null,
    early_settlement_fee_pct: null, features: [],
};
// Force each of the seven demo subsets to be the only matching amount.
for (let mask = 1; mask <= 7; mask++) {
    const selected = loans.filter((_, i) => mask & (1 << i));
    const amount = selected.reduce((sum, loan) => sum + loan.remaining_amount, 0);
    const offer = { ...product, interest_rate_min: 0, min_amount: amount, max_amount: amount };
    const result = strategies(loans, [offer], null);
    assert.deepEqual(result.save?.quote, quoteProduct(selected, offer));
    assert.equal(result.simplify?.loans.length ?? 1, selected.length);
    assert.ok(result.hasQuotes && !result.skippedProcessing && !result.limited);
}
const result = strategies(loans, [product], null);
assert.deepEqual(result.save?.quote.debtIds, [loans[1].id]);
assert.ok(result.save?.quote.warnings.length);
assert.ok(result.relief && result.relief.quote.netSavings < 0);
const loss = strategies([loans[0]], [product], null);
assert.equal(loss.save, null);
assert.ok(loss.relief && loss.relief.quote.netSavings < 0);
assert.equal(loss.simplify, null);
for (const change of [{ processing_fee_pct: null }, { interest_rate_min: null },
    { bank: { ...product.bank, min_salary: 5000 } }, { product_type: 'auto' }]) {
    assert.equal(strategies(loans, [{ ...product, ...change }], null).hasQuotes, false);
}
assert.equal(strategies([], [product], null).hasQuotes, false);
assert.equal(strategies([{ ...loans[0], monthly_emi: -1 }], [product], null).hasQuotes, false);
const offers = [product, { ...product, id: 'a' }];
const tied = strategies(loans, offers, null);
assert.equal(tied.save?.product.id, 'a');
assert.deepEqual(tied, strategies([...loans].reverse(), offers.reverse(), null));
assert.ok(strategies(Array.from({ length: 40 }, (_, i) => ({ ...loans[0], id: String(i) })), [product], null).limited);

const unknown = { ...product, id: 'unknown', processing_fee_pct: null };
assert.ok(strategies(loans, [unknown], null).skippedProcessing);
assert.deepEqual(strategies(loans, [unknown, product], null), { ...result, skippedProcessing: true });
