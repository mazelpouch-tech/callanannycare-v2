# ELAM Services — Phase 1 and Phase 2 implementation plan

Turning the Call a Nanny codebase into the ELAM multi-service platform without losing any existing feature.

Design reference: the ELAM Services Homepage canvas (English and French desktop, brand family, phone).

## What the codebase gives us today

| Area | State today | Consequence for ELAM |
|---|---|---|
| Serverless API | 12 functions, which is the Vercel limit | No new endpoint files. Every new capability is an `action` or query param on an existing file. |
| Workers | `nannies` table, `Nanny` type, nanny portal under `/nanny` | Keep the table and type names. Add a `service_category` column and relabel in the UI. |
| Bookings | `bookings` table, childcare-specific fields (children count, ages, hotel) | Add `service` and `hire_type` columns. Childcare fields become optional per service. |
| Quotes | Admin page that generates a PDF in the browser, nothing stored | Leads need a new table. Quotes stay as they are. |
| Careers | Form builds a WhatsApp message to the business number, nothing stored | Phase 1 adds a service field. Phase 2 stores applications. |
| Partners | Static config in `src/data/partners.ts`, booking link `/book/:slug` | Add allowed services per partner in Phase 2. |
| Branding | Title, manifest and theme colour fixed at build time in `index.html` and `vite.config.ts` | ELAM is a second Vercel project built from the same repo with a brand env var. |
| i18n | `translations.ts`, `en` and `fr`, about 1,000 keys | New keys under an `elam` namespace, both languages from day one. |
| Migrations | `POST /api/seed` runs `ALTER TABLE ... IF NOT EXISTS` | All schema changes go there, additive only. |

## Architecture decision: one repo, two Vercel projects

- The repo stays one codebase and one database.
- A second Vercel project, "elam-services", deploys from the same `main` branch with `VITE_BRAND=elam`. Call a Nanny keeps `VITE_BRAND=callananny` (default when unset).
- Both projects share `DATABASE_URL`, Resend and WhatsApp env vars, so a lead or booking created on ELAM shows in the same admin.
- A brand config module picks name, logo, colours, manifest values, home page and navigation at build time. No runtime hostname sniffing.
- Each project gets its own domain: `callanannycare` as today, and the ELAM domain once registered.

Why not one project with two domains: the PWA manifest, title and theme colour are baked in at build, and the service worker would be shared. Two projects avoids that for the cost of one extra Vercel project.

---

## Phase 1 — Lead capture (about one week)

Goal: ELAM is live with the six service pages and a request form. Every request lands in the admin with a status, and the team is notified by email and WhatsApp. No new booking logic.

### 1.1 Brand config and second deployment

Files: `src/brand/index.ts` (new), `src/brand/callananny.ts` (new), `src/brand/elam.ts` (new), `vite.config.ts`, `index.html`, `src/App.tsx`, `src/components/Navbar.tsx`, `src/components/Footer.tsx`.

- `src/brand/index.ts` exports `BRAND` from `import.meta.env.VITE_BRAND`, with fields: `id`, `name`, `tagline`, `logo`, `logoIcon`, `themeColor`, `colors` (CSS variables), `fonts`, `whatsappNumber`, `email`, `homeRoute`, `nav` (links), `services` (list of enabled service slugs).
- `vite.config.ts` reads the same env var to set manifest `name`, `short_name`, `theme_color` and icons.
- `index.html` title and meta description are replaced at build by a tiny Vite plugin or by `document.title` in `App.tsx` on mount. Keep the Call a Nanny SEO pages untouched.
- `App.tsx` mounts the ELAM routes only when `BRAND.id === 'elam'`, and the Call a Nanny home and SEO routes only when `BRAND.id === 'callananny'`. Admin, nanny, supervisor and partner routes are mounted for both.
- `Navbar` and `Footer` read links and logo from `BRAND`.
- Add `.env.example` entries and document the two Vercel projects in `CLAUDE.md`.

Done when: `VITE_BRAND=elam npm run build` and the default build both pass, and each renders its own home page.

### 1.2 Service catalogue

Files: `src/data/services.ts` (new).

One config object per service, used by every later step:

```ts
export type ServiceSlug = 'childcare' | 'housekeeping' | 'gardening' | 'homecare' | 'security' | 'drivers';
export interface ServiceConfig {
  slug: ServiceSlug;
  enabled: boolean;              // false = shown as "coming soon", no form submission
  color: string;                 // card accent from the mockup
  hireTypes: ('hourly' | 'monthly' | 'live_in')[];
  needsChildrenInfo: boolean;    // true only for childcare
  needsLicence: boolean;         // true for security
  pricing?: { hourlyRate: number; minHours: number; eveningSupplement?: number };
}
```

