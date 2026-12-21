import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { quoteKey } from '../lib/quotes';

import { strategies } from '../lib/strategy';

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

const activeLoans = ['b', 'a'].map(id => ({
    id, bank_name: null, loan_type: 'personal', remaining_amount: 10000,
    monthly_emi: 900, interest_rate: 12, tenure_months: 12,
}));
const { save: bestQuote } = strategies(activeLoans, [{
    id: 'product', name: 'Test', product_type: 'personal', interest_rate_min: 0, interest_rate_max: 0,
    min_amount: null, max_amount: 10000, max_tenure_months: 12, processing_fee_pct: 0,
    early_settlement_fee_pct: null, features: [], bank: { id: 'bank', name: 'Test', is_islamic: false },
 }], null);
assert.ok(bestQuote);
const { quote } = bestQuote;
const dashboardValues = { loading: false, refreshing: false, bestQuote };
const screen = 'app/(tabs)/index.tsx';
const dashboardExpression = expression(screen, 'savingsOffer');
const savingsOffer = evaluate(dashboardExpression, dashboardValues);
assert.equal(savingsOffer, bestQuote);
for (const change of [
    { loading: true }, { refreshing: true }, { bestQuote: null },
    { bestQuote: { quote: { ...quote, netSavings: -1 } } },
    { bestQuote: { quote: { ...quote, monthlySavings: 0 } } },
]) assert.equal(evaluate(dashboardExpression, { ...dashboardValues, ...change }), null);
const routes: unknown[] = [];
evaluate(expression(screen, 'viewSavingsBreakdown'), {
    savingsOffer, activeLoans, quoteKey, router: { push: (route: unknown) => routes.push(route) },
})();
assert.deepEqual(routes, [{ pathname: '/offer-details', params: {
    productId: 'product', loanIds: 'a', quoteKey: quoteKey(savingsOffer.quote), section: 'savings',
} }]);

const scrollExpression = expression('app/offer-details.tsx', 'scrollToSavingsWhenReady');
function scrollFixture(changes: Record<string, unknown> = {}) {
    const calls: unknown[] = [];
    const values = {
        params: { section: 'savings' }, loading: false, quote,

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
    { params: {} }, { loading: true }, { quote: null },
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
console.log('Savings shortcut checks passed: exact product, ordered debts, quote key, positive savings guards and layout-driven one-time scroll.');
