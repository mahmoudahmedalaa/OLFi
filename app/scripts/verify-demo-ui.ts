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

assert.doesNotMatch(summary, /prototype environment|demo data/i);
assert.match(quickAction, /width:\s*'48%'/);
assert.match(quickAction, /numberOfLines=\{1\}/);
assert.match(dashboard, /flexWrap:\s*'wrap'/);
assert.match(english, /compare:\s*'Compare Offers'/);
assert.match(offers, /View all finance products/);
assert.doesNotMatch(offers, /<OfferList/);
assert.match(allProducts, /<OfferList/);

console.log('Demo UI source assertions passed.');
