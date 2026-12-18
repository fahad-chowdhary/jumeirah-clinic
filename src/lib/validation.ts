import { z } from "zod";
import { LOCATION_VALUES, SERVICE_SLUGS } from "@/data/content";
import { isBookableDate, isFutureSlot, TIME_SLOTS } from "@/lib/booking";

/**
 * One schema for the appointment form, used by React Hook Form in the browser and by the API
 * route on the server, so both sides apply exactly the same rules. The error messages come from
 * the visitor's language (form.errors in src/messages/<locale>.json).
 */

export type LeadErrorMessages = {
  fullNameRequired: string;
  fullNameTooLong: string;
  fullNameLetters: string;
  phoneRequired: string;
  phoneInvalid: string;
  emailRequired: string;
  emailInvalid: string;
  serviceRequired: string;
  locationRequired: string;
  dateRequired: string;
  dateInvalid: string;
  timeRequired: string;
  timePassed: string;
  messageTooLong: string;
  consentRequired: string;
};

/** UAE numbers after +971: mobile 5XXXXXXXX (9 digits) or landline 2/3/4/6/7/9 + 7 digits. */
const UAE_LOCAL_NUMBER = /^(5\d{8}|[234679]\d{7})$/;

/** Arabic-Indic and Eastern Arabic-Indic digits (٠-٩, ۰-۹), as typed on Arabic keyboards, to 0-9. */
const toWesternDigits = (input: string) =>
  input.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) & 0xf));

export function normalisePhone(input: string) {
  // Keep digits only, then drop a leading country code or trunk zero if typed.
  let digits = toWesternDigits(input).replace(/\D/g, "");
  if (digits.startsWith("00971")) digits = digits.slice(5);
  else if (digits.startsWith("971")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function createLeadSchema(m: LeadErrorMessages) {
  return z
    .object({
      fullName: z
        .string()
        .trim()
        .min(2, m.fullNameRequired)
        .max(80, m.fullNameTooLong)
        // Letters of any script (Arabic names included), marks, apostrophes, spaces, dots and hyphens.
        .regex(/^[\p{L}\p{M}' .-]+$/u, m.fullNameLetters)
        // No web addresses: the first name is used in the brochure email, which goes to whatever
        // address was typed, so "visit evil.com" must not get into it. A dot must be followed by
        // a space or the end ("Dr. Sara", "Mohd." are fine; "evil.com" is not).
        .refine((name) => !/\.[\p{L}\p{M}]/u.test(name), m.fullNameLetters),
      phone: z
        .string()
        .trim()
        .min(1, m.phoneRequired)
        .transform(normalisePhone)
        .refine((v) => UAE_LOCAL_NUMBER.test(v), m.phoneInvalid),
      email: z
        .string()
        .trim()
        .min(1, m.emailRequired)
        .max(254)
        .email(m.emailInvalid)
        .transform((v) => v.toLowerCase()),
      service: z.enum(SERVICE_SLUGS, { error: m.serviceRequired }),
      location: z.enum(LOCATION_VALUES, { error: m.locationRequired }),
      /** Clinic-local "YYYY-MM-DD": today or up to 90 days ahead (src/lib/booking.ts). */
      preferredDate: z
        .string({ error: m.dateRequired })
        .trim()
        .min(1, m.dateRequired)
        .refine((v) => isBookableDate(v), m.dateInvalid),
      /** Clinic-local "HH:MM", 10:00 to 19:00 in 30-minute steps. */
      preferredTime: z.enum(TIME_SLOTS, { error: m.timeRequired }),
      message: z.string().trim().max(1000, m.messageTooLong).optional().default(""),
      consent: z.literal(true, { error: m.consentRequired }),
      /** Honeypot: hidden from people, often filled in by bots. Must stay empty. */
      website: z.string().max(0).optional().default(""),
  })
    // Today, a time that has already passed cannot be booked. Checked only once the date and the
    // time are each valid, so a wrong date does not also mark the time as wrong.
    .refine((v) => isFutureSlot(v.preferredDate, v.preferredTime), {
      path: ["preferredTime"],
      message: m.timePassed,
      when: (payload) => {
        const v = payload.value as { preferredDate?: unknown; preferredTime?: unknown };
        return typeof v.preferredDate === "string" && isBookableDate(v.preferredDate) && TIME_SLOTS.includes(v.preferredTime as string);
      },
    });
}

type LeadSchema = ReturnType<typeof createLeadSchema>;
/** What the form holds before validation (strings and a boolean). */
export type LeadFormValues = z.input<LeadSchema>;
/** What the server receives after validation and normalisation. */
export type LeadInput = z.output<LeadSchema>;

export function createSubscribeSchema(m: Pick<LeadErrorMessages, "emailRequired" | "emailInvalid">) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, m.emailRequired)
      .email(m.emailInvalid)
      .transform((v) => v.toLowerCase()),
  });
}
