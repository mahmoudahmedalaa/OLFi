import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

assert.doesNotMatch(summary, /prototype environment|demo data/i);
assert.match(quickAction, /width:\s*'48%'/);
assert.match(quickAction, /numberOfLines=\{1\}/);
assert.match(dashboard, /flexWrap:\s*'wrap'/);
assert.match(english, /compare:\s*'Compare Offers'/);
assert.match(offers, /View all finance products/);
assert.doesNotMatch(offers, /<OfferList/);
assert.match(allProducts, /<OfferList/);
assert.doesNotMatch(offerDetails, /Simulated pre-qualified result/i);
assert.match(offerDetails, /Consolidate 3 debts into one monthly instalment/);
assert.match(offerDetails, /Indicative match · Subject to final lender approval/);
assert.match(savingsChart, /Break-even after first monthly payment/);
assert.match(savingsChart, /strokeDasharray="4,3"/);
assert.doesNotMatch(editProfile, /restcountries\.com/);
assert.match(editProfile, /COUNTRIES/);
assert.match(editProfile, /nationality:\s*nationality\.trim\(\) \|\| null/);
assert.match(editProfile, /authUpdateError/);
assert.match(editProfile, /\.select\('first_name, last_name, salary, nationality, residency_status'\)/);
assert.match(dashboardScreen, /monthly finance charge/);
assert.match(dashboardScreen, /reducing.*interest/);

console.log('Demo UI source assertions passed.');
