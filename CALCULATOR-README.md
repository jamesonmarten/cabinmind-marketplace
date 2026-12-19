# Dev Cabin Project Cost Calculator

A step-by-step wizard at **`/calculator`** that builds an itemized estimate from
Dev Cabin's published starting prices, gates the breakdown behind a short lead
form, and emails the lead to `NOTIFY_EMAIL`.

## How it's organized

```
lib/calculator/
  pricing.config.js      <- the service catalog and prices (mirrors devcabin.tech/pricing)
  pricingEngine.js       <- pure calculation + formatting functions — unit tested
  pricingEngine.test.js  <- pins every price to the published list; run with `npm test`

components/calculator/
  CalculatorApp.js       <- wizard state + step routing (Business → Goals → Services → Quote)
  TotalBar.js            <- sticky running total (desktop sidebar / mobile bottom bar)
  quotePdf.js            <- downloadable PDF estimate
  steps/                 <- one file per wizard step

pages/calculator/index.js  <- the page
pages/api/calculator-lead.js <- emails the lead via Resend (rate limited 5 / 10 min per IP)
```

## Prices come from devcabin.tech

The source of truth is `content/pricing.ts` in the **devcabin-site** repo, shown
at https://devcabin.tech/pricing. When a price or tier changes there:

1. Update the matching entry in `lib/calculator/pricing.config.js`.
2. Update the `PUBLISHED` table in `lib/calculator/pricingEngine.test.js`.
3. Run `npm test`. The test fails if the catalog and the table disagree, or if a
   service is added or removed on only one side.

Price units: `flat` (fixed), `from` (starting price), `monthly`, and `hourly`
(CRM automation at $125/hour, never totalled; estimated on a call).

## What the calculator deliberately does not do

- **No discounts, rush fees or complexity multipliers.** Dev Cabin agrees a fixed
  price in writing before work starts, so the calculator shows starting prices only.
- **No "typical agency" comparison.** There is no verified data behind one.
- **Only services Dev Cabin sells.** No social media, branding, email marketing,
  e-commerce, hosting plans or ad-spend management.

## Lead delivery

`/api/calculator-lead` recomputes the estimate server-side from the selected
service keys (so the email can't be spoofed with fake prices), escapes all
visitor input, and sends it with Resend using `RESEND_API_KEY`,
`RESEND_FROM_EMAIL` and `NOTIFY_EMAIL`. The lead's email is set as reply-to.
If sending fails, the visitor still sees the estimate plus a note to email
info@devcabin.tech.
