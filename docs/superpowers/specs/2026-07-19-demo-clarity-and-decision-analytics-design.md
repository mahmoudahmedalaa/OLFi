# OLFi Demo Clarity and Decision Analytics Design

## Goal

Make the OLFi investor and partner demo feel like a coherent live product. The mobile journey must present realistic debt data, dynamically matched finance products, understandable savings calculations, and reliable profile editing. The admin analytics dashboard must answer business and operations questions rather than duplicate Apple app-usage analytics.

## Scope

This pass covers:

- the existing iPhone simulator name;
- dashboard labels and quick-action layout;
- demo debt assumptions and shared calculations;
- personalised recommendations and full-product discovery;
- consolidation finance-product details and savings chart;
- profile editing;
- admin analytics;
- deletion of the 15 approved zero-activity test users.

It does not redesign unrelated mobile screens, migrate legacy technical `buyout` identifiers, add a new lender integration, or alter production authentication architecture.

## Terminology

Use the existing OLFi terminology standard consistently:

- **Debt**: an obligation the user already has or tracks in OLFi.
- **Finance product** or **loan**: an option the user is reviewing or applying for.
- **Application**: a request only after it has been submitted.
- **Interest rate**: an existing conventional debt.
- **Profit rate**: a Sharia-compliant finance product.
- **Financing amount**: the principal of a proposed finance product.
- **Monthly payment**: the user's current combined outgoing amount.
- **Monthly instalment**: the proposed product's scheduled monthly amount.

Do not use `facility` in consumer-facing copy. Existing technical table and route names remain unchanged.

## Simulator

Rename the existing booted simulator to `iPhone 15 Pro - OLFi`. Do not create another simulator because the existing device is already configured and verified.

## Mobile Dashboard

Remove all visible `prototype`, `demo`, and `simulated` labels. Retain only customer-appropriate disclosure such as `Indicative match · Subject to final lender approval` where an offer needs qualification.

Render Quick Actions as a two-column grid instead of four narrow columns. Labels such as `Calculator` and `Compare Offers` must remain on one line at supported iPhone widths. Preserve the existing actions and routes.

## Realistic Demo Data

Keep Hassan's total outstanding debt at AED 145,000 and current combined monthly payment at AED 6,430. Use these assumptions:

| Current debt | Balance | Rate presentation | Monthly payment | Remaining term |
| --- | ---: | --- | ---: | ---: |
| Emirates NBD personal finance | AED 85,000 | 8.49% reducing interest rate | AED 3,230 | 31 months |
| FAB credit card | AED 22,000 | 2.99% monthly finance charge | AED 1,350 average payment | 24-month payoff estimate |
| ADIB auto finance | AED 38,000 | 5.75% reducing profit rate | AED 1,850 | 22 months |

Do not present the FAB card as a `39% loan`. The stored annual equivalent may remain numeric for calculation compatibility, but customer copy must identify the monthly card finance charge and the estimated payoff basis.

Use these indicative matched products:

| Rank | Provider | Profit rate | Term | Purpose |
| ---: | --- | ---: | ---: | --- |
| 1 | Dubai Islamic Bank | 5.99% reducing | 48 months | Recommended balance of monthly relief and term |
| 2 | Abu Dhabi Islamic Bank | 6.25% reducing | 36 months | Lower total repayment and faster completion |
| 3 | Al Hilal Bank | 6.75% reducing | 60 months | Lowest monthly instalment |

All amounts shown across the dashboard, recommendation cards, detail page, application, chart, and admin must be generated from the same calculation module. Current remaining repayment must be derived from the three current payment schedules instead of a stale hard-coded total.

For the recommended DIB product, the expected rounded values are:

- financing amount: AED 145,000;
- monthly instalment: approximately AED 3,405;
- estimated monthly payment reduction: approximately AED 3,025;
- due diligence and documentation fee: AED 1,523, based on 1.05%;
- estimated net saving over 48 months: approximately AED 8,267.

## Scalable Recommendation Experience

The Offers tab uses progressive disclosure rather than mixing recommendations with the whole catalogue.

### Default surface

Show `Recommended for you` first. Its content changes dynamically with debt selection:

- **No manual selection**: run a portfolio-level match using the user's profile and all eligible tracked debts.
- **One selected debt**: show finance products matched specifically to that debt.
- **Two or more selected debts**: show consolidation products matched to the combined debts.

The recommendation engine continues to cross-check salary, debt type, balance, current rate, monthly payment, product limits, provider requirements, and estimated savings. The UI states the current matching context, for example `Best matches for 3 selected debts`.

### Full catalogue

Place a secondary `View all finance products` action below recommendations. It opens a separate full-catalogue screen that reuses the existing searchable/filterable product list. Generic products never appear inline beneath personalised recommendations.

This separation makes the recommendation hierarchy clear while preserving discovery and scalability as the catalogue grows.

### Product detail context

A recommended consolidation product always compares against the combined selected debts. A generic catalogue product identifies the specific debt or scenario used for comparison. The header, provider, calculation, and comparison sections must refer to the same finance product and matching context.

## Recommended Product Detail

