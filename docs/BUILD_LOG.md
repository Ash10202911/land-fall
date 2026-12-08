# Build log

Written by Claude Code during `/build-core`.

## Plan
1. F1: Next.js 16 app, Tailwind, shadcn-style UI, Supabase clients, proxy for session refresh, bottom tab nav and top nav, PWA manifest and icons, npm scripts.
2. Schema in one migration: tables, RLS on every table, security definer helpers, RPCs (onboard, submit/update/withdraw quote, award_quote, get_award_contacts).
3. F2: magic link sign-in, /auth/callback, 3-field onboarding via onboard(), signed-out redirect.
4. F3: post-a-job form with port typeahead, Zod server validation, past deadline rejected.
5. F4: feed (hides own and closed jobs, filters) and job detail page.
6. F5: sealed quotes via RPCs, totals per currency, My Quotes; RLS tests for SEC-1 and SEC-4.
7. F6: compare and award, contact handoff with bank-details warning; RLS tests for SEC-2 and SEC-3.
8. F7: /admin (404 for non-admins), trust and suspend controls; RLS tests for SEC-5 and SEC-6.
9. F8: sendEmail() with Resend and console fallback, recipient unit tests.
10. Final: Playwright iPhone journey, security-reviewer, README, done table, push and PR.

## Features
| Feature | Status | Tests added | Notes |
|---|---|---|---|
| F1 Skeleton and mobile layout | done | utils unit test; build, lint, typecheck green | Schema, RLS and seed landed in the same commit; db:reset verified. shadcn-style components written by hand (no CLI). |
| F2 Sign-in and onboarding | done | auth.test.ts (email, onboarding, profile, safe redirect); manual run: magic link via Mailpit, onboarding, landed on feed, 375px no overflow, no console errors | Profile page and sign out added here (needed for contact details). |
| F3 Post a job | done | job.test.ts (FCL/LCL/Air rules, ports differ, past deadline), domain.test.ts; manual run at 375px: typeahead, past deadline rejected with inline error, valid job posted | Deadline entered as UTC date and time to avoid timezone ambiguity. |
| F4 Job feed and detail | done | manual run: feed hides own, closed and awarded jobs; mode filter; detail page | Closed state computed on read (deadline_at) with no cron. Empty state rendered by feed. |
| F5 Sealed quotes | done | quote.test.ts (3 unit); RLS: sec1-quotes-sealed (8 tests), sec4-quote-deadline (9 tests); manual run: 2-line multi-currency quote sent, totals per currency, appears in My Quotes | Quote writes go through submit_quote/update_quote/withdraw_quote (security invoker, atomic, RLS still applies). Fixed an ambiguous jobs/quotes embed found in the browser. |
| F6 Compare and award | done | RLS: sec3-award (9 tests), sec2-contacts (7 tests); mutation check (opened quotes policy, sec1 failed 6 tests, then restored); manual run: stacked cards, expand lines, two-step confirm, award, contacts and bank warning | Added a My jobs view on the Jobs tab (not in spec) so posters can reach their jobs and quotes. Award is allowed after the deadline and before it (poster decides). |
| F7 Admin | done | RLS: sec5-suspended (5 tests), sec6-own-company-admin (9 tests), rls-enabled (2 tests); manual run: /admin lists companies with verify and suspend at 375px | Non-admin 404 is covered by the Playwright journey. RLS tests leave their companies in the local DB; db:reset clears them. |
| F8 Email notifications | done | email.test.ts (9 tests: recipients per event, footer, console fallback, Resend path, failure does not throw, masked address, no amounts or contact details in email) | Recipient lookup uses the service role on the server only (src/lib/supabase/admin.ts). Console fallback masks the recipient address to keep personal data out of logs. Emails link to the job and never contain quote amounts or contact details. |

## Blocked or carried over
- Security review (independent, read-only): no blocking findings. Fixed in migration 20261119000200: award rejects a winner whose company is suspended, onboard cannot orphan a company, tighter search_path, no existence probe in award_quote, phone format check, magic link redirect uses NEXT_PUBLIC_APP_URL only.
- Not done (outside the spec, recommended next): app-level rate limiting and email debounce on quote withdraw and resubmit; an append-only audit log for admin trust and status changes; blocking an admin from verifying their own company; a DB check that valid_until is not in the past.
- Production note: Supabase auth rate limits in supabase/config.toml are local values; set them in the hosted project.

