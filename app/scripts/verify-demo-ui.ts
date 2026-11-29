import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { customerNote, getLocalizedName, getInitials, formatMoneyAED, recommendationsForDebt } from '../lib/presentation';
import { formatDemoApplicationReference } from '../lib/demo-data';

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
assert.match(offerDetails, /Consolidate 3 debts into one monthly instalment/);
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
assert.match(consolidationOffers, /OLFI RECOMMENDED|offer\.badge/);

assert.equal(customerNote('Synthetic demo case for Ahmed: review started. Figures reconciled to the current 48-month comparison.'), null);
assert.equal(customerNote('Please upload passport for Ahmed by Friday'), 'Please upload passport for Ahmed by Friday');
assert.equal(getLocalizedName('Hassan', 'ar', 'hassan.demo@olfi.app'), 'حسن');
assert.equal(getLocalizedName('Hassan', 'ar', 'someone@example.com'), 'Hassan');
assert.equal(getInitials('حسن المنصوري'), 'حا');
assert.equal(formatMoneyAED(399.637726), 'AED 399.64');
assert.equal(formatDemoApplicationReference('ee74eb26-61e2-49aa-b3aa-5106456b81ff'), 'OLFI-EE74EB266');
const mixedDebtRecommendations = [
    { loan: { id: 'enbd' }, savings: 100 },
    { loan: { id: 'fab' }, savings: 400 },
];
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations, 'enbd'), [mixedDebtRecommendations[0]]);
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations, 'fab'), [mixedDebtRecommendations[1]]);
assert.deepEqual(recommendationsForDebt(mixedDebtRecommendations), []);
assert.match(read('components/offers/MatchedProductOffers.tsx'), /recommendations=\{recommendationsForDebt\(recommendations, comparisonLoanId\)\}/);
console.log('Demo UI and presentation assertions passed.');
