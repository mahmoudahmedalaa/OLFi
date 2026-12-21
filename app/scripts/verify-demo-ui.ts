import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { customerNote, getLocalizedName, getInitials, formatMoneyAED, recommendationsForDebt } from '../lib/presentation';
import { applicationReferenceFor } from '../components/apply-offer/reference';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
const summary = read('components/dashboard/DebtSummaryCard.tsx');
const quickAction = read('components/dashboard/QuickActionCard.tsx');
const dashboard = read('app/(tabs)/index.tsx');
const english = read('lib/translations/en.ts');
const offers = read('app/(tabs)/offers.tsx');
const allProducts = read('app/all-products.tsx');
const offerDetails = read('app/offer-details.tsx');
const savingsChart = read('components/SavingsChart.tsx');
const editProfile = read('app/edit-profile.tsx');
const dashboardScreen = read('app/(tabs)/index.tsx');
const consolidationOffers = read('components/offers/ConsolidationOffers.tsx');

assert.doesNotMatch(summary, /prototype environment|demo data/i);
assert.match(quickAction, /width:\s*'48%'/);
assert.match(quickAction, /numberOfLines=\{1\}/);
assert.match(dashboard, /flexWrap:\s*'wrap'/);
assert.match(english, /compare:\s*'Compare Offers'/);
assert.match(offers, /offers\.viewProducts/);
assert.doesNotMatch(offers, /<OfferList/);
assert.match(allProducts, /<OfferList/);
assert.doesNotMatch(offerDetails, /Simulated pre-qualified result/i);
assert.match(offerDetails, /selection.loans.map/);
assert.match(offerDetails, /Indicative match · Subject to final lender approval/);
assert.match(savingsChart, /Tap a point to explore the timeline/);
assert.match(savingsChart, /useState<SavingsMilestoneKey>\('final'\)/);
assert.match(savingsChart, /strokeDasharray="4,3"/);
assert.doesNotMatch(editProfile, /restcountries\.com/);
assert.match(editProfile, /COUNTRIES/);
assert.match(editProfile, /nationality:\s*nationality\.trim\(\) \|\| null/);
assert.match(editProfile, /authUpdateError/);
assert.match(editProfile, /\.select\('first_name, last_name, salary, nationality, residency_status'\)/);
assert.doesNotMatch(dashboardScreen, /<LoanPreviewCard/);
assert.ok(dashboardScreen.indexOf('<ScoreFlipCard') < dashboardScreen.indexOf('<DebtSummaryCard'), 'Score remains before balance');
assert.ok(dashboardScreen.indexOf('<FinancialHealthCard') < dashboardScreen.indexOf("t('dashboard.quickActions')"), 'Financial health precedes shortcuts');
assert.match(read('components/offers/LoanSelection.tsx'), /offers\.monthlyCharge/);
assert.match(read('components/offers/LoanSelection.tsx'), /offers\.reducingRate/);
assert.doesNotMatch(consolidationOffers, /name=\{offer\.isIslamic \? 'moon'/);
assert.match(consolidationOffers, /borderWidth:\s*1/);
assert.match(consolidationOffers, /HIGHEST ESTIMATED NET SAVING/);

assert.equal(customerNote('Synthetic demo case for Ahmed: review started. Figures reconciled to the current 48-month comparison.'), null);
assert.equal(customerNote('Please upload passport for Ahmed by Friday'), 'Please upload passport for Ahmed by Friday');
assert.equal(getLocalizedName('Hassan', 'ar', 'hassan.demo@olfi.app'), 'حسن');
assert.equal(getLocalizedName('Hassan', 'ar', 'someone@example.com'), 'Hassan');
assert.equal(getInitials('حسن المنصوري'), 'حا');
assert.equal(formatMoneyAED(399.637726), 'AED 399.64');
assert.equal(applicationReferenceFor('ee74eb26-61e2-49aa-b3aa-5106456b81ff'), 'OLFI-EE74EB266');
const mixedDebtRecommendations = [
    { loan: { id: 'enbd' }, savings: 100 },
    { loan: { id: 'fab' }, savings: 400 },
];
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations, 'enbd'), [mixedDebtRecommendations[0]]);
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations, 'fab'), [mixedDebtRecommendations[1]]);
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations), []);
assert.match(read('components/offers/MatchedProductOffers.tsx'), /recommendations=\{recommendationsForDebt\(recommendations, comparisonLoanId\)\}/);
console.log('Demo UI and presentation assertions passed.');

// Exercise the actual submit handler with local responses only.
async function verifySubmission() {
    const source = read('hooks/useApplyOffer.ts');
    const ts = (await import('typescript')).default;
    const handler = source.slice(source.indexOf('const handleSubmit ='), source.indexOf('const canProceedStep0'));
    const compiled = ts.transpileModule(handler, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
    const quote = {
        valuationDate: new Date().toISOString().slice(0, 10), debtIds: ['one', 'two'], months: 4, monthlyPayment: 310, monthlySavings: 290,
        annualRate: 6, processingFee: 20, netSavings: -60, incomplete: true,
    };
    let response: unknown = { error: new Error('Rejected') };
    let submitted = false;
    const updates: object[] = [];
    const calls: unknown[] = [];
    const noop = () => undefined;
    const context = {
        user: { id: 'user' }, quote, params: { productId: 'p' }, productId: 'p',
        selection: { product: { bank: {} }, loans: quote.debtIds.map(id => ({ id, remaining_as_of: '' })) },
        formData: { consent: true, salary: '4200', phone: '0551234567' }, submitLock: { current: false },
        setSubmitting: noop, Alert: { alert: noop }, setSubmitted: () => { submitted = true; }, setApplicationReference: noop,
        trackApplicationSubmitted: noop, hapticSuccess: noop, applicationReferenceFor,
        successAnim: {}, checkmarkScale: {}, Animated: { timing: noop, spring: noop, sequence: () => ({ start: noop }) },
        supabase: {
            from: (table: string) => table === 'profiles'
                ? { upsert: (update: object) => { updates.push(update); return {}; } }
                : { insert: () => ({}) },
            functions: { invoke: (name: string, options: unknown) => {
                calls.push({ name, options });
                return response;
            } },
        },
    };
    const submit = new Function(...Object.keys(context), compiled + '\nreturn handleSubmit;')(...Object.values(context));
    await submit();
    assert.equal(calls.length, 0);
    context.selection.loans.forEach(l => { l.remaining_as_of = quote.valuationDate; });
    await submit();
    assert.equal(submitted, false);
    assert.equal(updates.length, 0);
    response = { data: {} };
    await submit();
    assert.equal(submitted, false);
    response = { data: { id: 'application' } };
    await submit();
    assert.equal(submitted, true);
    assert.equal(calls.length, 3);
    assert.deepEqual(calls[2], { name: 'fetch-bank-offers', options: { body: {
        action: 'submit', product_id: 'p', user_loan_ids: quote.debtIds, tenure_months: 4, expected_quote: quote,
    } } });
    assert.equal(updates.length, 1);
    assert.ok(!('salary' in updates[0]));
    assert.doesNotMatch(source, /from\('refinance_applications'\)/);
}
verifySubmission().then(() => console.log('Submission checks passed.'));