Labels and descriptions live in `translations.ts` under `elam.services.<slug>`, not in the config.

Launch set: childcare, housekeeping, gardening enabled. Home care, security, drivers present but `enabled: false`.

### 1.3 ELAM public pages

Files: `src/pages/elam/Home.tsx`, `src/pages/elam/ServicePage.tsx`, `src/pages/elam/HowItWorks.tsx`, `src/pages/elam/Business.tsx`, `src/pages/elam/Request.tsx` (all new), `src/i18n/translations.ts`.

- `Home` reproduces the mockup: hero with request panel, six service cards, two hiring modes, how it works plus vetting, business band, careers teaser, footer.
- `ServicePage` is one component at `/services/:slug` fed by `services.ts`: hero, what is included, hire types, prices from config or "on quote", request form prefilled with the service.
- `Request` is the standalone form at `/request`, also embedded in the hero. Fields: service, city, hire type, start date, name, phone, email, message, consent. Childcare requests can offer a "Book now" link to the existing `/book` flow instead.
- `Business` is the hotels, riads and residences page with the partner quote request (same form, `client_type = 'business'`).
- Careers: reuse the existing `Careers.tsx` and add a service selector to the form and WhatsApp summary. ELAM nav points to it.
- Copy for both languages comes from the canvas (English and French boards).

Done when: all pages render in `en` and `fr`, pass the phone-width check, and the request form submits.

### 1.4 Lead storage and notifications

Files: `api/_seed.ts`, `api/bookings.ts`, `api/_emailTemplates.ts`, `src/types/index.ts`.

Schema, added to `_seed.ts`:

