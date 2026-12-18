# Data model

MongoDB Atlas, database `jac`. Mongoose schemas live in `src/server/models/`.

| Collection | Holds | Written by |
|---|---|---|
| [`leads`](#leads) | One document per person who submitted the appointment form, with the state of every email and the full history | Form API, reply webhook, follow-up job, sweep, dashboard |
| [`webhookevents`](#webhookevents) | IDs of webhook deliveries already accepted, so repeats are skipped | Reply webhook |
| [`users`](#users) | Dashboard team: admins and staff | `npm run seed`, Team page invites, sign-in, password reset |
| [`sessions`](#sessions) | Signed-in dashboard sessions | Sign-in, sign-out, password reset |
| [`passwordresets`](#passwordresets) | One-time links: password resets and team invites | Forgot password, invites, setting a password |
| [`settings`](#settings) | Global options edited in the dashboard (follow-up delay, current English and Arabic brochures) and their change history | Settings page, follow-up scheduling, `/brochure.pdf` |
| [`sitecontent`](#sitecontent) | Edited landing page sections | Website content editor, landing page |
| [`media`](#media) | Images uploaded from the dashboard (files in Vercel Blob) | Image picker, content validation |
| [`ratelimits`](#ratelimits) | Recent request times per visitor, for rate limiting | Form API, sign-in, forgot password |
| [`subscribers`](#subscribers) | Footer newsletter signups | Subscribe API |

## Why a document database

Each lead is self-contained: its form answers, three emails, a follow-up schedule, a reply and a growing history. Stored as one document, the dashboard reads a lead in one query with no joins, and every workflow step changes it with one **atomic, conditional update** (`findOneAndUpdate` with a filter on the current status). That conditional update is what makes the race-prone parts safe; see [State changes](#state-changes-and-why-they-are-safe).

## `leads`

```ts
{
  _id: ObjectId,
  fullName: string,
  email: string,              // lower-cased; unique
  phone: string,              // UAE number without +971, e.g. "501234567"; unique
  service: string,            // slug, e.g. "womens-health"
  location: string,           // slug, e.g. "al-wasl-branch"
  message: string,
  preferredDate?: string,     // "YYYY-MM-DD", clinic time (Dubai); today or up to 90 days ahead
  preferredTime?: string,     // "HH:MM", 10:00–19:00 in 30-minute steps; a later submission replaces both
  preferredAt?: Date,         // the same moment as a Date (Dubai is UTC+4 all year), for sorting
  locale: "en" | "ar",        // language of the site the form was sent from; all emails to this person use it
  consent: { given: true, at: Date },
  submissions: number,        // 1, or more when the form was sent again
  replyToken: string,         // 24 hex chars, random; unique. Used in the Reply-To address

  emails: {
    initial:  EmailState,     // brochure email, sent on submit
    thankYou?: EmailState,    // sent once, when the first reply arrives
  },
  followUp: {
    status: "not_scheduled" | "pending" | "sending" | "sent" | "cancelled" | "failed",
    dueAt?: Date,             // brochure sentAt + the follow-up delay from settings (standard 30 min)
    scheduleId?: string,      // QStash message id
    attempts: number,
    lastAttemptAt?: Date,
    sentAt?: Date,
    providerId?: string,      // Resend email id
    lastError?: string,
  },
  reply?: { receivedAt: Date, from: string, subject: string, providerId: string },  // the first reply
  replies: number,
  replyMessages: [{           // every reply, the latest 20
    receivedAt: Date, from: string, subject: string, providerId: string,
    text: string | null,      // what they wrote, quoted earlier emails removed; null if it could not be read
  }],

  activity: [{ type: string, at: Date, detail?: string }],   // the history shown in the dashboard
  createdAt: Date,
  updatedAt: Date,
}

EmailState = {
  status: "pending" | "sending" | "sent" | "failed",
  attempts: number,
  lastAttemptAt?: Date,
  sentAt?: Date,
  providerId?: string,        // Resend email id
  lastError?: string,
}
```

**Indexes**

| Index | Purpose |
|---|---|
| `email` unique | One lead per email address: blocks duplicate submissions, even simultaneous ones |
| `phone` unique | One lead per mobile number |
| `replyToken` unique | Finds the lead an inbound reply belongs to |
| `followUp.status + followUp.dueAt` | Lets the sweep find overdue follow-ups without scanning every lead |
| `createdAt` | Newest-first list in the dashboard |

**Activity types**: `lead_created`, `duplicate_submission`, `initial_email_sent`, `initial_email_failed`, `follow_up_scheduled`, `follow_up_schedule_failed`, `follow_up_sent`, `follow_up_failed`, `follow_up_cancelled`, `reply_received`, `thank_you_sent`, `thank_you_failed`, `email_interrupted`, `manual_retry`.

### Email and follow-up lifecycles

```
Email (initial, thankYou):
  pending ──claim──▶ sending ──▶ sent
                        │
                        └──▶ failed ──retry (sweep or dashboard)──▶ sending

Follow-up:
  not_scheduled ──brochure sent──▶ pending ──due, no reply──▶ sending ──▶ sent
                                      │                          └──▶ failed ──retry──▶ sending
                                      └──reply arrives──▶ cancelled
```

## State changes and why they are safe

Every step "claims" the lead with one conditional update before acting. The filter only matches while the lead is still in the state that step expects, so if two things happen at once, exactly one of them matches and the other does nothing.

| Step | Atomic update matches only when… | Prevents |
|---|---|---|
| Send brochure | `emails.initial.status` is `pending` or `failed` → set `sending` | Two simultaneous submissions both sending it |
| Schedule follow-up | `followUp.status` is `not_scheduled` and no reply → set `pending` | Scheduling twice |
| Send follow-up | `followUp.status` is `pending` (or `failed` with attempts left), it is due, and `reply.receivedAt` is null → set `sending` | Sending early, sending twice, or sending after a reply |
| Record reply | `reply.receivedAt` is null → set it | Two thank-you emails |
| Cancel follow-up | `followUp.status` is `not_scheduled`, `pending` or `failed` → set `cancelled` | Cancelling one that is already being sent |
| Send thank-you | a reply exists and `emails.thankYou.status` is empty, `pending` or `failed` → set `sending` | Sending it twice |

**The reply-versus-deadline race.** The reply handler records the reply first; from that moment the follow-up claim can no longer match, because it requires "no reply recorded". If the follow-up had already been claimed a moment earlier, it finishes and the history shows both events in order. Either way the lead ends in one consistent state.

**Second guard.** Each email is sent with a Resend idempotency key, one per lead and email type (for example `lead-<id>-initial`). If a send succeeded but the server stopped before saving the result, the retry returns the first result instead of sending a second copy.

## `webhookevents`

```ts
{ _id: string /* svix-id header */, type: string, status: "processing" | "done", receivedAt: Date /* TTL 30 days */ }
```

The webhook inserts the event id **before** processing. A repeated delivery hits the unique `_id` and is acknowledged without being processed again. If processing fails, the record is deleted and a 500 makes Resend retry. A record stuck in `processing` for over 2 minutes (a crash mid-request) can be taken over by the next delivery.

## `users`

```ts
{
  _id: ObjectId,
  email: string,              // unique, lower-cased
  username?: string,          // optional, unique (sparse index), lower-cased, never contains "@"
  name: string,
  passwordHash?: string,      // "scrypt$32768$8$1$<salt>$<hash>"; empty until an invited user sets it
  role: "admin" | "staff",
  status: "invited" | "active" | "deactivated",   // missing on older records = active
  invitedBy?: string,         // name of the admin who sent the invite
  failedLogins: number,       // wrong passwords in a row
  lockedUntil?: Date,         // set for 30 seconds after 5 wrong passwords
  lastLoginAt?: Date,
  createdAt: Date, updatedAt: Date,
}
```

There is no sign-up page. The first admin is created by `npm run seed` (also `npm run create-admin`), which generates a random password, shows it once and stores only the scrypt hash. Everyone else is invited from the **Team** page: the record is created as `invited` with no password, and the person sets their own from the emailed link, so no admin ever knows anyone's password.

| Role | Can do |
|---|---|
| `admin` | Everything, including the Team page: invite, change roles, deactivate, reactivate |
| `staff` | View leads and their history, retry failed emails |

Roles are checked on the server by every page and action (`requireUser()` / `requireAdmin()` in `src/server/auth/session.ts`); hiding the Team link from staff is only a convenience. Rules: there is always at least one active admin, admins cannot demote or deactivate themselves, and deactivating someone deletes their sessions and pending links at once. Invited and deactivated accounts cannot sign in.

## `sessions`

```ts
{ _id: ObjectId, tokenHash: string /* unique */, userId: ObjectId, expiresAt: Date /* TTL */, createdAt: Date }
```

The browser holds a random 32-byte token in an `httpOnly`, `Secure`, `SameSite=Lax`, `__Host-` cookie. Only its SHA-256 hash is stored, so a copy of this collection cannot be used to sign in. Sessions last 8 hours; signing out deletes the record immediately, and a password reset or deactivation deletes all of the user's sessions. Each request also re-reads the user, so a role change or deactivation applies on the next click.

## `passwordresets`

```ts
{ _id: ObjectId, tokenHash: string /* unique */, userId: ObjectId, purpose: "reset" | "invite",
  expiresAt: Date /* TTL: 30 minutes for a reset, 48 hours for an invite */, createdAt: Date }
```

Both kinds of link open the same "set your password" page. A link carries a random token; only its hash is stored. Using the link deletes the record in the same step that reads it (`findOneAndDelete`), so it works once. Requesting a new link (or resending an invite) deletes any older one. A link cannot revive a deactivated account.

## `ratelimits`

```ts
{ _id: string /* e.g. "leads:ip:<sha256 of IP>" */, hits: Date[], allowed: boolean, expiresAt: Date /* TTL */ }
```

A sliding window: one atomic update drops request times older than the window and records the new one only if fewer than the limit remain. IP addresses are hashed, never stored. Current limits:

| Key | Limit |
|---|---|
| `leads:ip:…` | 3 form submissions per minute per visitor |
| `login:ip:…` | 10 sign-in attempts per minute per visitor (in addition to the per-account lockout) |
| `forgot:ip:…` | 3 reset requests per minute per visitor |
| `subscribe:ip:…` | 5 newsletter signups per minute per visitor |
| `reset:email:…` | 3 reset emails per address per 15 minutes |

## `settings`

```ts
{
  _id: "global",              // a single document
  followUpDelayMinutes: number, // 1–1440; missing = 30
  brochures?: {               // uploaded brochures, one per language
    en?: { url, pathname, filename, size, uploadedBy, uploadedAt },  // missing = /files/jac-brochure.pdf
    ar?: { url, pathname, filename, size, uploadedBy, uploadedAt },  // missing = /files/jac-brochure-ar.pdf
  },
  updatedBy?: string, updatedAt?: Date,
  history: [{ field, from, to, by, at }],   // the latest 50 changes
}
```

Replaces the old `FOLLOW_UP_DELAY_MINUTES` environment variable. It is read from MongoDB each time a follow-up is scheduled (a lookup by `_id`), not cached in memory, so a change reaches every server instance at once. The delay is applied when the brochure is sent: changing it does not move follow-ups that are already scheduled.

`brochures.en` is read by `/brochure.pdf` and `brochures.ar` by `/brochure.pdf?lang=ar` on every request, and the visitor is redirected to it. Replacing it or restoring the default deletes the previous file from Blob, and each change is recorded in `history`.

## `sitecontent`

```ts
{
  _id: "services" | "specialists" | "insights",
  eyebrow: string, heading: string, intro?: string,
  ar?: { eyebrow?: string, heading?: string, intro?: string },   // Arabic heading
  items: [{
    id: string, slug?: string /* services */, title: string, text?: string, author?: string, image: string, visible: boolean,
    ar?: { title?: string, text?: string, author?: string },     // Arabic text of the card
  }],
  updatedBy?: string, updatedAt?: Date,
}
```

One document per edited section; no document means the original content from the design (`src/lib/siteContent.ts`), and "Restore original" deletes the document. Item order is array order. Services are matched by `slug` and always reconciled with the original list, so a service can never be lost or renamed.

The English fields are the main ones; `ar` holds the Arabic version of each text. Images, order and visibility are shared by both languages. An empty or missing Arabic field is shown in English on the Arabic page (and flagged in the editor). Service names come from `src/messages/*.json` in both languages and are not stored. The landing page reads these through Next.js's cache, tagged `content:<section>`; saving a section refreshes only its tag.

## `media`

```ts
{ _id: ObjectId, url: string /* unique, https://<store>.public.blob.vercel-storage.com/content/... */, pathname: string,
  label: string, contentType: string, size: number, uploadedBy: string, createdAt: Date }
```

The file is in Vercel Blob; this record makes it appear in the picker and is what the content validator checks: a card's image must be from the built-in library or in this collection. `contentType` and `size` come from Blob itself (`head()`), not from the browser. A record is deleted (with its file) only when no `sitecontent` item uses its URL.

## `subscribers`

```ts
{ _id: ObjectId, email: string /* unique */, createdAt: Date, updatedAt: Date }
```

Saved with an upsert, so signing up twice leaves one record.
