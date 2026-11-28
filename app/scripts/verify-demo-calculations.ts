import assert from 'node:assert/strict';
import { calculateDemoApplicationOutcome, calculateDemoOffersForDebts, DEMO_DEBTS, DEMO_OFFERS, DEMO_TOTALS } from '../lib/demo-data';
import { calculateBreakEvenPoint, generateConsolidationSavingsTimeline } from '../lib/refinance-calculator';
import { buildSavingsMilestones } from '../lib/savings-chart-milestones';

assert.deepEqual(
    DEMO_DEBTS.map((debt) => debt.annualRate),
    [8.49, 35.88, 5.75],
    'demo debts should use the approved realistic annual calculation rates',
);
assert.equal(DEMO_DEBTS[1].rateDisplay, '2.99% monthly finance charge');
assert.equal(DEMO_TOTALS.outstandingDebt, 145_000);
assert.equal(DEMO_TOTALS.currentMonthlyPayment, 6_430);
assert.equal(DEMO_TOTALS.currentRemainingRepayment, 173_230);

const expectedOffers = [
    { key: 'dib', rate: 5.99, months: 48, payment: 3_405, fee: 1_523, netSaving: 8_267 },
    { key: 'adib', rate: 6.25, months: 36, payment: 4_428, fee: 1_523, netSaving: 12_299 },
    { key: 'al_hilal', rate: 6.75, months: 60, payment: 2_854, fee: 1_523, netSaving: 467 },
] as const;

for (const expected of expectedOffers) {
    const offer = DEMO_OFFERS.find((candidate) => candidate.key === expected.key);
    assert.ok(offer, `${expected.key} offer should exist`);
    assert.equal(offer.annualProfitRate, expected.rate);
    assert.equal(offer.tenureMonths, expected.months);
    assert.equal(offer.newMonthlyPayment, expected.payment);
    assert.equal(offer.processingFee, expected.fee);
    assert.equal(offer.estimatedNetSaving, expected.netSaving);
}

const dib = DEMO_OFFERS[0];
const timeline = generateConsolidationSavingsTimeline(
    DEMO_DEBTS.map((debt) => ({ monthlyPayment: debt.monthlyPayment, remainingMonths: debt.remainingMonths })),
    dib.newMonthlyPayment,
    dib.processingFee,
    dib.tenureMonths,
);
assert.deepEqual(timeline[0], { month: 0, cumulativeSavings: -1_523 });
assert.equal(timeline.at(-1)?.cumulativeSavings, dib.estimatedNetSaving);
assert.equal(calculateBreakEvenPoint(dib.monthlySaving, dib.processingFee), dib.processingFee / dib.monthlySaving);

const milestones = buildSavingsMilestones(
    timeline,
    calculateBreakEvenPoint(dib.monthlySaving, dib.processingFee),
    dib.processingFee,
);
assert.deepEqual(milestones.map((item) => item.key), ['break_even', 'peak', 'final']);
assert.equal(milestones.at(-1)?.value, dib.estimatedNetSaving);
assert.equal(
    milestones.find((item) => item.key === 'peak')?.value,
    Math.max(...timeline.map((point) => point.cumulativeSavings)),
);
assert.equal(milestones.find((item) => item.key === 'break_even')?.value, 0);

const twoDebtOffers = calculateDemoOffersForDebts(DEMO_DEBTS.slice(0, 2));
assert.equal(twoDebtOffers[0].refinanceAmount, 107_000);
assert.equal(twoDebtOffers[0].newMonthlyPayment, 2_512);
assert.equal(twoDebtOffers[0].monthlySaving, 2_068);
assert.equal(twoDebtOffers[0].estimatedNetSaving, 10_830);



// Regression: an application must not extend the old payments to the new term.
const applicationOutcome = calculateDemoApplicationOutcome(DEMO_DEBTS, 5.99, 48, 1523);
assert.equal(applicationOutcome.newMonthlyPayment, 3405);
assert.equal(applicationOutcome.monthlySaving, 3025);
assert.equal(applicationOutcome.grossSaving, 9790);
assert.equal(applicationOutcome.netSaving, 8267);
assert.ok(calculateDemoApplicationOutcome(DEMO_DEBTS, 5.99, 60, 1523).netSaving < 8267);

console.log('Demo finance assertions passed.');
