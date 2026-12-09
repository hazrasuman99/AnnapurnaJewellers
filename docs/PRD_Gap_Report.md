# PRD v1.0 vs code: gap report (2026-12-09)

Method: searched the code for each module's key requirements. "Present" means the feature exists in code;
it does **not** mean it was tested against every acceptance criterion.

## Fixed in this pass: GST [CRITICAL, FR-13-05]
| Where | Problem | Fix |
|---|---|---|
| `OrderService` `POST /api/orders` (used by the frontend) | Took GST-inclusive `FinalPrice` and added **another flat 3%**, so customers were overcharged | Splits the inclusive price via the price breakdown into 3% / 5% parts; saves a price snapshot |
| `OrderService` checkout-session path | Same double GST (inclusive price + GST again) | Same split helper (`OrderLinePricing`) |
| Order email | Single "GST (3%)" line | 3% (metal + wastage) and 5% (making) lines |
| Invoice PDF | "CGST/SGST @ 1.5%" on all tax | CGST/SGST 1.5% + 2.5% split; IGST for buyers outside West Bengal |
| GST refund report | Tax reversed as flat 3/103 | Uses each order's real tax share |
| Cart, checkout, account and admin order pages | Worked GST back from a flat 3% | Use the per-item split from the price engine |

Older orders without split data show all of their tax as 3% so totals still match.

## Module status
| Module | Status | Main gaps |
|---|---|---|
| 01 Auth | Partial | Login page has no mobile OTP or Google sign-in (backend has OTP). No lockout after 5 failed logins. JWT kept in `localStorage`, not an httpOnly cookie (NFR-01-04). Password rule is min 6 characters (PRD: 8 + mixed). OTP expires in 5 min (PRD: 10). bcrypt cost not set to 12. |
| 02 Profiles | Partial | No 5-address limit found. No account deletion / anonymisation (FR-02-07). |
| 03 Catalogue | Partial | No CSV bulk upload, product videos or duplicate-product action. Hallmark, statuses and composition are present. |
| 04 Search | Partial | Search endpoint exists. No typo tolerance, typeahead UI or zero-result logging. |
| 05 Filters | Partial | Price, weight and metal filters exist. "Making charges: low to high" sort not found. |
| 06 Wishlist | Present | "Notify Me" notification templates exist. |
| 07 Cart | Partial | `CartService` has the 15-min price lock, but **the frontend cart is local and never calls it**: no countdown and no gold-rate line in the UI. Gift wrap is missing. `CartService` has no EF migrations. |
| 08 Checkout | Partial | No guest checkout and no shipping insurance (₹25k+). The ₹5,000 COD limit was not found. EMI UI exists. |
| 09 Payments | Partial | High-value `VerificationPending` (₹2L+) and refunds exist. Advance payment exists only for custom orders, not for made-to-order products. |
| 10 Orders | Present | Snapshot, invoice PDF and lifecycle exist. The checkout-session snapshot leaves metal, weight and making fields empty. |
| 11 Tracking | Partial | Tracking API exists. No guest tracking route found in the frontend. |
| 12 Reviews | Present | Ahead of plan (PRD defers it to Phase 1). |
| 13 Pricing engine | Present | Formula and split are correct (matches AC-13-01). Only PER_GRAM making mode is used, not PERCENTAGE or FIXED. Diamonds and gemstones are taxed at 3%, which the PRD does not specify. |
| 14 Rates | Partial | Rate history exists. No public "Gold Rate Today in Howrah" page, no scheduled rate updates, no 10%-change warning found. |
| 15 Diamonds / 16 Gemstones | Present | Rate matrix and ratti rates. |
| 17 EMS | Minimal | Only `SiteConfig`; no Experience model. |
| 18 SEO | Missing | No sitemap and no JSON-LD schema markup. |
| 19 Lifecycle | Present | All 7 statuses. |
| 20 Gold exchange | Missing | Phase 1. Only a mention on the Contact page. |
| 21 Custom jewellery | Present | Ahead of plan. |
| 22 WhatsApp | Present | Meta WhatsApp channel and templates. |
| 23 Admin dashboard / 24 Analytics | Present | |
| 25 Notifications | Present | Email, SMS and WhatsApp dispatcher with retries. |

## Run blocker (not fixed)
ProductService does not migrate on startup, and `dotnet ef migrations list` shows **every** migration as pending,
including `InitialCreate`, while the tables already exist. As a result `Products.Status` is missing and
`GET /api/products` returns 500. Fixing this needs a decision: mark the already-applied migrations as applied,
then run the rest.
