# Offer Cards and Savings Milestones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every matched offer a consistent card and turn the savings graph into a three-milestone decision aid.

**Architecture:** Keep offer rendering inside the existing `ConsolidationOffers` component. Extract milestone derivation into a pure helper so the React Native chart only owns selection and rendering, while calculations remain directly testable.

**Tech Stack:** React Native, Expo, react-native-svg, TypeScript, Node assert/tsx.

---

### Task 1: Uniform refinancing offer cards

**Files:**
- Modify: `app/components/offers/ConsolidationOffers.tsx`
- Modify: `app/scripts/verify-demo-ui.ts`

- [ ] **Step 1: Add failing source assertions**

Add assertions that reject the crescent icon and require a shared bordered card:

```ts
const consolidationOffers = read('components/offers/ConsolidationOffers.tsx');
assert.doesNotMatch(consolidationOffers, /name=\{offer\.isIslamic \? 'moon'/);
assert.match(consolidationOffers, /borderWidth:\s*1/);
assert.match(consolidationOffers, /OLFI RECOMMENDED|offer\.badge/);
```

- [ ] **Step 2: Run the UI assertions and confirm failure**

Run: `cd app && npm run test:demo-ui`

Expected: FAIL because `ConsolidationOffers` still renders the moon icon.

- [ ] **Step 3: Replace the special gradient layout with a shared card**

In `ConsolidationOffers.tsx`, remove the institution icon block and render every offer in the same container:

```tsx
<View style={{
    backgroundColor: theme.colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: idx === 0 ? Colors.brand.emerald : theme.colors.border,
}}>
```

Keep the star and `offer.badge` for index zero. Use standard theme text colors for all cards and emerald only for the recommended rate and savings highlights.

- [ ] **Step 4: Run tests and commit**

Run: `cd app && npm run test:demo-ui && npx tsc --noEmit && npm run lint`

Expected: all commands exit 0.

```bash
git add app/components/offers/ConsolidationOffers.tsx app/scripts/verify-demo-ui.ts
git commit -m "fix: standardize refinancing offer cards"
```

### Task 2: Tappable savings milestones

**Files:**
- Create: `app/lib/savings-chart-milestones.ts`
- Modify: `app/components/SavingsChart.tsx`
- Modify: `app/scripts/verify-demo-calculations.ts`

- [ ] **Step 1: Add failing milestone calculations**

Import `buildSavingsMilestones` and assert the demo timeline produces break-even, peak, and final milestones:

```ts
const milestones = buildSavingsMilestones(timeline, calculateBreakEvenPoint(dib.monthlySaving, dib.processingFee), dib.processingFee);
assert.equal(milestones.at(-1)?.key, 'final');
assert.equal(milestones.at(-1)?.value, dib.estimatedNetSaving);
assert.equal(milestones.find((item) => item.key === 'peak')?.value, Math.max(...timeline.map((point) => point.cumulativeSavings)));
assert.equal(milestones.find((item) => item.key === 'break_even')?.value, 0);
```

- [ ] **Step 2: Run the finance test and confirm failure**

Run: `cd app && npm run test:demo-finance`

Expected: FAIL because the milestone helper does not exist.

- [ ] **Step 3: Implement the pure milestone helper**

Create `savings-chart-milestones.ts` with these public types and behavior:

```ts
export type SavingsMilestoneKey = 'break_even' | 'peak' | 'final';
export interface SavingsMilestone {
    key: SavingsMilestoneKey;
    label: string;
    month: number;
    value: number;
    explanation: string;
}

export function buildSavingsMilestones(
    data: { month: number; cumulativeSavings: number }[],
    breakEvenMonth: number | null | undefined,
    processingFee: number,
): SavingsMilestone[] {
    if (data.length < 2) return [];
    const peak = data.reduce((best, point) => point.cumulativeSavings > best.cumulativeSavings ? point : best);
    const final = data[data.length - 1];
    return [
        ...(processingFee > 0 && breakEvenMonth != null ? [{
            key: 'break_even' as const,
            label: 'Break-even',
            month: breakEvenMonth,
            value: 0,
            explanation: 'Your accumulated monthly savings have recovered the processing fee.',
        }] : []),
        { key: 'peak', label: 'Peak savings', month: peak.month, value: peak.cumulativeSavings, explanation: 'Your cumulative saving is highest here, before the original debts would have finished.' },
        { key: 'final', label: 'Final savings', month: final.month, value: final.cumulativeSavings, explanation: 'Your estimated net saving at the end of the new finance tenure.' },
    ];
}
```

- [ ] **Step 4: Render and select milestones in `SavingsChart`**

Derive milestones with `useMemo`, initialize selection to `final`, and render a compact explanation:

```tsx
<Text>{selected.label} · {formatMonth(selected.month)}</Text>
<Text>{formatAED(selected.value)}</Text>
<Text>{selected.explanation}</Text>
<Text>Tap a point to explore the timeline</Text>
```

For each milestone, draw a visible circle and a larger transparent touch target with `onPress={() => setSelectedKey(milestone.key)}`. Draw a dashed vertical guide line for the selected milestone and enlarge its visible marker. Use orange for break-even, blue for peak, and emerald for final.

- [ ] **Step 5: Run full mobile verification and commit**

Run: `cd app && npm run test:demo-finance && npm run test:demo-ui && npx tsc --noEmit && npm run lint`

Expected: all commands exit 0.

```bash
git add app/lib/savings-chart-milestones.ts app/components/SavingsChart.tsx app/scripts/verify-demo-calculations.ts
git commit -m "feat: explain savings timeline milestones"
```

### Task 3: Simulator verification

**Files:**
- No source changes expected.

- [ ] **Step 1: Reload the installed development build**

Launch `com.mahmoudahmedalaa.buyout` on simulator `54963651-45F9-4B4F-88E0-1EA6B7693939` and confirm Metro serves the current bundle.

- [ ] **Step 2: Verify offer cards**

Open Offers and confirm all three recommendations are bordered cards, no crescent icons appear, and the first card retains its gold star and OLFi Recommended label.

- [ ] **Step 3: Verify graph interactions**

Open a recommended offer and tap Break-even, Peak savings, and Final savings. Confirm each selection updates its month, AED value, explanation, guide line, and marker.

- [ ] **Step 4: Leave the simulator usable**

Return to the Offers screen and leave `iPhone 15 Pro - OLFi` booted with OLFi open.
