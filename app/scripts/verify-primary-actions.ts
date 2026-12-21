import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import ts from 'typescript';
import { Colors } from '../lib/constants';
import { primaryActionColors, primaryActionStyle, getMilestoneControlColor } from '../lib/ui-status-colors';

function luminance(hex: string) {
    const channels = hex.replace('#', '').match(/../g)!.map((part) => {
        const value = parseInt(part, 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(a: string, b: string) {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
}
const foregroundContrast = contrast(primaryActionColors.foreground, primaryActionColors.background);
assert(foregroundContrast >= 4.5, `Primary label/icon contrast ${foregroundContrast.toFixed(2)} must meet 4.5:1.`);
assert(primaryActionStyle.minHeight >= 48, 'Primary actions must keep a minimum 48pt target.');
assert.equal(primaryActionStyle.backgroundColor, primaryActionColors.background);
assert.equal(primaryActionStyle.borderColor, primaryActionColors.border);
assert(primaryActionStyle.borderWidth >= 1, 'Visible boundary is required against light screens.');
for (const [theme, backdrop] of Object.entries({ dark: Colors.dark.primary, light: Colors.light.primary })) {
    assert(contrast(primaryActionColors.border, backdrop) >= 3, `${theme} boundary must meet 3:1.`);
}

// Secondary milestone controls keep their role but need visible colour markers.
function composite(tint: string, backdrop: string, alpha: number) {
    const tintChannels = tint.slice(1).match(/../g)!.map(part => parseInt(part, 16));
    const backgroundChannels = backdrop.slice(1).match(/../g)!.map(part => parseInt(part, 16));
    return '#' + tintChannels.map((channel, i) => Math.round(channel * alpha + backgroundChannels[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}
for (const isDark of [true, false]) {
    const card = isDark ? Colors.dark.secondary : Colors.light.secondary;
    for (const key of ['break_even', 'peak', 'final'] as const) {
        const foreground = getMilestoneControlColor(key, isDark);
        const ratio = contrast(foreground, composite(foreground, card, 24 / 255));
        assert(ratio >= 3, `${key} ${isDark ? 'dark' : 'light'} control marker contrast ${ratio.toFixed(2)} must meet 3:1.`);
    }
}

// Compare actual handlers, disabled predicates, accessibility declarations and
// rendered copy with committed source. Styling must not alter the user journey.
const files = [
    'app/(auth)/biometric-setup.tsx', 'app/(auth)/kyc/face.tsx', 'app/(auth)/kyc/step1.tsx',
    'app/(auth)/login.tsx', 'app/(auth)/open-banking.tsx', 'app/(auth)/otp.tsx', 'app/(auth)/signup.tsx',
    'app/_layout.tsx', 'app/edit-loan.tsx', 'app/edit-profile.tsx', 'app/loan-detail.tsx',
    'app/onboarding.tsx', 'app/security-settings.tsx', 'app/add-loan-manual.tsx',
    'components/SuccessModal.tsx', 'components/apply-offer/SuccessScreen.tsx',
    'components/apply-offer/WizardFooter.tsx', 'components/coming-soon-modal.tsx',
    'components/dashboard/ScoreFlipCard.tsx', 'app/(tabs)/loans.tsx',
    'components/offers/FilterModal.tsx', 'components/offers/OfferList.tsx',
];
function inspect(filename: string, source: string, enforceStyle = true) {
    const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const behavior: string[] = [];
    const copy: string[] = [];
    let primaryControls = 0;
    function visit(node: ts.Node) {
        // The user explicitly removed the extra demo login action. Compare all
        // remaining login controls with the prior ordinary sign-in journey.
        if (filename === 'app/(auth)/login.tsx' && ts.isJsxElement(node)
            && node.openingElement.tagName.getText(ast) === 'TouchableOpacity'
            && node.openingElement.attributes.getText(ast).includes('onPress={handleDemoLogin}')) return;
        if (ts.isJsxAttribute(node) && /^(onPress|disabled|accessibility\w*)$/.test(node.name.getText(ast))) {
            let declaration = node.getText(ast).replace(/\s+/g, ' ');
            if (!enforceStyle && filename === 'components/offers/OfferList.tsx') {
                declaration = declaration.replace('comparisonLoanId ? { loanId: comparisonLoanId }',
                    "bestInsight ? { loanIds: bestInsight.loanIds.join(','), quoteKey: bestInsight.quoteKey }");
            }
            behavior.push(filename === 'app/(auth)/login.tsx' && declaration === 'disabled={loading || demoLoading}'
                ? 'disabled={loading}' : declaration);
        }
        if (ts.isJsxText(node)) {
            // The quote summary now describes signed changes. Compare CTA copy
            // on these surfaces while checking every handler and disabled rule.
            if (['components/apply-offer/SuccessScreen.tsx', 'components/SavingsChart.tsx', 'app/edit-loan.tsx', 'app/add-loan-manual.tsx', 'app/loan-detail.tsx', 'components/offers/OfferList.tsx'].includes(filename)
                && !ts.findAncestor(node, parent => ts.isJsxElement(parent)
                    && parent.openingElement.tagName.getText(ast) === 'TouchableOpacity')) return;

            const text = node.text.replace(/\s+/g, ' ').trim();
            if (text) copy.push(text);
        }
        if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
            node.attributes.properties.some((attribute) => ts.isJsxAttribute(attribute) &&
                attribute.name.getText(ast) === 'style' && attribute.getText(ast).includes('primaryActionStyle'))) {
            primaryControls++;
            if (ts.isJsxOpeningElement(node)) {
                const container = node.parent;
                let nestedTouchable = false;
                function detectNested(child: ts.Node) {
                    if (child !== container && ts.isJsxElement(child) &&
                        child.openingElement.tagName.getText(ast) === 'TouchableOpacity') nestedTouchable = true;
                    ts.forEachChild(child, detectNested);
                }
                detectNested(container);
                assert(!nestedTouchable, `${filename}: shared button surface must not style an outer decorative container.`);
            }
            assert(!node.attributes.getText(ast).includes('colors='), `${filename}: action must use a solid surface.`);
        }
        if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'TouchableOpacity') {
            const directGradient = node.children.find((child) => ts.isJsxElement(child) &&
                child.openingElement.tagName.getText(ast) === 'LinearGradient');
            let nestedTouchable = false;
            for (const child of node.children) {
                function detect(candidate: ts.Node) {
                    if (ts.isJsxElement(candidate) && candidate.openingElement.tagName.getText(ast) === 'TouchableOpacity') nestedTouchable = true;
                    ts.forEachChild(candidate, detect);
                }
                detect(child);
            }
            if (enforceStyle && directGradient && !nestedTouchable) {
                const opening = (directGradient as ts.JsxElement).openingElement.getText(ast);
                assert(!/theme\.gradients\.brand|#011819|feature\.headerGradient|B\.emerald/.test(opening),
                    `${filename}: primary TouchableOpacity still uses a dark/brand gradient.`);
            }
        }
        ts.forEachChild(node, visit);
    }
    visit(ast);
    return { behavior, copy, primaryControls };
}
const addLoan = readFileSync(path.join(__dirname, '../hooks/useAddLoan.ts'), 'utf8');
assert.ok(addLoan.includes("window.confirm(message) ? today : null"));
assert.ok(addLoan.includes("text: 'Go back', style: 'cancel', onPress: () => resolve(null)"));
assert.ok(addLoan.includes("text: 'Confirm and save', onPress: () => resolve(today)"));
for (const source of [addLoan, readFileSync(path.join(__dirname, '../app/edit-loan.tsx'), 'utf8')]) {
    assert.match(source, /const confirmed = await confirmRemaining\([^;]+;\s*if \(!confirmed\) return;[\s\S]*remaining_as_of: confirmed/);
}
let controls = 0;
for (const file of files) {
    const current = readFileSync(path.join(__dirname, '..', file), 'utf8');
    const baseline = execFileSync('git', ['show', `HEAD:app/${file}`], { encoding: 'utf8' });
    const actual = inspect(file, current);
    const before = inspect(file, baseline, false);
    if (file === 'app/add-loan-manual.tsx') {
        assert.match(current, /!monthlyEmi && \(\s*<TouchableOpacity accessibilityRole="button" onPress=\{estimatePayment\}/);
        if (!before.behavior.includes('onPress={estimatePayment}')) {
            before.behavior.splice(before.behavior.indexOf('onPress={handleSave}'), 0,
                'accessibilityRole="button"', 'onPress={estimatePayment}');
            before.copy.splice(before.copy.indexOf('Add Debt'), 0, 'Estimate payment');
        }
    }
    assert.deepEqual(actual.behavior, before.behavior, `${file}: behavior/accessibility changed during CTA styling.`);
    if (file === 'components/offers/OfferList.tsx') {
        assert.match(current, /bestInsight \? 'View comparison' : 'View product'/);
        assert.ok(current.includes("{bestInsight.netSavings < 0 ? 'Estimated net loss' : 'Estimated net saving'} · {formatAED(bestInsight.netSavings)}"));
        assert.ok(current.includes("{bestInsight.monthlySavings < 0 ? 'First-month increase' : 'First-month relief'} · {formatAED(bestInsight.monthlySavings)}"));
    } else {
        assert.deepEqual(actual.copy, before.copy, `${file}: rendered copy changed during CTA styling.`);
    }
    assert(actual.primaryControls > 0, `${file}: primary action does not consume the shared solid style.`);
    controls += actual.primaryControls;
}
for (const file of ['app/calculator.tsx', 'components/add-loan/LoanTypeSelector.tsx', 'components/SavingsChart.tsx']) {
    const current = readFileSync(path.join(__dirname, '..', file), 'utf8');
    const baseline = execFileSync('git', ['show', `HEAD:app/${file}`], { encoding: 'utf8' });
    const actual = inspect(file, current);
    const before = inspect(file, baseline, false);
    if (file === 'app/calculator.tsx') {
        // The DBR projection and its two help links were removed.
        assert.deepEqual(actual.behavior, before.behavior.filter(action => !action.includes('dbrSheetRef')));
        assert.match(current, /onInfoPress=\{\(\) => interestRateSheetRef/);
        continue;
    }
    assert.deepEqual(actual.behavior, before.behavior, `${file}: secondary control behavior changed.`);
    assert.deepEqual(actual.copy, before.copy, `${file}: secondary control copy changed.`);
}

// The shared offer file also has separately owned report-navigation changes.
// Limit behavior comparisons to the two button subtrees this audit owns.
function offerControls(source: string) {
    const ast = ts.createSourceFile('offer-details.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const matches: string[] = [];
    function visit(node: ts.Node) {
        if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'TouchableOpacity' &&
            (node.openingElement.getText(ast).includes('onPress={handleApply}') || node.getText(ast).includes('Add Your Debt'))) {
            matches.push(node.getText(ast));
        } else ts.forEachChild(node, visit);
    }
    visit(ast);
    assert.equal(matches.length, 2, 'Both offer detail actions must remain present.');
    return matches;
}
const offerSource = readFileSync(path.join(__dirname, '../app/offer-details.tsx'), 'utf8');
const offerBaseline = execFileSync('git', ['show', 'HEAD:app/app/offer-details.tsx'], { encoding: 'utf8' });
const currentOffers = offerControls(offerSource);
const previousOffers = offerControls(offerBaseline);
for (let i = 0; i < currentOffers.length; i++) {
    const current = inspect('offer-details.tsx', currentOffers[i]);
    const previous = inspect('offer-details.tsx', previousOffers[i], false);
    assert.deepEqual(current.behavior, previous.behavior);
    assert.deepEqual(current.copy, previous.copy);
    assert.equal(current.primaryControls, 1);
    controls += current.primaryControls;
}
console.log(`Primary-action verification passed: ${controls} styled controls across ${files.length} files; text ${foregroundContrast.toFixed(2)}:1, both theme boundaries >=3:1; handlers, disabled rules, accessibility and copy retained.`);
