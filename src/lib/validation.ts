import { z } from "zod";
import { LOCATION_OPTIONS, SERVICE_OPTIONS } from "@/data/content";

/**
 * One schema for the appointment form, used by React Hook Form in the browser and by
 * the API route on the server, so both sides apply exactly the same rules.
 */

const serviceValues = SERVICE_OPTIONS.map((o) => o.value) as [string, ...string[]];
const locationValues = LOCATION_OPTIONS.map((o) => o.value) as [string, ...string[]];

/** UAE numbers after +971: mobile 5XXXXXXXX (9 digits) or landline 2/3/4/6/7/9 + 7 digits. */
const UAE_LOCAL_NUMBER = /^(5\d{8}|[234679]\d{7})$/;

export function normalisePhone(input: string) {
  // Keep digits only, then drop a leading country code or trunk zero if typed.
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00971")) digits = digits.slice(5);
  else if (digits.startsWith("971")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export const leadSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(80, "Please use 80 characters or fewer")
    .regex(/^[\p{L}\p{M}' .-]+$/u, "Please use letters only"),
  phone: z
    .string()
    .trim()
    .min(1, "Please enter your phone number")
    .transform(normalisePhone)
    .refine((v) => UAE_LOCAL_NUMBER.test(v), "Enter a UAE number, for example 50 123 4567"),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address")
    .max(254)
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  service: z.enum(serviceValues, { error: "Please choose what you are looking for" }),
  location: z.enum(locationValues, { error: "Please choose a location" }),
  message: z.string().trim().max(1000, "Please keep your message under 1,000 characters").optional().default(""),
  consent: z.literal(true, { error: "Please agree so we can contact you" }),
  /** Honeypot: hidden from people, often filled in by bots. Must stay empty. */
  website: z.string().max(0).optional().default(""),
});

/** What the form holds before validation (strings and a boolean). */
export type LeadFormValues = z.input<typeof leadSchema>;
/** What the server receives after validation and normalisation. */
export type LeadInput = z.output<typeof leadSchema>;

export const subscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address")
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
});
