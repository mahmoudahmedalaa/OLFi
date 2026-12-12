/* eslint @typescript-eslint/no-require-imports: "off" -- Standalone Node CommonJS regression runner. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file) {
  const mod = { exports: {} };
  const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('exports', 'module', output)(mod.exports, mod);
  return mod.exports;
}
const { hasAdminAccess, isOpenDemoAdmin } = load('lib/admin-access.ts');
assert.equal(isOpenDemoAdmin(undefined), false);
assert.equal(isOpenDemoAdmin('false'), false);
assert.equal(isOpenDemoAdmin('TRUE'), false);
assert.equal(isOpenDemoAdmin('true'), true);
assert.equal(hasAdminAccess({ id: 'customer', app_metadata: {} }), false);
assert.equal(hasAdminAccess({ id: 'customer', app_metadata: { role: 'user' } }, 'administrator'), false);
assert.equal(hasAdminAccess({ id: 'customer', user_metadata: { role: 'admin' } }), false);
assert.equal(hasAdminAccess({ id: 'administrator' }, ' administrator,second '), true);
assert.equal(hasAdminAccess({ id: 'customer', app_metadata: { role: 'admin' } }), true);
assert.equal(hasAdminAccess({ id: 'admin' }, 'administrator'), false);
const { applicationEventBody } = load('lib/application-copy.ts');
assert.equal(applicationEventBody('Synthetic demo case for Ahmed: review started. Figures reconciled to the current 48-month comparison.'), null);
assert.equal(applicationEventBody('Please upload your salary certificate.'), 'Please upload your salary certificate.');
for (const file of ['lib/actions.ts', 'app/(protected)/page.tsx', 'app/(protected)/users/page.tsx']) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let checked = 0;
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.body && (file !== 'lib/actions.ts' || node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))) {
      assert.match(node.body.statements[0]?.getText(source) || '', /^await requireAdmin\(\);$/, `${file}: ${node.name?.text} must authorize before access`);
      checked++;
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(checked > 0);
}
console.log('Admin authorization, protected reads/actions, and timeline presentation checks passed.');

// Exercise the actual Next configuration precedence, not a duplicate helper.
const configSource = ts.transpileModule(fs.readFileSync('next.config.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const previousFlag = process.env.OLFI_ADMIN_DEMO_ACCESS;
function evaluateConfig(value) {
  if (value === undefined) delete process.env.OLFI_ADMIN_DEMO_ACCESS;
  else process.env.OLFI_ADMIN_DEMO_ACCESS = value;
  const mod = { exports: {} };
  new Function('require', 'exports', 'module', configSource)((name) => {
    assert.equal(name, './vercel.json');
    return JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  }, mod.exports, mod);
  return mod.exports.default.env.OLFI_ADMIN_DEMO_ACCESS;
}
try {
  assert.equal(evaluateConfig(undefined), 'true');
  assert.equal(evaluateConfig('false'), 'false');
  assert.equal(evaluateConfig(''), '');
} finally {
  if (previousFlag === undefined) delete process.env.OLFI_ADMIN_DEMO_ACCESS;
  else process.env.OLFI_ADMIN_DEMO_ACCESS = previousFlag;
}
console.log('Next deployment flag precedence checks passed.');
