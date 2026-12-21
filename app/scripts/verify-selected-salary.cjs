const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { meetsMinimum } = require('../lib/quotes');
const source = fs.readFileSync('components/apply-offer/useSelectedQuote.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
} }).outputText;

let salary = 5000;
const query = {
    from(table) { assert.equal(table, 'profiles'); return this; },
    select(field) { assert.equal(field, 'salary'); return this; },
    eq(key, id) { assert.deepEqual([key, id], ['id', 'owner']); return this; },
    maybeSingle() { return { data: { salary } }; },
};
const dependencies = {
    react: {}, 'expo-router': {},
    '@/lib/supabase': { supabase: query },
    '@/lib/quotes': {
        meetsMinimum,
        fetchProducts: () => [{ id: 'offer', bank: { min_salary: 5000 } }],
        fetchUserLoans: () => [{ id: 'a' }, { id: 'b' }],
        quoteProduct: () => ({}), quoteKey: () => 'unchanged',
    },
};
const loaded = {};
new Function('require', 'exports', compiled)(name => dependencies[name], loaded);
require('node:test')('reopening an unchanged quote rechecks current salary', async () => {
    const reopen = () => loaded.loadSelection('owner', 'offer', 'a,b', 'unchanged');
    assert.ok((await reopen()).quote);
    salary = 4999;
    await assert.rejects(reopen(), /Salary requirement/);
    salary = null;
    await assert.rejects(reopen(), /Salary requirement/);
    assert.equal((await loaded.loadSelection('', 'offer')).quote, null);
});
