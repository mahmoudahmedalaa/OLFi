# Website readiness fixes — 12 December 2026

## Scope

Marketing website only (`web/`); Vercel project `olfi`, public origin `https://olfi.vercel.app`. No mobile, database, admin, credentials or authentication changes.

## Changes

- Footer Privacy Policy, Terms of Service and Contact links now have real `/privacy`, `/terms` and `/contact` pages with home navigation and English/Arabic switching.
- Content is grounded in existing `app/app/privacy-policy.tsx`, `app/app/terms-of-service.tsx` and website waitlist fields. Draft company names/addresses and unverified security/compliance assertions were excluded. This is not a new legal certification or legal review.
- Both generic App Store URLs now go to the existing waitlist section and say Join waitlist. Apple's public lookup API returned `resultCount: 0` for OLFi ID `6759198028`; no public listing was advertised.
- Calculator tenure now says months in both languages; displayed duration is localized. Existing monthly amortization math is preserved.

## Verification

- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed using Next.js 16.2.4. Required network access for existing Google Fonts. Build emitted `/`, `/privacy`, `/terms`, `/contact` static routes.
- Production build locally served on `127.0.0.1:3107`: each new route returned HTTP 200.
- Playwright: clicked home footer Privacy Policy, policy footer Terms, Terms footer Contact, then Contact Join waitlist; each reached the correct route/anchor.
- English desktop (1440×1000) and Arabic mobile (390×844) rendered. Arabic policy screenshot inspected: readable text, correct RTL, no clipping.
- Calculator browser check: AED 120,000, 12% current vs 10% assumed refinance, 36 months → AED 4,092 total estimated saving; moving tenure slider to minimum 6 months → AED 711. Independently recomputed using monthly amortization, matching both displayed outputs.
- Existing home navigation anchors have matching sections: features, how-it-works, compare, faq, waitlist. No waitlist submission made; this worker is forbidden to write to the database.
- Temporary evidence: `/tmp/olfi-web-friday-evidence/playwright/`.

## Remaining external verification

- Source changes are not yet deployed by this worker. Controller owns deployment and live-route checks.
- Existing contact emails `support@olfi.ae` and `privacy@olfi.ae` are preserved from mobile policy. Public DNS query for `olfi.ae` returned NXDOMAIN on this check. Mail delivery is not working/verified; controller needs a verified authorized contact or domain configuration before claiming contact readiness.
- Apple ID is not publicly listed; TestFlight distribution is separate.