## Next steps build (after the first release)
| Item | Status | Notes |
|---|---|---|
| Migration pipeline | done | db-migrate skips with a warning when secrets are missing; production history versions now match the file names |
| Cancel job, edit job | done | Migration 20261119000400: cancel_job and update_job (poster only; cargo and ready date lock once a live quote exists; deadline extend only). Live quotes become lost on cancel and quoters are emailed |
| Admin self-change guard | done | Trigger blocks an admin changing trust level or status of their own company (API users only) |
| Audit log | done | admin_audit_log written by trigger, readable by admins, shown on /admin |
| DB guards and limits | done | No past valid_until; max 5 quote attempts per company per job; max 20 jobs per company per 24h (non-admin) |
| Email debounce | done | Resubmitting after withdrawing does not email the poster again |
| S1 admin posts for a company, S2 repeat last job | done | jobs_insert policy allows admin for active companies |
| Error pages, skip link, admin search | done | |
| Playwright in CI, supabase start retry | done | CI runs the iPhone journeys |
| Backups, staging, monitoring, Supabase auth rate limits | not done | Dashboard settings; steps in README "Running it in production" |
| Sign-in rate limiting in the app | not done | Relies on Supabase Auth limits (set in the hosted project) |

## Dashboard build (analysis in docs/DASHBOARD.md)
| Rank | Feature | Status | Evidence |
|---|---|---|---|
| 1 | Needs-attention queue | done | buildActionQueue unit tests; e2e dashboard.spec.ts |
| 2 | Marketplace health and verification queue (admin) | done | Migration 20261119000500; RLS tests in sec8-dashboard-stats.test.ts (non-admins refused, no money or contact fields) |
| 3 | Quote scorecard (forwarders) | done | buildQuoteScorecard unit tests |
| 4 | Job scorecard (posters) | done | buildJobScorecard unit tests |
| 5 | Lane demand | done | buildLaneDemand unit tests |
| - | Decision: no cross-company price data | noted | Sealed quotes: price benchmarks need a minimum-contributors rule first |
| - | Decision: admin stats are counts and timings only | noted | Spec says admins have no access to quote contents |
| - | Nav: Dashboard added as a fifth tab | noted | Spec listed four tabs; the request added a dashboard |

## v2 phase 1: foundation (plan in docs/V2_PLAN.md, switch brief in docs/REQUESTER_QUOTER_VIEWS.md)
| Item | Status | Evidence |
|---|---|---|
| Migration 20261122000100: delivery suburb, postcode, unload type, regular work, needed-by date | done | RLS tests sec9-v2-job-details.test.ts (delivery needs a place, postcode format, needed-by after ready) |
| Street address released only at award (award_quote_with_address, job_delivery_addresses) | done | sec9: no direct writes, award rolls back without an address, Basic requester still blocked, only requester and winner can read it |
| Competition band (job_quote_bands): none / few / busy, never a count | done | sec9: only band and job_id columns, closed and awarded jobs excluded, signed-out refused |
| Ocean + sky theme | done | Tokens in globals.css; text colours meet AA |
| Requester / Quoter switch (sb_mode cookie, Zod-validated, defaults by role) | done | mode.test.ts; e2e modes.spec.ts (lands by role, switches, persists after reload) |
| Dashboard removed; parts moved | done | /dashboard redirects to /jobs (e2e); needs-attention and job scorecard on My requests, quote scorecard and lane demand on My quotes, marketplace health on /admin (e2e) |
| Map-first job cards: route map, flags, NEW since last visit, countdown ring, scope strip, containers, competition band | done | geo.test.ts (coordinates for every seeded port, framing, Pacific crossing), scope tests; e2e checks route map and competition band |
| Quick Request a quote form | done | job.test.ts (new fields, quote window presets); e2e journey and lifecycle post through it |
| Poster renamed Requester in screen text, code names and emails | done | email and lifecycle unit tests updated to the new wording; database function still returns 'poster', mapped in contacts.tsx |
| - Decision: menus have three items per mode | noted | Insights and My lanes arrive in later phases; Profile holds the admin link as before |
| - Decision: flags use emoji | noted | They show as letters (CN, AU) on Windows desktop browsers; phones show flags |
| - Decision: world outline is defined once per page | noted | Cards reference it with use; 62 cards went from 2.7 MB to 1.5 MB of HTML in development |
| Checks | pass | lint clean; typecheck clean; npm test 80 passed (11 files); test:rls 83 passed (10 files) after db reset; next build compiled; Playwright 5 passed on iPhone 13 (journey, lifecycle, 3 mode tests) |

