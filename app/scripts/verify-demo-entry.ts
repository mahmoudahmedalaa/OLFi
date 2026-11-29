import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Execute the actual UI handler with a stub auth service, without loading native modules.
const source = fs.readFileSync(path.resolve('app/(auth)/login.tsx'), 'utf8');
const file = ts.createSourceFile('login.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler: ts.ArrowFunction | undefined;
let regularHandler: ts.ArrowFunction | undefined;
let button: ts.JsxOpeningElement | undefined;
function visit(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'handleDemoLogin') {
        assert.ok(node.initializer && ts.isArrowFunction(node.initializer));
        handler = node.initializer;
    }
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'handleLogin') {
        assert.ok(node.initializer && ts.isArrowFunction(node.initializer));
        regularHandler = node.initializer;
    }
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(file) === 'TouchableOpacity') {
        const attrs = node.attributes.properties;
        if (attrs.some(attr => ts.isJsxAttribute(attr) && attr.name.getText(file) === 'onPress'
            && attr.initializer?.getText(file) === '{handleDemoLogin}')) button = node;
    }
    ts.forEachChild(node, visit);
}
visit(file);
assert.ok(handler && ts.isBlock(handler.body), 'Demo must have an independent sign-in handler');
assert.ok(regularHandler && ts.isBlock(regularHandler.body), 'Regular sign-in must remain available');
assert.ok(button, 'The demo action must be wired to a visible button');
assert.match(button.getText(file), /disabled=\{loading \|\| demoLoading\}/);
for (let ancestor: ts.Node | undefined = button.parent; ancestor; ancestor = ancestor.parent) {
    if (ts.isConditionalExpression(ancestor)) {
        assert.doesNotMatch(ancestor.condition.getText(file), /DEMO_MODE|__DEV__/);
    }
    if (ts.isBinaryExpression(ancestor) && ancestor.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
        assert.doesNotMatch(ancestor.left.getText(file), /DEMO_MODE|__DEV__/);
    }
}

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const run = new AsyncFunction('signIn', 'setDemoLoading', 'loading', 'demoLoading', 'Alert', 't',
    'DEMO_EMAIL', 'DEMO_PASSWORD', 'email', 'password', handler.body.getText(file));
const demoEmail = 'prepared@example.test';
const demoPassword = 'sample-password';
async function exercise(outcome: 'success' | 'rejected' | 'throws', busy = false, demoBusy = false) {
    const calls: string[][] = [];
    const activity: boolean[] = [];
    const alerts: string[][] = [];
    await run(async (...credentials: string[]) => {
        calls.push(credentials);
        if (outcome === 'throws') throw new Error('service unavailable');
        return { error: outcome === 'rejected' ? new Error('sign-in rejected') : null };
    }, (value: boolean) => activity.push(value), busy, demoBusy,
    { alert: (...values: string[]) => alerts.push(values) }, (key: string) => key,
    demoEmail, demoPassword, '', '');
    return { calls, activity, alerts };
}

async function main() {
const success = await exercise('success');
assert.deepEqual(success.calls, [[demoEmail, demoPassword]], 'Empty regular fields must not block the prepared profile');
assert.deepEqual(success.activity, [true, false]);
assert.deepEqual(success.alerts, []);
for (const failure of ['rejected', 'throws'] as const) {
    const result = await exercise(failure);
    assert.deepEqual(result.calls, [[demoEmail, demoPassword]]);
    assert.deepEqual(result.activity, [true, false], 'Failure must release the UI for retry');
    assert.deepEqual(result.alerts, [['common.error', 'auth.demoUnavailable']]);
}
assert.deepEqual(await exercise('success', true), { calls: [], activity: [], alerts: [] });
assert.deepEqual(await exercise('success', false, true), { calls: [], activity: [], alerts: [] });

// Regular login must still use the entered credentials and validate empty fields.
const regularBody = ts.transpileModule(regularHandler!.body.getText(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;
const runRegular = new AsyncFunction('signIn', 'setLoading', 'loading', 'demoLoading', 'Alert', 'email', 'password', regularBody);
const regularCalls: string[][] = [];
const regularActivity: boolean[] = [];
const regularAlerts: string[][] = [];
const regularAuth = async (...credentials: string[]) => { regularCalls.push(credentials); return { error: null }; };
const setLoading = (value: boolean) => regularActivity.push(value);
const alert = { alert: (...values: string[]) => regularAlerts.push(values) };
await runRegular(regularAuth, setLoading, false, false, alert, '', '');
assert.deepEqual(regularCalls, []);
assert.deepEqual(regularActivity, []);
assert.deepEqual(regularAlerts, [['Error', 'Please fill in all fields']]);
await runRegular(regularAuth, setLoading, false, false, alert, 'customer@example.test', 'customer-password');
assert.deepEqual(regularCalls, [['customer@example.test', 'customer-password']]);
assert.deepEqual(regularActivity, [true, false]);
await runRegular(regularAuth, setLoading, false, true, alert, 'customer@example.test', 'customer-password');
assert.equal(regularCalls.length, 1, 'Regular sign-in must not race a demo sign-in');
console.log('Demo entry checks passed: production-visible action, prepared profile, empty-field bypass, failure recovery and regular sign-in.');
}

void main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
