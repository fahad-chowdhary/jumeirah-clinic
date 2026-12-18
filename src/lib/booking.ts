import type { Locale } from "@/i18n/config";

/**
 * Preferred appointment date and time on the form: one set of rules, used by the form (to show
 * only bookable dates and times) and by the server (which checks them again).
 *
 * - Clinic hours: 10:00 to 19:00, in 30-minute steps.
 * - Times are clinic time (Dubai, UTC+4 all year: the UAE has no daylight saving), whatever the
 *   visitor's own time zone, so "2:30 PM" always means 2:30 PM at the clinic.
 * - Today or a later date, up to BOOKING_DAYS_AHEAD days ahead. A time earlier than now cannot be
 *   picked today; once today's last time has passed, the first date offered is tomorrow.
 *
 * Dates are kept as "YYYY-MM-DD" and times as "HH:MM" strings: they are clinic-local values, and
 * a string cannot be shifted by a time zone on its way between browser, server and database.
 */
export const CLINIC_TIME_ZONE = "Asia/Dubai";
const CLINIC_UTC_OFFSET = "+04:00";
export const OPENING_HOUR = 10;
export const CLOSING_HOUR = 19;
export const SLOT_MINUTES = 30;
export const BOOKING_DAYS_AHEAD = 90;

const pad = (n: number) => String(n).padStart(2, "0");

/** "10:00", "10:30", … "19:00" */
export const TIME_SLOTS = (() => {
  const slots: string[] = [];
  for (let m = OPENING_HOUR * 60; m <= CLOSING_HOUR * 60; m += SLOT_MINUTES) slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return slots as [string, ...string[]];
})();

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Today's date and the minutes since midnight, at the clinic. */
export function clinicNow(now = new Date()): { date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: CLINIC_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whether a slot is still ahead of us (all slots of a later day are). */
export function isFutureSlot(date: string, time: string, now = new Date()): boolean {
  const today = clinicNow(now);
  return date > today.date || (date === today.date && minutesOf(time) > today.minutes);
}

/** First and last bookable dates. */
export function bookingWindow(now = new Date()): { min: string; max: string } {
  const today = clinicNow(now).date;
  const lastSlot = TIME_SLOTS[TIME_SLOTS.length - 1];
  const min = isFutureSlot(today, lastSlot, now) ? today : addDays(today, 1);
  return { min, max: addDays(today, BOOKING_DAYS_AHEAD) };
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const isRealDate = (date: string) => DATE_PATTERN.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

export function isBookableDate(date: string, now = new Date()): boolean {
  const { min, max } = bookingWindow(now);
  return isRealDate(date) && date >= min && date <= max;
}

/** The exact moment of a slot, for sorting and reminders. */
export const slotInstant = (date: string, time: string) => new Date(`${date}T${time}:00${CLINIC_UTC_OFFSET}`);

const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-AE-u-nu-arab" : "en-GB");

/** "2:30 PM" / "2:30 م" */
export function formatSlotTime(time: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE-u-nu-arab" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(`2000-01-01T${time}:00Z`));
}

/** "Sat, 20 Dec 2026" / "السبت، 20 ديسمبر 2026" */
export function formatSlotDate(date: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "Sun, 20 Dec 2026, 2:30 PM" / "الأحد، 20 ديسمبر 2026، 2:30 م", or undefined if not given. */
export function formatSlot(date: string | null | undefined, time: string | null | undefined, locale: Locale = "en"): string | undefined {
  if (!date || !time) return undefined;
  return `${formatSlotDate(date, locale)}${locale === "ar" ? "، " : ", "}${formatSlotTime(time, locale)}`;
}

// ---- Calendar (the form's date picker) ----

/**
 * First day of the week: Monday on the English page, Saturday on the Arabic page (the usual
 * start in Arabic calendars in the UAE). 0 = Sunday … 6 = Saturday.
 */
export const weekStartOf = (locale: Locale) => (locale === "ar" ? 6 : 1);

/** "2026-12" for "2026-12-20". */
export const monthOf = (date: string) => date.slice(0, 7);

export function addMonths(month: string, count: number): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + count);
  return d.toISOString().slice(0, 7);
}

/** The days of a month as rows of 7 ("YYYY-MM-DD", or null for the blanks before the 1st and after the last). */
export function monthGrid(month: string, weekStart: number): (string | null)[][] {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() - weekStart + 7) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day++) cells.push(`${month}-${pad(day)}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

/** Weekday headings in calendar order: "Mon"… / "س"… (with the full name for screen readers). */
export function weekdayNames(locale: Locale): { short: string; long: string }[] {
  const start = weekStartOf(locale);
  const short = new Intl.DateTimeFormat(intlLocale(locale), { weekday: locale === "ar" ? "narrow" : "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", timeZone: "UTC" });
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.UTC(2023, 0, 1 + ((start + i) % 7)));
    return { short: short.format(d), long: long.format(d) };
  });
}

/** "December 2026" / "ديسمبر 2026" */
export function formatMonth(month: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

/** "Sunday, 20 December 2026" / "الأحد، 20 ديسمبر 2026", read out for each day. */
export function formatLongDate(date: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