## v2 phase 2: speed (lane alerts, rate cards, pre-filled quotes), on branch v2
| Item | Status | Evidence |
|---|---|---|
| Migration 20261123000100: lane_alerts, lane_alert_deliveries, rate_cards, rate_card_charges, save_rate_card | done | sec10-lanes-and-rate-cards.test.ts: 17 tests |
| Lane alerts and rate cards are private to the company (not even admins can read them) | done | sec10: other company, admin and signed-out callers read, edit and delete nothing; cannot plant rows on another company's card; suspended companies refused |
| Atomic card save (card and all rows, or nothing) | done | sec10: a bad row rolls the whole save back; limits of 20 alerts and 10 cards per company |
| Delivery log is server-only | done | Explicit deny-all policy (the existing "every table has a policy" test stays strict); sec10 checks no signed-in user can read or write it |
| Pre-filled quotes from a rate card | done | rate-cards.test.ts (container basis, 20ft or 40ft, per cbm and kg, zone by postcode, unload rule, service filter, warnings, 20-line cap); e2e builds a card in the app and checks the quote lines and total |
| Rate card in-app editor | done | e2e lanes.spec.ts (mistake shown on the field, nothing saved until valid) |
| Rate card upload | done as CSV | parseRateSheet tests (template round trip, quotes, BOM, semicolon files with decimal commas, row-numbered errors, size and row limits); e2e uploads good and bad files |
| Lane alerts: instant and daily | done | planRun tests (matching, no repeats, grouping, own jobs excluded); e2e: posting a matching job records the delivery; the daily route refuses callers without the secret, sends once and never repeats |
| Daily summary at 7am Sydney | done | Two cron times (20:00 and 21:00 UTC) cover daylight saving; sydneyHour tests; the route acts only when it is 7am in Sydney |
| Menu: My lanes added to Quoter mode | done | mode.test.ts |
| - Decision: rate cards upload as CSV, not .xlsx | noted | Excel opens and saves CSV; reading .xlsx needs a third-party library, which is a supply-chain and security trade-off to decide on separately |
| - Decision: rate card amounts are stricter than quote amounts | noted | Commas must be real thousands separators (1,250.50). Semicolon files use a decimal comma. Anything ambiguous is rejected rather than guessed |
| - Decision: a human always sends the quote | noted | Pre-fill only; lines changed by the forwarder are marked "edited" |
| - Decision: alert emails carry public job details only | noted | No street address, no quotes, no price except the recipient's own rate card total |
| - Needs for production | open | RESEND_API_KEY and a sending domain (otherwise emails go to the server log); CRON_SECRET in Vercel (16+ characters); SUPABASE_SERVICE_ROLE_KEY already set |
| Found while testing | fixed | A form submitted with a React action cleared the name and port after a rejected upload; the upload and add-lane forms now keep what was typed |
| Checks | pass | lint clean; typecheck clean; npm test 120 passed (13 files); test:rls 100 passed (11 files) after db reset; next build compiled; Playwright 10 passed on iPhone 13 |

## Definition of done
| # | Item | Evidence | Pass |
|---|---|---|---|
| 1 | F1 to F8 built, each with its check passing | Features table above; each feature committed with its checks run | Pass |
| 2 | lint, typecheck, test, test:rls, build all pass | lint and typecheck clean; npm test 31 passed (6 files); npm run test:rls 52 passed (7 files, SEC-1 to SEC-6 plus RLS-on-every-table); npm run build compiled | Pass |
| 3 | Playwright journey passes | tests/e2e/journey.spec.ts on an iPhone 13 viewport: agent posts (past deadline rejected), two forwarders quote (sealed), Basic agent cannot award, admin verifies, agent awards, winner sees contacts, loser does not, non-admin gets 404 on /admin, no console errors. 1 passed | Pass |
| 4 | README updated | README.md: local setup, env vars, console email fallback, deploy steps | Pass |
| 5 | Branch core-build pushed, PR open to main | See PR link in the final report | Pending until push |

