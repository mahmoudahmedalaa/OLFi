# Offer Cards and Savings Milestones Design

## Goal

Make refinancing offers visually consistent and make the savings timeline understandable without requiring financial knowledge.

## Offer cards

- Render every matched refinancing offer inside the same bordered, rounded card structure.
- Remove the crescent and generic institution icons from every offer.
- Keep the recommended offer distinct through its gold star, `OLFi Recommended` label, and a subtle emerald border.
- Preserve the existing provider name, product name, profit rate, monthly savings, new instalment, and total savings.
- Keep the entire card tappable and preserve its current offer-detail navigation parameters.

## Savings timeline

- Keep the financially accurate cumulative-savings curve and exact break-even calculation.
- Expose three tappable milestones only:
  1. Break-even: when cumulative savings recover the processing fee.
  2. Peak savings: the highest cumulative saving on the modeled timeline.
  3. Final savings: the net saving at the end of the selected finance tenure.
- Select Final savings by default because it is the primary decision outcome.
- Tapping a milestone updates a compact explanation above the graph containing:
  - milestone name;
  - month;
  - AED value;
  - a plain-language explanation.
- Draw a guide line and enlarged marker for the selected milestone. Other milestones remain visible but visually secondary.
- Do not make every plotted month interactive; this avoids noise and accidental selections.

## Data and behavior

- Derive peak and final milestones from the existing timeline data.
- Derive break-even from the exact break-even month and use AED 0 as its value.
- Clamp plotted milestone coordinates to the graph bounds.
- If processing fees are zero, omit the break-even milestone and default to Final savings.
- If the timeline has insufficient data, retain the component's existing safe empty behavior.

## Verification

- Source assertions confirm that offer icons are removed and the recommended offer uses the same card container.
- Calculation tests confirm the milestone months and values for the demo consolidation offers.
- TypeScript and lint must pass.
- Verify the updated cards and all three graph selections in `iPhone 15 Pro - OLFi`.

## Scope

No finance calculations, recommendation ranking, navigation, provider data, or broader mobile layouts change in this pass.
