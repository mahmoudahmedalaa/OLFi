const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const source = fs.readFileSync('hooks/useAddLoan.ts', 'utf8');
const edit = fs.readFileSync('app/edit-loan.tsx', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
} }).outputText;
const state = [];
let index, dialog, saved;
const dependencies = {
    react: {
        useCallback: fn => fn,
        useEffect: () => {},
        useState(initial) {
            const i = index++;
            if (!(i in state)) state[i] = initial;
            return [state[i], value => state[i] = value];
        },
    },
    'react-native': { Platform: { OS: 'ios' }, Alert: { alert: (...args) => dialog = args } },
    '@/lib/auth-context': { useAuth: () => ({ user: { id: 'owner' } }) },
    '@/lib/refinance-calculator': { calculateEMI: () => 555 },
    '@/lib/supabase': { supabase: { from: () => ({ insert: row => { saved = row; return {}; } }) } },
};
const hooks = {};
new Function('require', 'exports', compiled)(name => dependencies[name], hooks);
function render() {
    index = 0;
    return hooks.useAddLoan();
}
async function verify() {
    assert.equal(hooks.parseSettlementFee(''), null);
    assert.equal(hooks.parseSettlementFee('0'), 0);
    for (const invalid of ['-1','123.456','1e3']) assert.ok(Number.isNaN(hooks.parseSettlementFee(invalid)));
    const form = render();
    form.setFee('125.25');
    form.setCustomBankName('Test');
    form.setLoanType('credit_card');
    form.setOriginalAmount('12000');
    form.setRemainingAmount('10000');
    form.setTenureMonths('20');
    form.setInterestRate('6');
    render().estimatePayment();
    assert.equal(render().monthlyEmi, '555');
    form.setMonthlyEmi('600');
    form.setRemainingAmount('9000');
    form.setInterestRate('7');
    form.setTenureMonths('16');
    render().estimatePayment();
    assert.equal(render().monthlyEmi, '600');
    const cancelled = render().handleSave();
    assert.match(dialog[1], /16 months remaining.*7%.*fixed AED 600.*no new spending/);
    dialog[2][0].onPress();
    await cancelled;
    assert.equal(saved, undefined);
    const confirmed = render().handleSave();
    dialog[2][1].onPress();
    await confirmed;
    assert.equal(saved.settlement_fee_aed, 125.25);
    assert.equal(saved.monthly_emi, 600);
    assert.equal(saved.remaining_as_of, new Date().toISOString().slice(0, 10));
    assert.equal(edit.match(/setMonthlyEmi\(/g).length, 1);
    assert.match(edit, /setMonthlyEmi\(String\(data.monthly_emi\)\)/);
    assert.match(edit, /await confirmRemaining[\s\S]*if \(!confirmed\) return;[\s\S]*remaining_as_of: confirmed/);
    console.log('Repayment entry checks passed');
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