```sql
CREATE TABLE IF NOT EXISTS service_requests (
  id SERIAL PRIMARY KEY,
  brand VARCHAR(20) DEFAULT 'elam',
  service VARCHAR(30) NOT NULL,
  hire_type VARCHAR(20) DEFAULT 'hourly',
  client_type VARCHAR(20) DEFAULT 'family',   -- family | business
  client_name VARCHAR(255) NOT NULL,
  client_email VARCHAR(255) DEFAULT '',
  client_phone VARCHAR(50) DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  start_date VARCHAR(20) DEFAULT '',
  message TEXT DEFAULT '',
  locale VARCHAR(10) DEFAULT 'en',
  status VARCHAR(20) DEFAULT 'new',           -- new | contacted | quoted | won | lost
  admin_notes TEXT DEFAULT '',
  booking_id INTEGER,                         -- set when converted
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

API, inside `api/bookings.ts` because it already has the email and WhatsApp helpers:

- `POST /api/bookings` with `action: 'service_request'` inserts a row, emails the admin inbox, sends the WhatsApp Business notification, and emails the client a confirmation in their locale.
- `GET /api/bookings?type=service_requests` returns the list for the admin (auth as existing admin routes).
- `PUT /api/bookings/[id]` with `action: 'update_service_request'` updates status, notes and `booking_id`.

Types: `DbServiceRequest` and `ServiceRequest` in `src/types/index.ts`, with the camelCase mapping in `DataContext`.

Done when: a submitted request appears in the DB, the admin gets email and WhatsApp, the client gets a confirmation, and the seed endpoint is idempotent.

### 1.5 Admin "Requests" page

Files: `src/pages/admin/AdminRequests.tsx` (new), `src/pages/admin/AdminLayout.tsx`, `src/pages/admin/Dashboard.tsx`, `src/context/DataContext.tsx`.

- List with filters by service, status, city and brand. Row shows contact, service, hire type, start date, age of request.
- Status change inline, notes field, "Convert to booking" which opens the existing admin booking creation prefilled, then writes `booking_id` back.
- Dashboard gets a "New requests" counter.
- Supervisors see requests for their scope; partners do not see this page.

Done when: an admin can move a request from new to won and see the linked booking.

### 1.6 Phase 1 checklist

- [ ] Brand config and `VITE_BRAND` builds
- [ ] Second Vercel project with shared env vars and the ELAM domain
- [ ] `services.ts` with the six services
- [ ] ELAM home, service pages, how it works, business, request pages in `en` and `fr`
- [ ] `service_requests` table, API actions, emails and WhatsApp
- [ ] Admin Requests page and dashboard counter
- [ ] Careers form service selector
- [ ] `npm run build` for both brands, push to `main`
- [ ] Google Analytics or Vercel Analytics events on request submit

---

## Phase 2 — Multi-service bookings (three to four weeks)

Goal: a client books or requests any enabled service through one flow, workers of every service use the same portal, and admin and supervisors filter everything by service. Childcare keeps its exact current behaviour.

### 2.1 Schema

Files: `api/_seed.ts`.

```sql
ALTER TABLE nannies  ADD COLUMN IF NOT EXISTS service_category VARCHAR(30) DEFAULT 'childcare';
ALTER TABLE nannies  ADD COLUMN IF NOT EXISTS skills TEXT DEFAULT '[]';           -- per-service skills, JSON
ALTER TABLE nannies  ADD COLUMN IF NOT EXISTS licence_number VARCHAR(100) DEFAULT '';
ALTER TABLE nannies  ADD COLUMN IF NOT EXISTS application_data TEXT;             -- JSON from the careers form
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS service VARCHAR(30) DEFAULT 'childcare';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS hire_type VARCHAR(20) DEFAULT 'hourly';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS brand VARCHAR(20) DEFAULT 'callananny';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
```

Defaults make every existing row a childcare, hourly, Call a Nanny record, so nothing changes for current data. `NannyStatus` gains `'applicant'`.

### 2.2 Types and data context

Files: `src/types/index.ts`, `src/context/DataContext.tsx`.

- `DbNanny` and `Nanny` gain `serviceCategory`, `skills`, `licenceNumber`. Add `export type Worker = Nanny` so new code reads naturally without a repo-wide rename.
- `DbBooking` and `Booking` gain `service`, `hireType`, `brand`, `address`.
- Update the four booking normalisation points in `DataContext` and the nanny normalisation. Add `service` to `CreateBookingInput` with a default of `'childcare'`.
- Expose `services` (from `services.ts`) and a `serviceFilter` state in the context so admin pages share one filter.

### 2.3 Booking flow

Files: `src/pages/Book.tsx`, `src/data/services.ts`, `src/utils/pricing.ts` (new, extracted).

`Book.tsx` is large and childcare-specific. The approach is to parameterise, not fork:

- Step 0, service selector, shown only on the ELAM brand or when `?service=` is absent. Call a Nanny deep-links with `service=childcare` and never shows it.
- Extract today's price calculation into `src/utils/pricing.ts` with a `calculatePrice(service, plan, hours, options)` signature. Childcare keeps its evening supplement and taxi fee, other services use `pricing` from `services.ts`. Partner rates still override for childcare.
- The children step renders only when `needsChildrenInfo` is true. Other services get an address and access-notes step instead.
- Worker selection lists only workers whose `service_category` matches.
- Hire type: hourly uses the current flow. Monthly and live-in do not create a booking; they create a `service_request` with `hire_type` set and show the "we will call you" screen. Placement itself is Phase 3.
- Confirmation page, emails and WhatsApp messages take the service label from translations instead of "nanny".

Done when: a childcare booking on Call a Nanny produces byte-identical emails and prices to today, and a gardening booking on ELAM completes end to end.

### 2.4 Worker portal and applications

Files: `src/pages/Careers.tsx`, `api/nannies.ts`, `src/pages/nanny/*`, `src/pages/admin/AdminNannies.tsx`.

- Careers form posts to `POST /api/nannies` with `action: 'apply'`. It inserts a nanny row with `status = 'applicant'`, `service_category` from the form and the whole form as `application_data`. The WhatsApp link stays as a secondary button.
- Admin Nannies page gains an "Applicants" tab. Approving an applicant triggers the existing invite flow, which already handles the token email and PIN registration. Rejecting sets `status = 'blocked'` with a reason.
- Nanny portal labels become "worker" via translations keyed by brand and service. Profile shows service category and skills. Routes stay at `/nanny` to avoid breaking saved links and the PWA.
- Supervisor Parents and Assignments pages filter by service.

### 2.5 Admin and supervisor

Files: `src/pages/admin/AdminBookings.tsx`, `AdminCalendar.tsx`, `AdminNannies.tsx`, `AdminRevenue.tsx`, `AdminInvoices.tsx`, `Dashboard.tsx`, `src/pages/supervisor/*`.

- A shared service filter chip row at the top of each list page, bound to the context filter.
- Dashboard stats grouped by service, with a per-brand total.
- Revenue and invoices show the service on each line. Invoice PDF wording uses the service label.
- Admin booking creation gets the service and hire type selectors, same component as the public form.
- Supervisor views respect the service filter and their existing scope.

### 2.6 Partners

Files: `src/data/partners.ts`, `src/pages/partner/PartnerPortal.tsx`, `src/pages/admin/AdminPartnerBookings.tsx`.

- `PartnerConfig` gains `services: ServiceSlug[]` and optional per-service rates. Existing partners default to `['childcare']` with today's rates.
- The partner booking link lets a hotel pick a service when more than one is allowed.

### 2.7 Communications

Files: `api/_emailTemplates.ts`, `api/bookings.ts`, `api/_pushUtils.ts`.

- Every template takes `service` and `brand` and reads labels, logo and sender name from a small server-side brand map, so an ELAM gardening confirmation never says "nounou" or carries the Call a Nanny logo.
- `RESEND_FROM_EMAIL` becomes per brand: keep the current variable for Call a Nanny and add `RESEND_FROM_EMAIL_ELAM`.
- Reminder and weekly summary crons group by brand.

### 2.8 SEO and content

Files: `src/pages/elam/seo/*`, `public/sitemap.xml`, `public/robots.txt`.

- One landing page per enabled service and city pair for the ELAM brand, following the pattern of the existing Marrakech SEO pages.
- Sitemap generated per brand at build.

### 2.9 Phase 2 checklist

- [ ] Schema additions and seed run on production
- [ ] Types, context normalisation and `Worker` alias
- [ ] `pricing.ts` extracted, childcare prices regression-checked against ten real bookings
- [ ] Service selector and conditional steps in `Book.tsx`
- [ ] Monthly and live-in requests routed to `service_requests`
- [ ] Applications stored, Applicants tab, approve-to-invite
- [ ] Service filter on admin and supervisor pages, dashboard by service
- [ ] Partner services config
- [ ] Brand-aware emails, WhatsApp and push copy
- [ ] SEO pages and sitemap per brand
- [ ] `npm run build` for both brands, push to `main`

---

## Sequencing and effort

| Step | Depends on | Effort |
|---|---|---|
| 1.1 Brand config | nothing | 1 day |
| 1.2 Service catalogue | nothing | half a day |
| 1.3 ELAM pages | 1.1, 1.2 | 2 days |
| 1.4 Lead storage | 1.2 | 1 day |
| 1.5 Admin Requests | 1.4 | 1 day |
| 2.1 Schema | Phase 1 live | half a day |
| 2.2 Types and context | 2.1 | 1 day |
| 2.3 Booking flow | 2.2 | 5 days |
| 2.4 Worker portal and applications | 2.2 | 3 days |
| 2.5 Admin and supervisor | 2.2 | 3 days |
| 2.6 Partners | 2.3 | 1 day |
| 2.7 Communications | 2.2 | 2 days |
| 2.8 SEO | 2.3 | 2 days |

Steps 2.3, 2.4, 2.5 and 2.7 can run in parallel once 2.2 is merged.

## Risks and how the plan handles them

- **Vercel function limit.** Already at 12. The plan adds zero files under `api/` and routes new behaviour through `action` params. If a thirteenth is ever needed, merge `api/push.ts` into `api/nanny/profile.ts`.
- **Breaking childcare.** Every schema change has a childcare default. `pricing.ts` is extracted before any new service touches it and regression-checked against real bookings. Call a Nanny never shows the service selector.
- **`Book.tsx` size.** The flow is parameterised by `services.ts`, not duplicated. If the file passes about 2,200 lines, split the step components into `src/pages/book/` without changing behaviour.
- **Renaming churn.** Tables, routes and the `Nanny` type keep their names. Only user-facing labels change, through translations.
- **Security licence.** `security` stays `enabled: false` until the law 27-06 authorisation exists, so the page shows "coming soon" and the form refuses the service.
- **Two deployments from one branch.** A broken build breaks both sites. The build script runs both brand builds before push.

## Out of scope until Phase 3

Monthly placement contracts, shortlist and interview flow, worker payroll for placements, partner monthly invoicing across services, driver service, and a separate worker app.

## Open decisions for the owners

1. Launch services: childcare, housekeeping and gardening are assumed.
2. Hourly rates and minimum hours for housekeeping and gardening, for `services.ts`.
3. ELAM domain and sender email address.
4. Whether ELAM uses the same WhatsApp Business number as Call a Nanny.