## v2 phase 3: decide with confidence
| Item | Status | Evidence / notes |
|---|---|---|
| Quote lines say what they cover (destination, customs, delivery, other) | done | Migration 20261124000200; rate-card pre-fill sets the category; validation test |
| Like-for-like comparison | done | compare.test.ts (13); e2e: lowest complete badge, missing legs flagged, "show only quotes that cover everything" |
| - Decision: no exchange rate | noted | Different currencies are never compared or totalled; a note says so. The badge needs 2+ complete quotes in the same currency |
| - Decision: older quotes | noted | Quotes with no tagged lines show "coverage was not tagged" and get no warnings or badge |
| Public questions and answers | done | sec11 RLS tests (18); question validation tests; e2e: contact details refused, unanswered question hidden from other forwarders, asker never named, answer visible to all |
| - Decision: askers are anonymous | noted | Only the asking company sees "Your question". Limits: 3 per job per company, 20 per 24 hours |
| One-tap extend | done | Database rule: requester only, last 12 hours, no live quotes, 24 or 48 hours, max twice. e2e covers both extensions, the refusal of a third, and a job with a quote. Lane alerts re-sent once per extension (delivery log now keyed by round) |
| Everyone starts on one screen | done | A first screen asks "I need a quote" or "I want to quote"; the Requester/Quoter switch stays. Company type no longer decides the default side. e2e updated |
| Language (English and Simplified Chinese) | parked | Translation wiring, per-person setting and per-recipient email language are in, but the Chinese dictionary is empty and the switch is hidden. Needs writing and native review before it is shown |
| - Needs for production | open | Apply migrations 20261123000100, 20261124000100, 20261124000200 before the code goes live; RESEND_API_KEY, EMAIL_FROM, CRON_SECRET in Vercel. Never set DEMO_* in production |
| Checks | pass | lint clean; typecheck clean; npm test 145 passed; test:rls 118 passed after db reset; next build compiled; Playwright 13 passed (iPhone 13) from a clean seed |

## Sign-up: company website
| Item | Status | Evidence / notes |
|---|---|---|
| New companies give a website at sign-up | done | onboarding form and onboard() require it; accepts "acme.com" or a full address, stored as https; only http(s) with a real host. Unit tests for the validator; RLS test refuses an empty or javascript: address |
| Website is private | done | Stored in company_sites: readable only by its own company and admins, no API writes. RLS test covers other company, anonymous, own, admin and write attempts |
| Admin sees the website | done | Link on each company in the admin page (opens in a new tab, noopener, nofollow); "No website on file" for older companies |
| - Decision: no business number | noted | Per the founder: people do not remember them. Website only |
| - Decision: new companies can post straight away | noted | Per the founder: no approval hold. Spam is handled by Verified-only awarding, per-company limits and suspension |
| - Needs for production | open | Apply 20261125000100_company_website.sql before the code goes live. Not done: sign-in email rate limits and a bot check (need a Turnstile or similar key) |
| Checks | pass | lint, typecheck, build clean; npm test 148 passed; test:rls 119 passed; Playwright 13 passed |