Use one clear hierarchy:

1. Provider and product name.
2. `Consolidate 3 debts into one monthly instalment` context.
3. Current combined payment → proposed monthly instalment.
4. Estimated monthly reduction as the primary benefit.
5. Profit rate, term, and fee.
6. Three concise reasons for the recommendation.
7. Savings-over-time chart.
8. Aggregate current-versus-new details and customer-appropriate lender disclosure.

Remove duplicate summaries, single-debt comparisons from consolidation products, excessive tooltips, and visible internal/demo language.

## Savings Calculation and Chart

The chart must represent cumulative net saving:

`cumulative saving at month m = (monthly payment reduction × m) - upfront fee`

Requirements:

- include month zero at negative processing fee;
- calculate the exact break-even point as `fee / monthly payment reduction`;
- interpolate the zero crossing rather than selecting the first sampled positive point;
- draw a visible dashed vertical line at break-even;
- label the line with the rounded customer-friendly value;
- keep the interactive point behavior;
- make the final point equal the net-saving figure shown in the summary for the same time horizon.

For DIB, the mathematical break-even is about 0.5 months, so customer copy should say `Break-even after the first monthly payment` while the chart places the marker at the actual crossing.

## Profile Editing

The nationality picker must not depend on a runtime third-party countries API. Bundle a stable country list locally and filter it on-device.

Read and persist fields from their durable source:

- first name, last name, full name, salary, nationality, and residency status in `profiles`;
- employment type in authenticated user metadata until a dedicated profile column is introduced.

Check errors from both `auth.updateUser` and the profile upsert. After saving, refetch the durable profile row and confirm the returned values before showing success. Track only the names of updated fields, never profile values.

## Decision-Grade Admin Analytics

The dashboard follows one rule: every metric must support a decision.

Remove platform activity totals, active-user cards, Top Actions, Recent Activity Log, and the screen-view-based funnel from the primary analytics page. Apple analytics or a product-analytics tool can provide app-usage telemetry separately.

### Executive KPIs

Show four 30-day KPIs:

1. **Active tracked debt** — the amount currently represented in OLFi; supports market and partner prioritisation.
2. **Applications submitted** — lead volume delivered by OLFi.
3. **Projected monthly payment reduction** — sum of application-level estimated monthly reductions; expresses customer value generated.
4. **Offer-to-application conversion** — unique users who submitted an application divided by unique users who viewed a product; identifies recommendation or application friction.

Each KPI includes a short decision-oriented caption, not decorative color-only differentiation.

### Bank and product demand

Add a ranked `Provider demand` table with:

- provider and product;
- product-detail views in the selected period;
- applications submitted;
- view-to-application conversion;
- projected monthly payment reduction attached to applications;
- approval rate when decisions exist.

This answers which providers and products customers request, which convert, and which underperform despite attention.

### Debt portfolio opportunity

Add a `Debt portfolio opportunity` table grouped by current provider and debt type:

- active debts;
- total outstanding balance;
- average current interest/profit rate;
- average monthly payment.

This supports decisions about which provider relationships and finance products OLFi should add or prioritise.

### Application operations

Retain the application pipeline but add ageing:

- counts by status;
- oldest open application;
- open applications older than three days;
- approval rate where a decision exists.

The operational decision is which applications need intervention and where the process is slowing down.

### Recommendation telemetry

Add one privacy-safe `recommendations_shown` event when a recommendation set renders. Store only:

- product IDs;
- match mode (`portfolio`, `single_debt`, or `consolidation`);
- number of selected debts;
- recommendation count.

Do not send names, contact details, exact salary, or raw debt balances to analytics events. Existing product-view and application events remain the sources for demand and conversion.

## Approved Data Cleanup

Delete these 15 auth users, whose live audit showed zero debts, applications, documents, and notifications:

1. Jack Daniel
2. Screenshot User
3. Agent Ai
4. Has San
5. Tim Horton
6. Sean King
7. Jane Doe
8. Moe Loe
9. Elon Musk
10. Jack Robert’s
11. Omar Mus
12. Sarah Ahmed
13. Tony Stark
14. Ash Rick
15. John Legend

Delete through the Supabase Auth admin API so the existing foreign-key cascade removes the associated empty profile. Resolve every target by the previously audited UUID, verify again that it still has zero protected activity immediately before deletion, and abort deletion for any target that has gained activity.

Keep all users with at least one debt, application, document, or notification. Verify that 17 substantive users remain after cleanup.

## Verification

- TypeScript and lint for the mobile app.
- Admin TypeScript/lint/build.
- Pure calculation assertions for all three matched products, chart endpoints, and break-even interpolation.
- Authenticated profile edit and refetch proof for Hassan, restoring the original demo value afterward.
- Supabase before/after user inventory proving only the approved zero-activity UUIDs were deleted.
- Native Release build on `iPhone 15 Pro - OLFi`.
- Simulator walkthrough: dashboard, debt selection modes, recommendations, full catalogue, DIB detail, chart, profile edit, application and tracker.
- Visual check that no prototype/demo labels or broken Quick Action words remain.

