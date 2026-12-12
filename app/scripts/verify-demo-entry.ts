import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Execute the real ordinary-login handler without loading native modules.
const source = fs.readFileSync(path.resolve('app/(auth)/login.tsx'), 'utf8');
const file = ts.createSourceFile('login.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler: ts.ArrowFunction | undefined;
let signInButtons = 0;
function visit(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'handleLogin') {
        assert.ok(node.initializer && ts.isArrowFunction(node.initializer));
        handler = node.initializer;
    }
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(file) === 'TouchableOpacity'
        && node.attributes.properties.some(attr => ts.isJsxAttribute(attr)
            && attr.name.getText(file) === 'onPress' && attr.initializer?.getText(file) === '{handleLogin}')) {
        signInButtons++;
        assert.match(node.getText(file), /disabled=\{loading\}/);
    }
    ts.forEachChild(node, visit);
}
visit(file);
assert.ok(handler && ts.isBlock(handler.body), 'The ordinary sign-in handler must remain available');
assert.equal(signInButtons, 1, 'Exactly one ordinary email/password Sign in action is required');
assert.match(source, /\[email, setEmail\] = useState\(''\)/);
assert.match(source, /\[password, setPassword\] = useState\(''\)/);
assert.doesNotMatch(source, /DEMO_MODE|DEMO_EMAIL|DEMO_PASSWORD|handleDemoLogin|demoLoading|auth\.tryDemo|Try demo/);
assert.doesNotMatch(fs.readFileSync('app/_layout.tsx', 'utf8'), /DEMO_MODE/, 'No demo-only onboarding routing override');
assert.match(source, /value=\{email\}/);
assert.match(source, /value=\{password\}/);

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const body = ts.transpileModule(handler.body.getText(file), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const run = new AsyncFunction('signIn', 'setLoading', 'loading', 'Alert', 'email', 'password', body);
async function exercise(email: string, password: string, outcome: 'success' | 'rejected' | 'throws' = 'success', busy = false) {
    const calls: string[][] = [], alerts: string[][] = [], activity: boolean[] = [];
    await run(async (...credentials: string[]) => {
        calls.push(credentials);
        if (outcome === 'throws') throw new Error('Network unavailable');
        return { error: outcome === 'rejected' ? new Error('Invalid credentials') : null };
    }, (value: boolean) => activity.push(value), busy,
    { alert: (...values: string[]) => alerts.push(values) }, email, password);
    return { calls, alerts, activity };
}
async function main() {
    for (const [email, password] of [['', ''], ['customer@example.test', ''], ['', 'password']]) {
        assert.deepEqual(await exercise(email, password), {
            calls: [], alerts: [['Error', 'Please fill in all fields']], activity: [],
        });
    }
    const entered = ['customer@example.test', 'entered-password'];
    assert.deepEqual(await exercise(...entered as [string, string]), { calls: [entered], alerts: [], activity: [true, false] });
    for (const outcome of ['rejected', 'throws'] as const) {
        const result = await exercise(entered[0], entered[1], outcome);
        assert.deepEqual(result.calls, [entered]);
        assert.deepEqual(result.activity, [true, false], 'Failure must release Sign in for retry');
        assert.equal(result.alerts.length, 1);
        assert.match(result.alerts[0][1], outcome === 'rejected' ? /Invalid credentials/ : /Network unavailable/);
    }
    assert.deepEqual(await exercise(entered[0], entered[1], 'success', true), { calls: [], alerts: [], activity: [] });
    const auth = fs.readFileSync('lib/auth-context.tsx', 'utf8');
    assert.match(auth, /supabase\.auth\.signInWithPassword\(\{/);
    assert.match(auth, /signInWithPassword\(\{\s*email,\s*password,/);
    assert.match(auth, /password,/);
    console.log('Ordinary sign-in checks passed: blank fields, entered credentials, failure recovery, busy guard and no demo action/prefill/onboarding override.');
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
