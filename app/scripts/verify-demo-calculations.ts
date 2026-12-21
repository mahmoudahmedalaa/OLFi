import assert from 'node:assert/strict';
import { DEMO_DEBTS } from '../lib/demo-data';
import { quoteKey, quoteProduct, rankQuotes, type BankProduct } from '../lib/quotes';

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
const pair = loans.slice(0, 2);
const quote = quoteProduct(pair, product);
assert.deepEqual(quote.debtIds, pair.map(l => l.id));
assert.ok(quote.incomplete && quote.warnings.some(w => /card/i.test(w)));
assert.equal(quote.timeline[48].oldPayment, 0);
assert.equal(quote.timeline[48].cumulativeSavings, quote.netSavings);
assert.notEqual(quoteKey(quote), quoteKey(quoteProduct(loans, product)));
for (const changed of [{ id: 'other' }, { name: 'Other' },
    { bank: { ...product.bank, id: 'other' } }, { bank: { ...product.bank, name: 'Other' } }]) {
    assert.notEqual(quoteKey(quote), quoteKey(quoteProduct(pair, { ...product, ...changed })));
}
assert.throws(() => quoteProduct(pair, product, 11));
assert.equal(quoteProduct(pair, product, 24).months, 24);
for (const change of [{ interest_rate_min: null }, { max_tenure_months: null },
    { processing_fee_pct: null }, { product_type: 'auto' }]) {
    assert.deepEqual(rankQuotes(pair, [{ ...product, ...change }]), []);
}
const short = pair.map(l => ({ ...l, remaining_amount: 10000, tenure_months: 12, monthly_emi: 900, interest_rate: 0 }));
const ranked = rankQuotes(short, [product, { ...product, id: 'zero', interest_rate_min: 0 }]);
assert.equal(ranked[0].product.id, 'zero');
assert.ok(ranked[1].quote.monthlySavings > 0 && ranked[1].quote.netSavings < 0);
assert.equal(ranked[1].quote.totalOld, 20000);
const minimum = { ...product, bank: { ...product.bank, min_salary: 5000 } };
assert.equal(rankQuotes(pair, [minimum]).length, 0);
assert.equal(rankQuotes(pair, [minimum], 4999).length, 0);
assert.equal(rankQuotes(pair, [minimum], 5000).length, 1);
assert.ok(quote.warnings.some(w => /unconfirmed/.test(w)));
const confirmed = pair.map(l => ({ ...l, remaining_as_of: quote.valuationDate, settlement_fee_aed: 10 }));
const withFee = quoteProduct(confirmed, product);
assert.equal(withFee.timeline[0].newPayment, withFee.processingFee + 20);
assert.equal(withFee.netSavings, quote.netSavings - 20);
assert.ok(!withFee.warnings.some(w => /unconfirmed|unknown settlement fees/.test(w)));
console.log('Mobile quote checks passed');

assert.equal(quoteProduct(pair, { ...product, processing_fee_min_aed: 200.25 }).processingFee, 200.25);
assert.equal(quoteProduct(pair, { ...product, processing_fee_pct: 1, processing_fee_max_aed: 0 }).processingFee, 0);
assert.throws(() => quoteProduct(pair, { ...product, processing_fee_min_aed: 5, processing_fee_max_aed: 4 }));