## CargoTribe: new name and landing page
| Item | Status | Evidence / notes |
|---|---|---|
| Renamed Southbound to CargoTribe | done | Page titles, app manifest, sign-in, onboarding, nav, email sender name and footer. Logo and icons from the supplied artwork (app icons, favicon, maskable icon regenerated) |
| Landing page is the sign-in page | done | /sign-in: headline, sign-in card up front, three trust facts, three real portal screens, agent and forwarder sections, closing call to action. Signed-in visitors still go straight to the portal |
| Honest copy | noted | No statistics, testimonials or savings claims. Only things the product does today |
| Real screenshots | done | public/marketing/*.png, captured from the app with demo data at phone size |
| Found while building | fixed | On a phone, the job card's "Monthly" chip squeezed the heading into a narrow column; the chip now wraps below it |
| Video scripts and shot lists | done as scripts | docs/MARKETING_SCRIPTS.md. The videos themselves are not recorded |
| - Not done | open | The portal's own colours are still the earlier teal theme, not the logo blue; the page copy is English only (Chinese waits on the dictionary); NEXT_PUBLIC_APP_URL and the cargotribe.com.au domain are set in Vercel by the founder |
| Checks | pass | lint, typecheck, build clean; npm test 148 passed; Playwright 14 passed (new landing test) |

## Landing page, second version: interactive and human
| Item | Status | Evidence / notes |
|---|---|---|
| Real demo videos with zoom | done | Three screen recordings of the actual portal (post a job, compare and award, quote from a rate card), recorded on the local stack with demo data: slow typing, tap ripples, on-screen captions, zoom in and out. public/marketing/video-*.webm with poster frames. They load only when played |
| Interactive "A day on CargoTribe" | done | Five steps with two example people; steps through itself, then follows taps; reduced-motion respected. Labelled as an example |
| "The usual way / On CargoTribe" switch | done | A pile of messy quotes against the same prices side by side. Labelled as an illustration |
| "Pick your lane" | done | Choose origin, port and mode and see the alert email a forwarder would get. Nothing is saved |
| Warmer voice and look | done | New headline and copy, handwritten notes (Caveat), a warm amber accent |
| - Honest content | noted | No statistics, testimonials or savings claims. People and prices in the demos are made up and labelled |
| - Not done | open | Videos have captions only, no voice-over; Chinese copy; in-portal colours still teal. The videos total about 9 MB and load on demand |
| Checks | pass | lint, typecheck, build clean; Playwright 14 passed (landing test now taps through each demo) |

## Sign-in with email and password
| Item | Status | Evidence / notes |
|---|---|---|
| Create account with company name, email and password | done | Landing card, "Create account" tab. Country, website and company type follow on the setup page, with the company name already filled in |
| Sign in with email and password | done | "Sign in" tab. A wrong email or password gets one message that does not say which was wrong |
| Forgot password | done | Emails a reset link; the answer is the same whether or not the address has an account. The link signs the person in and opens "Choose a new password" |
| Set a password later | done | Profile page, for anyone who first joined by emailed link |
| Emailed sign-in link kept as a backup | done | "Email me a sign-in link instead" |
| Password rules | done | 8 to 72 characters, typed twice when set or changed. Local Supabase config set to match (minimum_password_length = 8) |
| Typed fields survive a mistake | fixed | React clears every field after a form action; a wrong password would have wiped the email and company name. The new forms submit without the automatic reset (browser test proves it) |
| Company name reaches the admin | done | Admin page already shows name, country, type and website; verification stays a manual admin step. Companies start Basic |
| - Needs in production | open | In Supabase: Authentication, Providers, Email: choose whether "Confirm email" is on (recommended on, so addresses are proven) and set minimum password length to 8; add the site address and /auth/callback to the redirect URLs; connect custom SMTP (Resend), because the built-in sender only delivers to team members and is rate limited |
| - Not done | open | Bot check on sign-up (needs a Turnstile key); showing the owner's email on the admin company card |
| Checks | pass | lint, typecheck, build clean; npm test 154 passed; test:rls 119 passed; Playwright 19 passed (5 new auth tests, including a real reset email followed from the local inbox) |

## Speed, password field and pointer fixes
| Item | Status | Evidence / notes |
|---|---|---|
| Pages slow to switch | fixed | Server functions ran in Washington (iad1) while the database is in Singapore (ap-southeast-1): every query crossed the Pacific. vercel.json now pins functions to Singapore (sin1) |
| Instant feedback on taps | done | Loading screen for jobs, quotes, lanes, request and profile. Not on /admin, so a non-admin still gets a real 404 status there (journey test) |
| Requester / Quoter switch | done | The tapped side lights up at once (optimistic), the page follows |
| Password shown while typing at sign-up | fixed | The field only hid text after pressing the eye; it now starts hidden (browser test) |
| Hand pointer | fixed | Tailwind 4 gives buttons the arrow; buttons, tabs, selects and labels now show the hand |
| - Note | noted | Inside the loading screens, a job page that does not exist shows the not-found page with a 200 status (marked noindex by Next.js) |
| Checks | pass | lint, typecheck, build clean; npm test 154 passed; Playwright 19 passed |

## Link preview for LinkedIn and other shares
| Item | Status | Evidence / notes |
|---|---|---|
| Share picture | done | app/opengraph-image.tsx builds a 1200x630 card at build time: logo, "Freight's easier with friends.", a sealed-quotes card and "Join the tribe". Landing colours and the Bricolage Grotesque font (Open Font Licence, saved in src/assets/fonts) |
| Share title and text | done | metadataBase https://www.cargotribe.com.au, og:title "CargoTribe: Freight's easier with friends", en_AU, large Twitter/X card |
| Picture reachable signed out | fixed | /opengraph-image has no file extension, so the sign-in guard redirected it; the proxy matcher now skips it (browser test) |
| Email (production settings, not code) | done | Supabase auth emails go through Resend from noreply@cargotribe.com.au on the verified domain (DNS: send, rsend CNAMEs, resend._domainkey, _dmarc); email limit 30 an hour; "Confirm email" on. Titan records untouched |
| Checks | pass | lint, typecheck, build clean; npm test 154 passed; Playwright landing tests 2 passed against a production build |

## Tell new companies they are being checked
| Item | Status | Evidence / notes |
|---|---|---|
| Notice while unverified | done | Every app page shows "We're checking your company" for an active, Basic company: usually within one business day, what they can do now, and that awarding opens once verified. Hidden once verified or when suspended (journey test checks both) |
| Clearer wording | done | Profile and the award box now say we check by hand, how long it takes, and that we email when done |
| Email to support on sign-up | done | Onboarding emails BRAND.supportEmail with the company name, country, type, website and sign-up email, plus a link to /admin. Never blocks onboarding if the email fails |
| Email when verified | done | Only a real change from Basic to Verified emails each member once, in their language; clicking Verify twice sends nothing twice (unit tests in verification-emails.test.ts) |
| - Note | noted | These emails only send once RESEND_API_KEY and EMAIL_FROM are set in Vercel; until then they go to the server log like the other app notifications |
| Checks | pass | lint, typecheck, build clean; npm test 157 passed. Playwright journey not run locally (an old dev server held the port); runs in CI |

## Contact name and mobile at sign-up
| Item | Status | Evidence / notes |
|---|---|---|
| Asked at sign-up | done | Onboarding asks "Your name" and "Mobile" (with country code, at least 8 digits) before the company details; both required, checked with Zod on the server (auth.test.ts) |
| Saved before the company exists | done | The profile is updated first (RLS profiles_update_own), then the onboard RPC runs, so no new company is left without a contact for the award winner |
| Support email | done | The "New company to verify" email now has a Contact line with name and mobile (verification-emails.test.ts) |
| Browser test | done | auth.spec: a missing mobile is refused on the field, and the saved name and mobile show on Profile; journey.spec fills both |
| - Note | noted | Phone stays optional on the Profile page so existing members can still save their name; existing companies have no mobile until they add one |
| Production data | done | TEST Orient Freight Agents, TEST Harbour Forwarding, TEST Southern Cross Logistics and Guest Demo Agency suspended; their 2 open jobs cancelled. Nothing deleted. Dals left as is |
| Checks | pass | lint, typecheck, build clean; npm test 158 passed. Playwright runs in CI |

## Sign-up and reset emails out of spam
| Item | Status | Evidence / notes |
|---|---|---|
| Sender records | checked | SPF (send.cargotribe.com.au via Resend), DKIM (resend._domainkey) and DMARC (p=none) all resolve; Titan records untouched. Resend click and open tracking are off |
| Branded templates (production settings) | done | Confirm sign up, Magic link and Reset password in Supabase now use the CargoTribe templates in supabase/templates/: clear subject, why you got it, one button, support address |
| Links on our own domain | done | Buttons go to https://www.cargotribe.com.au/auth/callback with token_hash (verifyOtp) instead of a supabase.co link. Same domain as the sender, and the link works in any browser, so opening it in the Gmail app no longer fails |
| - Note | noted | Local Supabase still uses its default templates (the e2e reset test reads the default /verify link from Mailpit) |
| - Later | todo | Once mail lands in the inbox for a few weeks, move DMARC to p=quarantine |

## Quote details: shipping line, delivery, air and charge coverage
| Item | Status | Evidence / notes |
|---|---|---|
| Shipping line / airline | done | Asked on the post form; required (or "Not known yet") for FCL on CFR, CIF, CPT and CIP, where the seller books the carrier and the destination THC depends on the line |
| Delivery details | done | Total weight required when delivery is asked for; side-loader or loading dock; over-dimension flag with sizes (enforced by a database constraint) |
| Air freight | done | Pieces, chargeable weight (1 cbm = 167 kg) and air-specific standard charges |
| Quote coverage | done | Quote lines can now be tagged pickup or freight, so EXW, FCA, FAS and FOB quotes are checked for those legs. DDP now starts with all destination services on |
| Standard charges | done | Forwarders add charges with one tap, filtered by Incoterm, mode and cargo flags (src/lib/charges.ts, charges.test.ts). The list needs the founder's review |
| - Note | noted | Rate cards still cover destination, customs and delivery only; the Edit job form and lane-alert emails do not show the new fields |
| - Open question | noted | DAP and DPU still start with customs clearance only |
| Checks | pass | lint, typecheck, build clean; npm test 166, test:rls 122, e2e 22 passed |
