# Mobile button contrast audit — 29 November 2026

Scope: actionable controls in `app/app` and `app/components`. Styling only. Existing routes, handlers, labels, accessibility declarations, validation, disabled predicates and loading conditions stay intact.

Primary actions now use a solid emerald `#10B981` surface, dark `#011819` text/icons/loading indicators, a visible `#047857` border, and at least a 48pt target. Text contrast is **7.22:1**. The border distinguishes the same button on both light and dark screens. Existing radii, placement and primary/secondary/destructive roles remain.

| Screen / control | Before | Fix / exception |
| --- | --- | --- |
| Login — Sign In | Dark brand gradient blended into dark screen | Shared solid primary action; loading and sign-in logic retained |
| Login — Try demo | Emerald/dark text already readable; no distinct light-theme border | Shared border/minimum target; original disabled/loading state retained |
| Sign up — Create account | Dark brand gradient | Shared solid primary action |
| OTP — Verify & Continue | Dark enabled gradient; inactive card state | Solid enabled action; inactive card/text-disabled appearance and same predicate retained |
| KYC — Scan ID, Start Scan / Continue | Dark brand gradients | Solid primary actions; scan state behavior retained |
| Biometric setup / locked app — Enable Face ID, Unlock | Dark brand gradients | Solid action buttons; lock overlay/background unchanged |
| Open banking — Next, Approve & Connect, Continue | Dark gradients | Solid primary actions; loading/disabled opacity and original connection handlers retained |
| Add debt manually — Add Debt | White text/spinner on emerald | Dark foreground; shared border/48pt target |
| Edit debt / profile — Save Changes, Save Profile | Dark gradients | Solid actions; original saving opacity and loading condition retained |
| Security — Update Password | Dark 44pt gradient button | Solid action with minimum 48pt target |
| Debt detail — Find Better Rates | Dark gradient; light text and icons | Solid action; dark title/subtitle/icons; same Offers route |
| Debts — floating Add | White/green icon over translucent emerald on iOS; white on emerald elsewhere | Opaque emerald and dark icon with boundary; original 56pt circular geometry/handler retained |
| Offer details — Add Your Debt, Apply for Finance | Dark card-like gradients | Solid enabled actions; ineligible/submitting slate state and original rules retained |
| Offers — View Details & Savings; filters — Apply Filters / Done | Emerald/dark foreground already readable, no distinct boundary | Shared border/48pt target; existing copy/routes/filter behavior retained |
| Application wizard — Continue / Submit | Emerald gradient | Shared solid action; neutral unavailable state and original predicates retained |
| Application success / success modal — View My Applications, View Dashboard | Emerald or dark gradient | Shared solid primary action; secondary actions preserved |
| Onboarding — Next / Get Started | Emerald-to-teal gradient with white text | Solid emerald with dark text; original slide/background artwork unchanged |
| Feature preview modal — Next, Notify Me | Feature-color gradients with white text | Shared solid primary actions; header/icon gradients and notified status preserved |
| Score card — Calculate score, Request credit report | Dark calculation CTA; report CTA already dark-on-emerald but 44pt | Shared solid actions/boundary/minimum target; score content and flip behavior unchanged |
| Calculator modes, debt types, profile employment/residency selection | White selected text/icons on emerald/teal | Dark selected foreground only; geometry, selection roles, handlers and inactive states unchanged |
| Savings chart — Break-even / Peak / Final controls | Light-theme amber/blue/emerald marker dots lacked 3:1 contrast; short touch targets | Theme-aware control markers/tints, visible selected border and 48pt target; graph, status labels and selection handler unchanged |
| Applications — Browse offers empty state | Already solid emerald/dark text, bordered and 48pt | Already compliant; unchanged |
| Add debt ingestion choices; document uploads | Bordered, readable selectable rows | Preserved as row choices rather than converting the whole list into primary buttons |
| Back / Cancel / Skip / Got it, destructive actions, filters and selection chips | Secondary or destructive roles | Roles and surfaces preserved; only confirmed selected-foreground defects above corrected |
| Calculator results, profile/avatar, score/health cards, product/card headers, decorative brand art | Informational/decorative gradients | Preserved; not button surfaces |

Verification: `node --import tsx scripts/verify-primary-actions.ts` checks quantitative contrast, both theme boundaries, 48pt style, actual primary-control placement, absence of legacy primary gradients, and unchanged handlers/disabled/accessibility/copy. `verify-health-contrast.ts` protects the earlier health fix. TypeScript/ESLint and native checks are recorded by the controller before release. Pure/source checks do not claim native render coverage of every screen.
