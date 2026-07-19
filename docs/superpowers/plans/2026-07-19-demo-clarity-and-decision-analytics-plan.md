# OLFi Demo Clarity and Decision Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a realistic, internally consistent OLFi mobile demo and replace low-value admin telemetry with metrics that support provider, product, and application decisions.

**Architecture:** Keep the existing Expo/Supabase/Next.js architecture. Centralise Hassan's assumptions and calculations in `demo-data.ts`, use progressive disclosure to separate dynamic recommendations from the full product catalogue, keep chart math pure and testable, and derive admin analytics from applications, products, debts, and privacy-safe offer events. Live user deletion runs through a guarded Supabase Auth admin script that rechecks activity before every deletion.

**Tech Stack:** Expo 54, React Native 0.81, TypeScript 5.9, Expo Router, React Native SVG, Supabase JS 2.95, Next.js 16, Tailwind CSS 4, Xcode iOS Simulator.

---

### Task 1: Lock the finance calculations

**Files:**
- Modify: `app/lib/demo-data.ts`
- Modify: `app/lib/refinance-calculator.ts`
- Create: `app/scripts/verify-demo-calculations.ts`
- Modify: `app/package.json`

- [ ] Write assertions for the three debt totals, realistic rates, DIB/ADIB/Al Hilal instalments, fees, net savings, month-zero chart value, final chart value, and interpolated break-even.
- [ ] Compile the TypeScript assertion script and its imported finance modules to a temporary directory; run it and confirm the old constants or missing interpolation fail.
- [ ] Update the shared debt and product assumptions, derive current remaining repayment from schedules, use a 1.05% fee with the documented floor, and add a pure `calculateBreakEvenPoint` helper.
- [ ] Run `npm run test:demo-finance`; expect all assertions to pass.

### Task 2: Make the dashboard read like a real product

**Files:**
- Modify: `app/components/dashboard/DebtSummaryCard.tsx`
- Modify: `app/components/dashboard/QuickActionCard.tsx`
- Modify: `app/app/(tabs)/index.tsx`
- Modify: `app/lib/translations/en.ts`

- [ ] Remove the demo/prototype label and its now-unused prop plumbing.
- [ ] Replace the four-column action row with a wrapping two-column grid and set each label to one line.
- [ ] Standardise the actions as `Add Debt`, `Calculator`, `Compare Offers`, and `Sharia Centre`.
- [ ] Run mobile TypeScript and lint.

### Task 3: Separate personalised recommendations from the catalogue

**Files:**
- Modify: `app/hooks/useOffersData.ts`
- Modify: `app/app/(tabs)/offers.tsx`
- Modify: `app/components/offers/LoanSelection.tsx`
- Modify: `app/components/offers/ConsolidationOffers.tsx`
- Create: `app/app/all-products.tsx`
- Modify: `app/app/_layout.tsx`
- Modify: `app/lib/analytics.ts`

- [ ] Add a pure match-mode calculation for portfolio, single-debt, and consolidation contexts.
- [ ] Make zero selection fall back to all eligible debts, one selection calculate debt-specific recommendations, and two or more calculate consolidation recommendations.
- [ ] Render only the matching context and recommended cards on the Offers tab.
- [ ] Add `View all finance products` as a secondary action that opens a separate screen reusing the existing product list and filters.
- [ ] Fire one privacy-safe `recommendations_shown` event per rendered recommendation set.
- [ ] Run mobile TypeScript and lint.

### Task 4: Simplify product detail and correct the chart

**Files:**
- Modify: `app/app/offer-details.tsx`
- Modify: `app/components/SavingsChart.tsx`

- [ ] Make consolidation details compare the finance product against aggregate selected debts, never a single current bank.
- [ ] Reorder the content to provider/context, payment comparison, rate/term/fee, reasons, chart, then detailed aggregate comparison.
- [ ] Replace internal `simulated` wording with `Indicative match · Subject to final lender approval`.
- [ ] Plot month zero at negative fee and draw a dashed vertical line at the interpolated break-even point.
- [ ] Confirm the chart's final point equals the displayed net saving for its horizon.
- [ ] Run calculation assertions, mobile TypeScript, and lint.

### Task 5: Repair profile editing

**Files:**
- Create: `app/lib/countries.ts`
- Modify: `app/app/edit-profile.tsx`

- [ ] Reproduce the permanent `Loading countries…` state with the external request unavailable and record that the picker has no fallback.
- [ ] Replace the request with a bundled, alphabetised country list.
- [ ] Read nationality from `profiles.nationality`, persist it in the profile upsert, check `auth.updateUser` errors, and refetch the saved profile before success.
- [ ] Add field-name-only analytics for successful profile updates.
- [ ] Authentically edit Hassan's nationality, refetch it, restore `Emirati`, and refetch again.
- [ ] Run mobile TypeScript and lint.

### Task 6: Replace admin usage telemetry with decision analytics

**Files:**
- Modify: `admin/lib/actions.ts`
- Modify: `admin/app/analytics/page.tsx`

- [ ] Add server-side aggregations for active tracked debt, 30-day applications, projected monthly payment reduction, offer-to-application conversion, provider/product demand, debt portfolio opportunity, and application ageing.
- [ ] Ensure each aggregation handles empty datasets and numeric strings from Supabase.
- [ ] Replace platform activity, screen-view funnel, Top Actions, and Recent Activity Log with the approved KPI, provider demand, portfolio opportunity, and operational pipeline sections.
- [ ] Use standard OLFi operational terms: Current debt, Target product, Applicant, and Application status.
- [ ] Run admin TypeScript, lint, and production build.

### Task 7: Perform the approved guarded user cleanup

**Files:**
- Create: `admin/scripts/cleanup-zero-activity-users.mjs`
- Modify: `admin/package.json`

- [ ] Encode the 15 approved UUIDs and expected email addresses so names alone can never select a user.
- [ ] For each UUID, query debts, applications, documents, and notifications; abort that target if any count is non-zero or the email changed.
- [ ] Add a default dry-run and require `--execute` for deletion through `auth.admin.deleteUser`.
- [ ] Run the dry-run with Vercel production environment variables and review all 15 candidates.
- [ ] Run with `--execute`, then query Auth and dependent tables to confirm the 15 targets are absent and 17 substantive users remain.

### Task 8: Rename, rebuild, and walk the simulator

**Files:**
- No repository file required for the simulator name.

- [ ] Rename simulator UUID `54963651-45F9-4B4F-88E0-1EA6B7693939` to `iPhone 15 Pro - OLFi` with `xcrun simctl rename`.
- [ ] Preserve Hassan's current submitted application during implementation. If a final clean rehearsal reset is required, run `npm run demo:reset` only after verification and leave the simulator at the prefilled sign-in screen.
- [ ] Build the Release simulator app with `EXPO_PUBLIC_OLFI_DEMO_MODE=true npx expo run:ios --configuration Release --device "iPhone 15 Pro - OLFi" --no-bundler`.
- [ ] Relaunch without Metro and verify dashboard wrapping, all three selection modes, full catalogue separation, DIB detail consistency, break-even line, profile save, application tracker, and absence of demo/prototype language.
- [ ] Run final `git diff --check`, mobile calculation/TypeScript/lint, admin TypeScript/lint/build, and capture simulator screenshots.
