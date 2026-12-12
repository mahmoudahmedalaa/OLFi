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
- Contact follow-up: lint, TypeScript and production build passed again. Rebuilt Contact browser snapshot shows both Gmail mailto links; HTTP 200 and expected mailto checks passed for Contact, Privacy and Terms with no `@olfi.ae` remaining on those pages. No message sent.
- Temporary evidence: `/tmp/olfi-web-friday-evidence/playwright/`.

## Remaining external verification

- Source changes are not yet deployed by this worker. Controller owns deployment and live-route checks.
- Replaced unavailable `olfi.ae` addresses with the two contacts already published in `shared/index.html:800–801` and canonical `docs/OLFi QFTH Startup One-Pager.pptx` slide 1: Ahmed Osman (`ahmedfagiry@gmail.com`) and Mahmoud Alaaeldin (`mahmoudahmedalaa@gmail.com`). Privacy requests use Mahmoud's established contact. Gmail DNS returned NOERROR and five MX records. No email was sent; mailbox receipt is not claimed verified. The original `olfi.ae` domain still returned NXDOMAIN and is no longer used on these website pages.
- Apple ID is not publicly listed; TestFlight distribution is separate.

## Production verification — 12 December 2026, 15:23 Cairo

- Controller deployed source `4a40ab9` to `https://olfi.vercel.app`.
- Live HTTP checks: `/privacy`, `/terms`, `/contact` all return 200 with the expected established Gmail mailto links; no unavailable `@olfi.ae` address remains on those pages.
- Live home HTML contains the correct remaining-tenure months label and waitlist section; generic App Store placeholder URL is absent.
- Live Playwright flow: home footer Privacy Policy → Terms of Service → Contact → Join waitlist reached the correct pages and `/#waitlist` with existing required name/email form. Nothing submitted.
- Live Arabic switching and mobile width 390×844: calculator shows `المدة المتبقية (أشهر)`, `36 شهرًا` and AED4,092; Arabic Contact renders Ahmed/Mahmoud names and both Gmail links correctly.
- Screenshot of live Arabic mobile calculator: `/tmp/olfi-web-friday-evidence/production-calculator-ar-mobile.png`.
- Mail links and Gmail DNS were verified; no email sent and inbox receipt is not claimed.
