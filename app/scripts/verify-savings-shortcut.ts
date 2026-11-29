import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { DEMO_DEBTS, DEMO_OFFERS } from '../lib/demo-data';

// Exercise the actual route guards and scroll handler without native module imports.
function expression(filePath: string, variable: string): string {
    const source = fs.readFileSync(filePath, 'utf8');
    const file = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const matches: string[] = [];
    function visit(node: ts.Node) {
        if (ts.isVariableDeclaration(node) && node.name.getText(file) === variable && node.initializer) {
            matches.push(node.initializer.getText(file));
        }
        ts.forEachChild(node, visit);
    }
    visit(file);
    assert.equal(matches.length, 1, `Expected one ${variable} declaration`);
    return matches[0];
}

function evaluate(expressionText: string, values: Record<string, unknown>) {
    const code = ts.transpileModule(`const tested = ${expressionText};`, {
        compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return new Function(...Object.keys(values), `${code}\nreturn tested;`)(...Object.values(values));
}

const activeLoans = DEMO_DEBTS.map((debt) => ({
    id: debt.id,
    remaining_amount: debt.remainingAmount,
    monthly_emi: debt.monthlyPayment,
    interest_rate: debt.annualRate,
    tenure_months: debt.remainingMonths,
}));
const dashboardValues = {
    loading: false, refreshing: false, demoCustomer: true, activeLoans,
    DEMO_DEBTS, DEMO_OFFERS, potentialMonthlySavings: DEMO_OFFERS[0].monthlySaving,
};
const dashboardExpression = expression('app/(tabs)/index.tsx', 'savingsOffer');
const dashboardOffer = evaluate(dashboardExpression, dashboardValues);
assert.equal(dashboardOffer, DEMO_OFFERS[0]);
for (const change of [
    { loading: true }, { refreshing: true }, { demoCustomer: false },
    { activeLoans: [] }, { activeLoans: activeLoans.slice(1) },
    { activeLoans: [...activeLoans, activeLoans[0]] },
    { activeLoans: activeLoans.map((loan, index) => index ? loan : { ...loan, id: 'different-debt' }) },
    { activeLoans: activeLoans.map((loan, index) => index ? loan : { ...loan, remaining_amount: loan.remaining_amount + 1 }) },
    { activeLoans: activeLoans.map((loan, index) => index ? loan : { ...loan, monthly_emi: loan.monthly_emi + 1 }) },
    { activeLoans: activeLoans.map((loan, index) => index ? loan : { ...loan, interest_rate: loan.interest_rate + 1 }) },
    { potentialMonthlySavings: DEMO_OFFERS[0].monthlySaving + 1 },
    { DEMO_OFFERS: [{ ...DEMO_OFFERS[0], monthlySaving: 0 }], potentialMonthlySavings: 0 },
]) assert.equal(evaluate(dashboardExpression, { ...dashboardValues, ...change }), null);

const routes: any[] = [];
const viewReport = evaluate(expression('app/(tabs)/index.tsx', 'viewSavingsBreakdown'), {
    savingsOffer: dashboardOffer, activeLoans, potentialMonthlySavings: dashboardValues.potentialMonthlySavings,
    router: { push: (route: unknown) => routes.push(route) },
});
viewReport();
assert.equal(routes.length, 1);
assert.equal(routes[0].pathname, '/offer-details');
assert.equal(routes[0].params.productId, dashboardOffer.productId);
assert.equal(routes[0].params.demoOfferKey, dashboardOffer.key);
assert.deepEqual(new Set(routes[0].params.loanIds.split(',')), new Set(activeLoans.map((loan) => loan.id)));
assert.equal(routes[0].params.expectedMonthlySavings, String(dashboardValues.potentialMonthlySavings));
assert.equal(routes[0].params.section, 'savings');

const reportExpression = expression('app/offer-details.tsx', 'matchesSavingsReport');
const reportValues = { demoOffer: dashboardOffer, params: routes[0].params, DEMO_DEBTS,
    requestedIds: new Set(activeLoans.map((loan) => loan.id)), loanData: activeLoans };
assert.equal(evaluate(reportExpression, reportValues), true);
for (const change of [
    { demoOffer: null }, { params: { ...reportValues.params, productId: 'other-product' } },
    { params: { ...reportValues.params, expectedMonthlySavings: '0' } },
    { requestedIds: new Set([activeLoans[0].id]) }, { loanData: [] },
    { loanData: activeLoans.map((loan, index) => index ? loan : { ...loan, tenure_months: loan.tenure_months + 1 }) },
    { loanData: activeLoans.map((loan, index) => index ? loan : { ...loan, monthly_emi: loan.monthly_emi + 1 }) },
]) assert.ok(!evaluate(reportExpression, { ...reportValues, ...change }));

const scrollExpression = expression('app/offer-details.tsx', 'scrollToSavingsWhenReady');
function scrollFixture(changes: Record<string, unknown> = {}) {
    const calls: unknown[] = [];
    const values = {
        params: { section: 'savings' }, loading: false, savingsUnavailable: false,
        selectedResult: { monthlySavings: 3025 }, savingsTimeline: [{ month: 0 }, { month: 1 }],
        scrolledToSavings: { current: false }, savingsSectionY: { current: null as number | null },
        scrollRef: { current: { scrollTo: (options: unknown) => calls.push(options) } },
        scrollLayout: { current: { contentHeight: 0, viewportHeight: 0 } }, ...changes,
    };
    return { values, calls, scroll: evaluate(scrollExpression, values) };
}
// Native layout events may arrive in any order. The final event must cause exactly one scroll.
for (const order of ['yvh', 'yhv', 'vyh', 'vhy', 'hyv', 'hvy']) {
    const fixture = scrollFixture();
    fixture.scroll();
    assert.equal(fixture.calls.length, 0);
    for (const [index, event] of [...order].entries()) {
        if (event === 'y') fixture.values.savingsSectionY.current = 800;
        if (event === 'v') fixture.values.scrollLayout.current.viewportHeight = 600;
        if (event === 'h') fixture.values.scrollLayout.current.contentHeight = 1600;
        fixture.scroll();
        assert.equal(fixture.calls.length, index === 2 ? 1 : 0);
    }
    assert.deepEqual(fixture.calls, [{ y: 788, animated: false }]);
    fixture.scroll();
    assert.equal(fixture.calls.length, 1, 'Later layout events must not override customer scrolling');
}
for (const blocked of [
    { params: {} }, { loading: true }, { savingsUnavailable: true },
    { selectedResult: null }, { selectedResult: { monthlySavings: 0 } }, { savingsTimeline: [] },
]) {
    const fixture = scrollFixture(blocked);
    fixture.values.savingsSectionY.current = 800;
    fixture.values.scrollLayout.current = { contentHeight: 1600, viewportHeight: 600 };
    fixture.scroll();
    assert.equal(fixture.calls.length, 0);
}
assert.doesNotMatch(scrollExpression, /setTimeout|setInterval/);
const cardSource = fs.readFileSync('components/dashboard/DebtSummaryCard.tsx', 'utf8');
assert.match(cardSource, /minHeight: hasSavingsLink \? 44 : undefined/, 'The footer parent must contain a full 44pt target');
assert.match(cardSource, /style=\{\{ minHeight: 44, flexDirection/, 'The actual savings button must be at least 44pt tall');
assert.doesNotMatch(cardSource, /hitSlop/, 'The target must not rely on hitSlop clipped by its parent');
assert.match(cardSource, /paddingBottom: !loading && activeLiabilities > 0 && hasSavingsLink \? 6 : 20/, 'Reuse existing footer spacing without changing ordinary cards');
console.log('Savings shortcut checks passed: exact offer/debts/amount, stale-report recovery guards and layout-driven one-time scroll.');
