# OLFi demo polish: feedback and changes

Branch: `codex/olfi-demo-polish`  
Baseline: preserved original demo `23eb62b`  
Scope: polish the existing mobile app. The original checkout and earlier redesign remain separate. No route, lending calculation, database identifier or admin workflow is changed by this UI work.

## Feedback mapping

| Mahmoud's exact words | Change and location |
| --- | --- |
| “It should be your alpha score, maybe the total outstanding.” | Keep the existing OLFi Score ring, explanation and flip at the top; keep the outstanding balance immediately below. `app/app/(tabs)/index.tsx`, `app/components/dashboard/ScoreFlipCard.tsx`. Only unused height on the populated score front is reduced; its back and empty state retain their original height. |
| “And then my debts, do you really need that when you have the debts tab at the bottom?” | Remove the repeated dashboard debt-card inventory. The Debts tab and its management features remain. `app/app/(tabs)/index.tsx`. |
| “And then compare all five offers at the bottom as an action while you have an offers tab as well.” | Remove the large repeated bottom offers banner. Keep the Offers tab and existing Compare Offers shortcut inside Quick actions. `app/app/(tabs)/index.tsx`. |
| “And then financial health is all the way at the bottom, which is, you know, easy to forget and not see.” | Move the full original Financial Health card immediately below the balance summary. Its badges, health bar, stats and savings context are retained. `app/app/(tabs)/index.tsx`. |
| “it had a bit more substance and a bit more character to it” | Preserve `FinancialHealthCard.tsx` structure, styling, badges, health bar, stats and savings context, rather than flattening it into the mockup's smaller summary. Labels/tooltips are localized; the remaining-cost estimate is labelled as an estimate rather than profit already paid. This is an explicit correction to the mockup direction. |
| “they should be in a collapsible section or something.” | Put the existing four shortcuts in a labelled Quick actions disclosure. Add debt, Calculator, Compare Offers and Sharia Center retain their existing destinations. `app/app/(tabs)/index.tsx`. |
| “The number 3025 per month in green is slightly to the right, you know what I mean?” and “Like you could reduce the size a bit to make it more readable.” | Balance payment/savings columns, reduce supporting money text, and stack at narrow widths or increased font size. Preserve the original card gradient and financial values. `app/components/dashboard/DebtSummaryCard.tsx`. |
| “You're putting bullet points but in a sentence format, which makes it slightly weird.” | Replace the dot-separated metadata sentence with a concise translated debt count. Remove unsupported connected-bank/payment-history claims from that summary. `app/components/dashboard/DebtSummaryCard.tsx`. |
| “It needs, the application needs to fit properly in that menu.” and “Even the menu item dashboard is all the way to the left for some reason.” | Use full-width labels and equal-width navigation items, keeping existing icons, five tabs and 11-point label size. `app/app/(tabs)/_layout.tsx`. |
| “you have white text on green buttons” and “Light colors on light backgrounds are hard to read in general.” | Use dark ink on bright emerald/teal buttons, selected chips, badges and checkmarks. Keep white text on actual dark hero/CTA surfaces. `ScoreFlipCard.tsx`, `app/app/offer-details.tsx`, `WizardFooter.tsx`, `ReviewSubmitStep.tsx`, `FilterChips.tsx`, `FilterModal.tsx`, `OfferList.tsx`. Bright wizard gradient stops are adjusted so dark text stays readable throughout. |
| “You just need a title and a subtitle, not a heading and then a title and then a subtitle.” | Simplify the Offers heading hierarchy and repeated instructions. `app/app/(tabs)/offers.tsx`. |
| “it's not clear that this should be selecting all the debts below it” and “there's no check mark or there's no, you know, a checkbox on the debts” | Use explicit selection labels and a visible unchecked/checked control before and after selection. Preserve individual and combined-debt matching. `app/components/offers/LoanSelection.tsx`. |
| “It sounds like internal language that should not exist on an app.” | Replace exposed preparation notes with appropriate customer-facing application copy while retaining traceable references and real status meaning. Application presentation is owned by the application polish slice; no audit history is deleted. `app/app/my-applications.tsx`, shared presentation helpers. |
| “Like it says Hassan in English. The H on top is in English.” | Localize the curated demo's display name and initial when Arabic is selected. Also localize the main Profile title, appearance choices, sections, menu labels, confirmation messages and visible Coming Soon rows using the existing dictionaries; localize the Financial Health cost amount and labels without changing its layout. Preserve real users' identity data. English remains available as a language choice. This is targeted parity on the reviewed main screens, not a claim that every secondary screen/modal has been translated. |


| “I think for the applications we should have the status rather than action needed and completed.” | Show exact status filters: Submitted, Under review, Documents needed, Approved and Rejected. Count each status separately so one submitted plus one under review is not presented as two under review. Backend status values and workflows remain unchanged. `app/app/my-applications.tsx`. |
| “And why does it start with QFTH?” | Label the application reference and display a stable `OLFI-` plus nine UUID characters. Remove the unexplained QFTH prefix while preserving the database UUID and support traceability. The success screen and tracker use the same formatter. `app/lib/demo-data.ts`. |

### Corrections found while verifying the requested polish

- Application money values are rounded for display to at most two decimal places; stored values and calculations are unchanged.
- An explicit Clear selection now shows zero checked debts and a selection prompt, rather than silently matching the full portfolio. Default all-debt matching, individual matching and consolidation remain available; refresh preserves an explicit selection.
- A single-debt offer list now receives only that debt's recommendations. Runtime verification exposed a pre-existing case where the highest savings insight from another debt appeared on the selected debt's offer card; the correction scopes presentation data without changing the finance formulas.
- Known internal fixture notes are filtered from customer application/notification text. Genuine document instructions, including a real instruction containing a customer's name, remain intact. No database note or audit event is removed.

## Contrast evidence

Calculated using relative sRGB luminance and `(lighter + 0.05) / (darker + 0.05)`:

| Foreground / background | Ratio |
| --- | ---: |
| White / emerald `#10B981` before | 2.54:1 |
| Dark ink `#011819` / emerald `#10B981` | 7.22:1 |
| Dark ink / emerald light `#34D399` | 9.53:1 |
| Dark ink / teal `#4FD1C5` | 9.82:1 |
| Dark ink / teal gradient dark stop `#0D9488` | 4.89:1 |
| Dark ink / disabled gradient dark stop `#94A3B8` | 7.15:1 |

The old emerald-dark wizard stop would yield only 3.34:1 with dark ink, so simply changing the text color would be insufficient. The active wizard gradient now uses existing emerald-light and emerald tokens. White text on the unchanged dark offer-detail CTA remains appropriate.

## Verification and release boundary

- Native build preparation may create ignored Pods, dependency, Xcode and bundle outputs. Those are local build artifacts, not approved changes to the product journey.
- No dependency or localization library is added by this UI slice.
- The original Financial Health card structure and styling are preserved. Its text/tooltips are localized, its estimated remaining finance cost is labelled accurately, and Arabic amounts use locale-aware formatting; the file is therefore changed without redesigning the card.
- Simulator screenshots, interaction checks, focused regression/type checks and independent review must be completed against the final combined source.
- A local simulator run does not prove an archive is signed, uploaded, processed or available in TestFlight. Those stages require separate evidence.
- The controller will add final build, archive and distribution evidence after integration. This document does not claim those stages have completed.
