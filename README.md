# Jumeirah American Clinic: landing page and lead workflow

Landing page for Jumeirah American Clinic (JAC), built from the Figma desktop design with a responsive mobile version, and an appointment form that drives an automated email journey: brochure email, reply detection, thank-you email, a 30-minute follow-up, and a dashboard for the care team.

| | |
|---|---|
| **Live demo** | https://jumeirah-clinic.vercel.app |
| **Admin dashboard** | https://jumeirah-clinic.vercel.app/admin (reviewer login sent with the submission, not stored in this repository) |
| **Data model** | [docs/DATA_MODEL.md](docs/DATA_MODEL.md) |

## Contents

1. [What it does](#what-it-does)
2. [How the email workflow works](#how-the-email-workflow-works)
3. [Edge cases and how they are handled](#edge-cases-and-how-they-are-handled)
4. [Security](#security)
5. [Dashboard](#dashboard)
6. [English and Arabic](#english-and-arabic)
7. [Technology choices](#technology-choices)
8. [Run it locally](#run-it-locally)
9. [Environment variables](#environment-variables)
10. [Deploy](#deploy)
11. [How to test](#how-to-test)
12. [Mocked and placeholder parts](#mocked-and-placeholder-parts)
13. [Interactions](#interactions), [Mobile layout decisions](#mobile-layout-decisions), [Content and design refinements](#content-and-design-refinements), [Accessibility](#accessibility)

## What it does

| Part | Where |
|---|---|
| Landing page, all nine Figma sections, desktop, tablet and phone | `src/app/[lang]/page.tsx`, `src/components/sections/` |
| English and Arabic (right to left): `/en` and `/ar`, emails and brochure in the visitor's language | `src/messages/`, `src/i18n/`, `src/proxy.ts` |
| Appointment form with browser and server validation (one shared schema), including a preferred date and time (today or later, 10:00 AM to 7:00 PM Dubai time). The date has its own calendar in the page's language (Arabic month and day names, Saturday-first week and right-to-left layout on `/ar`); the browser's built-in date field follows the browser's language instead | `src/components/sections/appointment/`, `src/lib/validation.ts`, `src/lib/booking.ts` |
| Lead API: save lead, block duplicates, send brochure email, rate limit | `src/app/api/leads/route.ts`, `src/server/services/leads.ts` |
| Reply detection through Resend's inbound webhook, the reply's text stored, thank-you email | `src/app/api/webhooks/resend/route.ts`, `src/server/services/replies.ts` |
| 30-minute follow-up scheduled in QStash, cancelled by a reply | `src/app/api/jobs/follow-up/route.ts`, `src/server/services/followUp.ts` |
| Recovery sweep every 5 minutes | `src/app/api/jobs/sweep/route.ts`, `src/server/services/sweep.ts` |
| Admin dashboard: leads, statuses, filters, search, history, retry | `src/app/admin/`, `src/server/services/admin.ts` |
| Team management: invite by email, Admin and Staff roles, usernames, deactivate | `src/app/admin/(dashboard)/team/`, `src/server/services/team.ts` |
| Website content: edit the Services, Specialists and Health insights sections | `src/app/admin/(dashboard)/content/`, `src/lib/siteContent.ts`, `src/server/content.ts` |
| Settings: follow-up delay, with change history | `src/app/admin/(dashboard)/settings/`, `src/server/settings.ts` |
| Sign-in (email or username), sessions, lockout, forgot password, invite links | `src/server/auth/` |

## How the email workflow works

```mermaid
sequenceDiagram
    actor V as Visitor
    participant A as Next.js on Vercel
    participant DB as MongoDB Atlas
    participant R as Resend
    participant Q as QStash

    V->>A: Submit form (POST /api/leads)
    A->>DB: Insert lead (unique email and phone)
    A->>R: Send brochure email (Reply-To: reply-<token>@…resend.app)
    A->>DB: Brochure sent, follow-up pending, due in 30 min
    A->>Q: Call /api/jobs/follow-up at the due time

    alt Visitor replies before the deadline
        V->>R: Reply to the brochure email
        R->>A: Signed webhook email.received
        A->>DB: Record reply, cancel follow-up
        A->>Q: Delete the scheduled message
        A->>R: Send thank-you email
    else No reply
        Q->>A: Signed call at the due time
        A->>DB: Claim follow-up (only if still pending and no reply)
        A->>R: Send follow-up email
    end

    Q->>A: Every 5 minutes: /api/jobs/sweep (recovers anything missed)
```

1. **Form.** `POST /api/leads` checks the rate limit, validates with the same Zod schema as the browser, and saves the lead. Consent is required by the schema.
2. **Brochure email.** Sent straight away with a link to the brochure PDF and a "Book a Consultation" button. Its Reply-To address carries a random token that identifies the lead (`reply-<token>@neakeop.resend.app`).
3. **Follow-up scheduled.** Once the brochure is sent, the lead is marked "follow-up pending, due in 30 minutes" (the delay is set in the dashboard under **Settings**; a change applies to new leads) in MongoDB and a delayed message is published to QStash, which calls `/api/jobs/follow-up` at that time.
4. **Reply.** Resend receives the reply and calls `/api/webhooks/resend`. The app checks the signature, skips repeated events, matches the lead by the token in the address they replied to (never by the sender's address, which can be forged), records the reply, cancels the follow-up and sends one thank-you email. It also fetches what the person wrote (the webhook only carries the sender and subject), removes the earlier emails their email app quoted below it, and stores it on the lead, so the care team reads "At what time can we connect?" in the dashboard. Every reply is kept, not only the first. Reading the text needs a Resend key with full access (`RESEND_INBOUND_API_KEY`); without one the reply is still recorded and the dashboard says why its text is missing.
5. **No reply.** At the due time QStash calls the follow-up endpoint. It sends the follow-up only if it is still pending and no reply has arrived.
6. **Safety net.** A QStash schedule calls `/api/jobs/sweep` every 5 minutes. It sends overdue follow-ups, retries failed emails and recovers emails interrupted mid-send, working only from what is stored in MongoDB.

## Edge cases and how they are handled

| Requirement | How |
|---|---|
| **Duplicate submissions** | Unique indexes on email and phone: a person can only ever have one lead, even if two requests arrive at the same instant. A repeat is counted on the existing lead, logged in its history and does not send the brochure again. The visitor sees "Request already received". The submit button is also disabled while sending. |
| **Duplicate initial emails** | The brochure email is "claimed" with one atomic update that only matches while it is still pending, so only one request can send it. A Resend idempotency key per lead and email type is a second guard. |
| **Email failures and retry** | Every send records its status, attempt count and error. Failed emails are retried by the sweep (up to 3 attempts, 5 minutes apart). Staff can also retry from the dashboard with one click. An email interrupted mid-send is marked failed after 10 minutes and retried; the idempotency key stops a second copy if the first had gone out. |
| **Reply before the deadline cancels the follow-up** | The reply is recorded first; the follow-up can only be claimed while no reply is recorded. Whichever happens first wins, and the other does nothing. The QStash message is also deleted. Tested with both arriving at the same moment. |
| **Follow-up survives a restart** | Nothing waits in memory. The schedule is stored twice: in QStash (which retries until it gets an answer) and in MongoDB as `followUp.dueAt`, which the sweep checks every 5 minutes. A redeploy, a restart or a lost QStash message cannot lose a follow-up. |
| **Duplicate webhook events** | The event id (`svix-id`) is stored with a unique index before processing. A repeat is acknowledged and skipped. Processing failures remove the record so Resend's retry is processed. Recording a reply is also conditional, so even a repeat could not send a second thank-you. |
| **Record of events and timestamps** | Every step appends to the lead's `activity` history, shown as a timeline in the dashboard. |

Each atomic update is listed in [docs/DATA_MODEL.md](docs/DATA_MODEL.md#state-changes-and-why-they-are-safe).

## Security

- **Signed callbacks.** The reply webhook verifies Resend's signature (`RESEND_WEBHOOK_SECRET`); the follow-up and sweep endpoints verify QStash's signature, including that it was issued for that exact URL. Unsigned requests get 401.
- **Rate limiting.** A reusable sliding-window limiter stored in MongoDB (`src/server/rateLimit.ts`), shared by every server instance. The lead form allows 3 submissions per minute per visitor and returns 429 with a `Retry-After` header after that. The newsletter signup (5 per minute), sign-in and forgot-password are limited too. IP addresses are stored only as hashes.
- **Dashboard sign-in.** Users are stored in MongoDB with scrypt password hashes, and sign in with their email or an optional username. There is no sign-up page: `npm run seed` creates the first admin and shows a random password once; admins invite everyone else from the **Team** page, and each person sets their own password from a one-time emailed link (48 hours). Sessions are random tokens, stored only as hashes, in an `httpOnly`, `Secure`, `SameSite=Lax`, `__Host-` cookie, and expire after 8 hours. They are database sessions rather than JWTs, so signing out, a password reset or deactivating someone takes effect immediately.
- **Roles.** **Admin** (everything, including the Team page) and **Staff** (leads, history and retries). The role is checked on the server by every page and server action; hiding the Team link from staff is only a convenience. There is always at least one admin, and admins cannot demote or deactivate themselves.
- **Brute force.** 5 wrong passwords lock the account for 30 seconds. Unknown emails and wrong passwords get the same message and take the same time, so the form does not reveal which emails exist.
- **Forgot password.** One-time links valid for 30 minutes, stored as hashes, limited to 3 emails per address per 15 minutes. The response is the same whether or not the email has an account. Resetting signs the account out everywhere. The reset page sends no `Referer`.
- **Every dashboard page and action checks the session and role itself** (`requireUser()` / `requireAdmin()` in `src/server/auth/session.ts`), not only a check at the edge. Dashboard pages are excluded from search engines.
- **Spam.** A hidden honeypot field silently discards bot submissions. Names cannot contain a web address ("visit example.com"), because the first name goes into the brochure email, which is sent to whatever address was typed.
- **Reply matching.** A reply is matched only by the random token in the address it was sent to. The sender's address is never trusted, because a From address can be forged: otherwise anyone who knew a lead's email could cancel their follow-up and trigger a thank-you email to them.
- **Security headers** (`next.config.ts`): other sites cannot frame any page (CSP `frame-ancestors 'self'` and `X-Frame-Options`), which stops clickjacking of the dashboard; plus `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a CSP that blocks plugins and limits `<base>` and form targets. HSTS comes from Vercel. A full script CSP would need per-request nonces, which would stop the landing page being a prebuilt static page.
- **Secret comparisons** run in constant time (the sweep's `CRON_SECRET`, password hashes).
- **Dependencies:** `npm audit` reports no known vulnerabilities. An `overrides` entry in `package.json` makes a Vercel helper inside `@vercel/blob` use the patched `zod`.
- **Secrets** live only in `.env` and Vercel's environment settings. `.env` is git-ignored.

## Dashboard

`/admin`, built in the landing page's colours and type, with a sidebar that becomes a drawer on phones.

| Module | Who | What |
|---|---|---|
| **Leads** | Admin, Staff | Summary cards that double as filters, search, status of every email, activity timeline, one-click retry. Refreshes itself every 30 seconds |
| **Website content** | Admin | Edit the headings and cards of the Services, Specialists and Health insights sections in English and Arabic, upload images, replace the English and Arabic brochures |
| **Team** | Admin | Invite by email, Admin or Staff role, optional username, deactivate and reactivate |
| **Settings** | Admin | Follow-up delay (1 minute to 24 hours, standard 30), with who changed what and when |

**Website content.** The three sections share one pattern, a heading and a list of cards, so one definition file (`src/lib/siteContent.ts`) describes each section's fields, limits and original content, and one editor and one validator serve all of them. Adding another section of this kind is one entry in that file.

- The landing page is still served as a static, prebuilt page: content is read through Next.js's cache (`"use cache"`), and saving refreshes only that section's cache (`updateTag`), so a change is live on the next page load while visitors never wait for the database. If the database is unreachable the original content is shown.
- Services can be reordered, hidden and redescribed, but not renamed, added or deleted: each one is wired into the appointment form, its validation, the emails and every saved lead.
- Every field has a character limit sized to the Figma layout, checked in the editor and again on the server. "Restore original" brings back the design's content.
- **Images:** pick one from the site's own library (`public/images`) or **upload** one (JPG, PNG, WebP or AVIF, up to 4 MB). Uploads are stored in **Vercel Blob**, because Vercel's file system is read-only. Both kinds are resized and compressed per screen by `next/image`. (Images are never part of the JavaScript bundle; storage is needed for uploads, not for page weight.)
- **How an upload works:** the browser asks `/api/admin/upload` for a short-lived token (admins only, 20 per 10 minutes, images up to 4 MB in the `content/` folder), sends the file **straight to Blob** (it never passes through a function, which has a ~4.5 MB request limit), then the server checks the stored file's real type and size before adding it to the library. An uploaded image can only be deleted when no section uses it. All storage code is in `src/server/media.ts` and the upload route, so another provider (R2, S3) would only change those two files.
- **Arabic:** an **English / العربية** switch above the fields. The Arabic tab edits the same cards right to left, with the English text shown as a hint in each empty field. An empty Arabic field shows the English text on the Arabic page, and is flagged ("Arabic missing" on the card, a count on the tab and on the overview), so a half-finished translation never leaves a blank on the site. Images, order and hidden cards are shared by both languages; one save publishes both; "Restore original" restores both.
- **Brochure:** **Website content → Brochure** has one brochure per language (English / العربية switch). It shows the current PDF with a preview, takes a new one (PDF, up to 10 MB, same upload flow in a separate `brochure/` folder) and can restore the default. Before switching, the server checks the stored file really is a PDF (type, size and its `%PDF-` header) and deletes it if not; the replaced file is deleted too. Every link (the brochure email, header, footer, search) points to `/brochure.pdf` (English) or `/brochure.pdf?lang=ar` (Arabic), a route that redirects to the current file, so a new brochure also reaches people who received the email earlier.

**Settings replace an environment variable.** The follow-up delay used to be `FOLLOW_UP_DELAY_MINUTES`, which needed a redeploy to change. It now lives in MongoDB and is read when each brochure is sent, so a change applies to new leads at once, and leads already waiting keep the time they were given.

## English and Arabic

The landing page, form, emails and brochure exist in English and Arabic. The dashboard stays in English (the care team's working language) and shows each lead's language.

- **Addresses:** `/en` and `/ar`, both prebuilt static pages. `/` (and any address without a language) redirects to the language chosen before (a cookie set by the header's language switch), otherwise to the browser's language, otherwise English (`src/proxy.ts`). Each page lists the other as its `hreflang` alternate for search engines.
- **Text lives in the code base,** in `src/messages/en.json` and `src/messages/ar.json`: one file per language with the same keys, and no translation service or library. TypeScript checks that `ar.json` has every key of `en.json`, so a missing translation fails the build. To change a text, edit both files; to add one, add the key to both. The sections editable in the dashboard keep their Arabic in MongoDB next to the English (see [Dashboard](#dashboard)).
- **The Arabic text was drafted for this assessment (Modern Standard Arabic) and should be reviewed by a native speaker** before it goes to real patients, especially the medical service names.
- **Right to left:** `<html lang="ar" dir="rtl">` mirrors the layout. Components use logical spacing and positions (`ms-`/`me-`, `start-`/`end-`) instead of left and right, so the same markup serves both directions; arrows, carousels (including keyboard arrows), the menu panel and the scrolling chips run the other way. Phone numbers, email fields and figures such as "14+" stay left to right.
- **Arabic type:** IBM Plex Sans Arabic (a close match to the design's clean sans-serif), loaded only on Arabic pages, with no letter-spacing or capitals (both break Arabic script) and taller lines for Arabic letter shapes. Figma has no Arabic design, so this follows common Arabic web practice.
- **Form and emails:** validation messages and server answers are in the page's language. The form sends its language with the lead, which is saved on it (`locale`), and every email to that person (brochure, follow-up, thank-you) is written in it and laid out right to left in Arabic, with links to the Arabic brochure and pages. Saved values (service, location) are language-neutral keys, so a lead looks the same in the dashboard whatever language it came in. Arabic-Indic digits typed in the phone field are accepted.
- **Numbers:** the Arabic page, Arabic emails and Arabic brochure show Arabic-Indic digits (٢٠ ديسمبر ٢٠٢٦، ٢:٣٠ م) through `Intl` with `nu-arab` and `localDigits()` in `src/i18n/digits.ts`. Phone numbers, the licence number and email addresses stay 0-9 because people dial and copy them. Saved values stay `2026-12-20` and `14:30`. Stats drop their leading zero in Arabic (the Arabic zero is a dot, so "٠٢" reads like "•٢").
- **Brochure:** `npm run make:brochure` builds both PDFs from the same layout and the same text files (`public/files/jac-brochure.pdf` and `jac-brochure-ar.pdf`).

## Technology choices

| Need | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), TypeScript | Pages, API routes and server actions in one project and one Vercel deployment; server rendering, image and font optimisation |
| Styling | Tailwind CSS v4 with design tokens in `src/app/globals.css` | Colours, fonts and the type scale are defined once and every section uses them |
| Motion | Motion (`motion/react`) | Animates only `transform` and `opacity`; `MotionConfig reducedMotion="user"` respects the reduced-motion setting |
| Carousels | Embla Carousel | Touch swipe, trackpad scrolling and "can scroll" flags for the disabled end states |
| Menu, region dropdown, video modal | Radix UI primitives | Correct keyboard support, focus trapping, Escape and outside-click closing |
| Forms | React Hook Form + Zod | One schema validates in the browser and again on the server |
| Database | MongoDB Atlas (free M0) with Mongoose | A lead and its email states and history fit one document, read without joins. Atomic conditional updates and unique indexes handle the race-prone edge cases. Atlas is managed, because Vercel cannot run a database |
| Email | Resend | One provider for sending **and** receiving: inbound replies arrive as signed webhooks with unique event ids, which reply detection and duplicate-event handling rely on. Verified domain `fahad-dev.site`, so it can email any address. Free tier: 3,000 emails a month |
| Scheduler | Upstash QStash | Vercel functions cannot run timers. QStash stores delayed messages outside the app and calls back with signed requests, so the follow-up survives restarts. Also runs the 5-minute sweep schedule |
| Hosting | Vercel | Built for Next.js; deploys on every push to `main` |

**Changing the email provider.** Sending goes through one function, `sendEmail` in `src/server/email/send.ts`; no other file imports the Resend SDK to send. Templates (`templates.ts`) are plain HTML and provider-neutral. Inbound replies arrive at a provider-specific webhook (`src/app/api/webhooks/resend/route.ts`) that verifies the signature and converts the payload into a neutral `InboundEmail` before calling `handleReply`. A new provider needs a new `send.ts` and its own webhook route; the workflow code does not change.

## Run it locally

Requirements: Node.js 20 or later, and accounts on MongoDB Atlas, Resend and Upstash (all free tiers).

```bash
npm install
cp .env.example .env          # then fill in the values (see below)
npm run dev                   # http://localhost:3000
npm run seed -- --email you@example.com --name "Your Name" --username yourname   # first admin (username optional); invite others from the Team page
```

Other scripts: `npm run build`, `npm run lint`, `npm run setup:sweep` (creates the 5-minute sweep schedule in QStash; run once after deploying).

Locally, everything the app sends out works: saving leads, the brochure email, duplicate checks and the dashboard. Resend and QStash cannot call `localhost`, so replies and the follow-up callback are tested on the deployed site (or through a tunnel such as ngrok). Links in emails always point to `APP_URL`.

## Environment variables

| Variable | Required | What it is |
|---|---|---|
| `MONGODB_URI` | Yes | Atlas connection string, with the database name `jac` before the `?` |
| `RESEND_API_KEY` | Yes | Resend API key (sending access is enough) |
| `EMAIL_FROM` | Yes | Sender on a verified domain, e.g. `Jumeirah American Clinic <care@fahad-dev.site>` |
| `INBOUND_DOMAIN` | Yes, for replies | Resend receiving domain, e.g. `neakeop.resend.app`. Used in each lead's Reply-To address |
| `RESEND_WEBHOOK_SECRET` | Yes, for replies | Signing secret of the Resend webhook (`whsec_…`) |
| `RESEND_INBOUND_API_KEY` | For reply text | A second Resend key with **Full access**, used only to read the text of replies. Without it the sending key is tried, which Resend refuses, so replies are recorded without their text |
| `QSTASH_URL` | Yes | QStash region URL, e.g. `https://qstash-eu-central-1.upstash.io` |
| `QSTASH_TOKEN` | Yes | Lets the app schedule messages |
| `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Yes | Verify that callbacks really come from QStash |
| `APP_URL` | Yes | Public site URL: used for links in emails and as the address QStash calls |
| `BLOB_READ_WRITE_TOKEN` | For uploads | Vercel Blob store token, added automatically when a Blob store is connected to the Vercel project. Without it, the editor offers the image library only and the default brochure is used |
| `CRON_SECRET` | No | Allows running the sweep by hand: `GET /api/jobs/sweep` with `Authorization: Bearer <secret>` |

All variables are checked on first use; a missing one fails with its name (never its value).

## Deploy

1. Push the repository to GitHub and import it in Vercel.
2. Add every variable above in **Vercel → Settings → Environment Variables** (Production).
3. **MongoDB Atlas → Network Access:** allow `0.0.0.0/0` (Vercel has no fixed IP addresses on the free plan; access is still protected by the database credentials).
4. **Resend:** verify your sending domain; note the receiving domain under **Emails → Receiving**; add a webhook for `email.received` pointing to `https://<your-site>/api/webhooks/resend` and copy its signing secret.
5. **Vercel → Storage → Create → Blob** (public access), connected to the project, for image and brochure uploads. This adds `BLOB_READ_WRITE_TOKEN`.
6. Deploy, then run `npm run setup:sweep` once to create the sweep schedule.
7. Create the first admin with `npm run seed` (it writes to the same database the live site uses). Use a real email address, so that "Forgot password?" can reach it. Invite everyone else from **Team** in the dashboard.

## How to test

On the live site (with the follow-up delay at its standard 30 minutes in **Settings**, the follow-up arrives 30 minutes after the brochure):

1. **Reply path.** Submit the form with your email. The brochure email arrives within seconds. Reply to it. Within about a minute a "Thank you for your reply" email arrives, and no follow-up is sent. In the dashboard the lead shows **Reply received**, the follow-up **Cancelled**, and the full history.
2. **No-reply path.** Submit with a second email and phone number and do not reply. The lead shows **Follow-up pending** with a countdown, then **Follow-up sent** when the follow-up email arrives.
3. **Duplicate.** Submit again with the same email or phone: the form says "Request already received", no second brochure is sent, and the lead's history shows the repeat.
4. **Rate limit.** Submit 4 times within a minute: the fourth is refused with a "please wait" message.
5. **Dashboard.** Filter by status, search by name, email or phone, open a lead to see its timeline. A failed email shows a **Retry now** button.
6. **Sign-in security.** 5 wrong passwords lock the account for 30 seconds. "Forgot password?" emails a one-time reset link.
7. **Website content.** In **Website content → Services**, change the heading or hide a service, save, and reload the home page: the change is there. Use **Change image → Upload an image** to put your own photo on a card. **Restore original** puts the design back. Under **Brochure**, upload a PDF and open the brochure link in the footer: it opens the new file. Switch the editor to **العربية** to edit the Arabic page.
8. **Settings.** Set the follow-up delay to 2 minutes to try the no-reply path quickly; the change history records it. Set it back to 30 afterwards.
9. **Team and roles** (admin login). Open **Team**, invite your own email address as **Staff**, and set the password from the email. Signed in as staff, only Leads is in the menu, and opening `/admin/team`, `/admin/content` or `/admin/settings` returns you to the leads list. Deactivating that account signs it out at once.
10. **Arabic.** Open `/ar` (or use the **العربية** switch in the header): the page is in Arabic, right to left. Submit the form there: the errors and confirmation are in Arabic, the brochure email arrives in Arabic with the Arabic brochure, and the dashboard marks the lead **AR**.
11. **Preferred time and reply text.** The form only offers today or a later date (up to 3 months) and times from 10:00 AM to 7:00 PM; today, times that have passed are greyed out. The chosen time is in the brochure email and on the lead. Reply "At what time can we connect?" to the brochure email: the lead page shows the message under **Replies**.

## Mocked and placeholder parts

- **Brochure:** the default brochures (`public/files/jac-brochure.pdf` and the Arabic `jac-brochure-ar.pdf`) are a 4-page sample in the site's design, built from the page content with `npm run make:brochure` (HTML printed to PDF by Chrome). It is marked as a sample, not an official clinic publication. The email links to it (not attached), and an admin can replace it from the dashboard.
- **"Book a Consultation" and pages outside the brief** (articles, leadership, insurance, privacy policy) link to `/coming-soon`.
- **Video:** a CC0 sample clip hosted by MDN stands in for a clinic video.
- **Social links:** point to each platform's home page.
- **Not mocked:** emails are really sent from a verified domain, replies are really received through Resend's inbound webhook, and the follow-up is really scheduled in QStash. There is no "simulate reply" button.

## Interactions

- **Header:** sticks to the top and becomes more compact on scroll. The menu button opens a navigation panel. The region selector opens a dropdown. Search looks through services, specialists, articles and locations, with full keyboard support.
- **Buttons:** every "Book an Appointment" button scrolls smoothly to the form. "View Details" on a service card also preselects that service in the form.
- **Carousels:** services and specialists swipe on touch screens, and their previous and next buttons are disabled at each end. On wide screens all three specialists fit, so their controls are hidden.
- **Video:** the modal closes with the close button, the Escape key or a click outside, and focus returns to the play button. The clip is a placeholder (see below).
- **How we care:** the three steps are clickable. The option chips scroll in two directions, pause on hover or focus, and can be selected. The date selector shows the next three weeks, with past days disabled.
- **Form:** inline error messages, a loading state, and clear success and failure messages. A hidden "honeypot" field catches spam bots.
- **Footer:** newsletter signup with validation and confirmation, a click-to-call phone number, and a "Download Brochure" link to the brochure PDF.
- **Motion:** hero entrance, scroll reveals with a stagger, count-up statistics, image zoom and arrow movement on hover, and a vertical photo slideshow beside the form. All motion stops when the visitor's system requests reduced motion.

## Mobile layout decisions

| Section | Phones (360–430 px) and tablets |
|---|---|
| Header | Logo and menu button; "Contact us" appears from 640 px. Region and search move into the menu panel |
| Hero | Full-height image with the text stacked at the bottom, a deeper gradient for contrast, and a full-width main button |
| Welcome | Heading and video first, then the four statistics in a 2 × 2 grid |
| Services, Specialists | Swipeable cards showing one card plus the edge of the next |
| How we care | Single column on phones, two columns on tablets |
| Insights | Featured article, then the two others stacked, each with its image above the title |
| Form | Single column, full-width fields. The photo slideshow is hidden below 1024 px to keep the form short and save data |
| Footer | Quick Links and Services side by side, Branches full width below |

Tap targets are at least 44 × 44 px. Form fields use 16 px text so iOS does not zoom in.

## Content and design refinements

Changes I made to the Figma content and styling, as the brief asks:

1. **Specialists heading.** Figma repeats "HOW WE CARE / Care that's centered around you". Replaced with **"OUR SPECIALISTS / Experienced doctors, dedicated to you"**.
2. **Articles heading.** Same placeholder. Replaced with **"HEALTH INSIGHTS / Expert advice for healthier living"**. Its intro paragraph, which repeated the Welcome text, was rewritten to describe the articles.
3. **Copyright line.** "Copyright 2025. Jumeriah American Clinic" is now "© 2026 Jumeirah American Clinic. All rights reserved." The spelling is corrected and the year updates automatically.
4. **Consistent labels.** "Fibroid" became "Fibroid Clinic", matching the footer. "Obstetrics and Gynecology" became "Obstetrics & Gynecology", matching the other specialist cards.
5. **Colour contrast (WCAG AA).** White text on the Figma sand `#BBA08B` measures 2.47:1. Buttons and sand-coloured text use a deeper sand, `#8F6F56` (4.6:1). The Figma blue `#527EA2` becomes `#4A7396` (5.0:1 with white). The original sand is still used for decorative surfaces. Both values are single tokens in `globals.css`.
6. **Headings font.** Figma uses Helvetica Neue, which cannot be bundled with the site under its licence. Headings use the system's Helvetica Neue where installed (macOS, iOS), then fall back to Helvetica or Arial. Manrope (body text) and Inter (buttons) are loaded with `next/font`.
7. **Type scale.** Eyebrow labels, headings, body text, buttons and form labels each have one step that scales smoothly from phone to desktop (classes `t-display`, `t-h2`, `t-h3`, `t-h4`, `t-eyebrow`, `t-body`, `t-small`, `t-label`, `btn`).
8. **Form fields.** Email address and a consent checkbox were added, as the brief requires.

## Accessibility

Semantic landmarks, a skip link, one `h1`, labels on every field, and errors announced and linked with `aria-describedby`. Visible focus rings throughout, alt text on meaningful images, and full keyboard support for the menu, dropdown, search, carousels and modal. Motion stops when the system requests reduced motion.
