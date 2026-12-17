"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, CircleAlert, CircleCheck, Info, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { Arrow } from "@/components/ui/Arrow";
import { LOCATION_OPTIONS, SERVICE_OPTIONS } from "@/data/content";
import { SELECT_SERVICE_EVENT } from "@/lib/serviceEvents";
import { leadSchema, type LeadFormValues, type LeadInput } from "@/lib/validation";

type Status =
  | { state: "idle" }
  | { state: "success"; message: string; duplicate: boolean }
  | { state: "error"; message: string };

const EMPTY: LeadFormValues = {
  fullName: "",
  phone: "",
  email: "",
  service: "" as LeadFormValues["service"],
  location: "" as LeadFormValues["location"],
  message: "",
  consent: false as unknown as true,
  website: "",
};

function FieldMessage({ id, error }: { id: string; error?: FieldError }) {
  if (!error?.message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 pl-1 text-sm text-error">
      <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
      {error.message}
    </p>
  );
}

export function AppointmentForm() {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues, unknown, LeadInput>({
    resolver: zodResolver(leadSchema),
    mode: "onTouched",
    defaultValues: EMPTY,
  });

  // "View Details" on a service card preselects that service here.
  useEffect(() => {
    const onSelect = (e: Event) => {
      const slug = (e as CustomEvent<string>).detail;
      if (SERVICE_OPTIONS.some((o) => o.value === slug)) {
        setValue("service", slug as LeadFormValues["service"], { shouldValidate: true });
      }
    };
    window.addEventListener(SELECT_SERVICE_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SERVICE_EVENT, onSelect);
  }, [setValue]);

  useEffect(() => {
    if (status.state === "success") successRef.current?.focus();
  }, [status.state]);

  async function onSubmit(values: LeadInput) {
    setStatus({ state: "idle" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        duplicate?: boolean;
        fieldErrors?: Partial<Record<keyof LeadFormValues, string[]>>;
      };

      if (res.status === 422 && data.fieldErrors) {
        // The server found problems the browser missed: show them on the fields.
        for (const [field, messages] of Object.entries(data.fieldErrors)) {
          if (messages?.[0]) setError(field as keyof LeadFormValues, { message: messages[0] }, { shouldFocus: true });
        }
        setStatus({ state: "error", message: "Please check the highlighted fields." });
        return;
      }
      if (!res.ok) throw new Error(data.message);

      setStatus({
        state: "success",
        duplicate: data.duplicate === true,
        message: data.message ?? "Thank you. Your request has been received and our team will contact you shortly.",
      });
      reset(EMPTY);
    } catch (err) {
      setStatus({
        state: "error",
        message:
          (err instanceof Error && err.message) ||
          "We couldn’t send your request. Please check your connection and try again, or call 800-522823.",
      });
    }
  }

  if (status.state === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="flex min-h-[24rem] flex-col items-center justify-center text-center outline-none"
      >
        {status.duplicate ? (
          <Info aria-hidden="true" className="size-14 text-blue" strokeWidth={1.5} />
        ) : (
          <CircleCheck aria-hidden="true" className="size-14 text-success" strokeWidth={1.5} />
        )}
        <h3 className="mt-5 font-heading text-[1.75rem] font-bold leading-tight">
          {status.duplicate ? "Request already received" : "Request received"}
        </h3>
        <p className="t-body mt-3 max-w-[26rem] text-black/80">{status.message}</p>
        <button
          type="button"
          onClick={() => setStatus({ state: "idle" })}
          className="link-arrow group mt-6 text-sand-deep"
        >
          Send another request <Arrow />
        </button>
      </div>
    );
  }

  const describedBy = (name: keyof LeadFormValues, hint?: string) =>
    [hint, errors[name] ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit(onSubmit)} aria-describedby="form-intro">
      <h3 className="font-heading text-[1.625rem] font-bold leading-none lg:text-[1.875rem]">Book your appointment</h3>
      <p id="form-intro" className="mt-2 font-body text-[1.0625rem] font-medium text-black/80 lg:text-[1.25rem]">
        Share what you need, and we’ll help you find care.
      </p>

      <div className="mt-6 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:mt-[31px]">
        <div>
          <label htmlFor="fullName" className="t-label">
            Full name
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            aria-invalid={!!errors.fullName}
            aria-describedby={describedBy("fullName")}
            className="field mt-[7px]"
            {...register("fullName")}
          />
          <FieldMessage id="fullName-error" error={errors.fullName} />
        </div>

        <div>
          <label htmlFor="phone" className="t-label">
            Phone number
          </label>
          <div className="relative mt-[7px]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-4 flex items-center gap-2 font-body text-base text-black/60"
            >
              +971 <span className="h-4 w-px bg-black/30" />
            </span>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="50 123 4567"
              aria-invalid={!!errors.phone}
              aria-describedby={describedBy("phone", "phone-hint")}
              className="field pl-[4.6rem]"
              {...register("phone")}
            />
          </div>
          <span id="phone-hint" className="sr-only">
            UAE number, country code +971 is added for you
          </span>
          <FieldMessage id="phone-error" error={errors.phone} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="email" className="t-label">
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={describedBy("email", "email-hint")}
            className="field mt-[7px]"
            {...register("email")}
          />
          <span id="email-hint" className="sr-only">
            We will email your brochure and appointment details here
          </span>
          <FieldMessage id="email-error" error={errors.email} />
        </div>

        <div>
          <label htmlFor="service" className="t-label">
            What are you looking for?
          </label>
          <div className="relative mt-[7px]">
            <select
              id="service"
              aria-invalid={!!errors.service}
              aria-describedby={describedBy("service")}
              className="field cursor-pointer appearance-none pr-10 invalid:text-black/50"
              required
              {...register("service")}
            >
              <option value="" disabled>
                Select an option
              </option>
              {SERVICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value} className="text-black">
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="service-error" error={errors.service} />
        </div>

        <div>
          <label htmlFor="location" className="t-label">
            Preferred location
          </label>
          <div className="relative mt-[7px]">
            <select
              id="location"
              aria-invalid={!!errors.location}
              aria-describedby={describedBy("location")}
              className="field cursor-pointer appearance-none pr-10 invalid:text-black/50"
              required
              {...register("location")}
            >
              <option value="" disabled>
                Select an option
              </option>
              {LOCATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value} className="text-black">
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="location-error" error={errors.location} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="message" className="t-label">
            Message <span className="font-normal text-black/60">(optional)</span>
          </label>
          <textarea
            id="message"
            rows={1}
            placeholder="Tell us how we can help"
            aria-invalid={!!errors.message}
            aria-describedby={describedBy("message")}
            className="field mt-[7px] block max-h-40 resize-none rounded-3xl [field-sizing:content]"
            {...register("message")}
          />
          <FieldMessage id="message-error" error={errors.message} />
        </div>

        {/* Honeypot: invisible to people and screen readers, often filled by spam bots */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 font-body text-[0.9375rem] leading-snug text-black/80">
            <input
              type="checkbox"
              aria-invalid={!!errors.consent}
              aria-describedby={describedBy("consent")}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--color-blue)]"
              {...register("consent")}
            />
            <span>
              I agree that Jumeirah American Clinic may contact me by email and phone about this request, as described
              in the{" "}
              <a href="/coming-soon?page=privacy" className="underline underline-offset-2 hover:text-blue">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          <FieldMessage id="consent-error" error={errors.consent} />
        </div>
      </div>

      {status.state === "error" && (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-2xl border border-error/20 bg-[#fef3f2] px-4 py-3 text-[0.95rem] text-error"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {status.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-sand group mt-6 w-full lg:mt-[31px] lg:min-h-[50px]"
      >
        {isSubmitting ? (
          <>
            <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
            Sending your request…
          </>
        ) : (
          <>
            Request an Appointment <Arrow />
          </>
        )}
      </button>
    </form>
  );
}
