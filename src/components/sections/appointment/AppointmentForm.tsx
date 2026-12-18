"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, ChevronDown, CircleAlert, CircleCheck, Clock, Info, LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { Arrow } from "@/components/ui/Arrow";
import { LOCATION_VALUES, SERVICE_SLUGS } from "@/data/content";
import { useI18n } from "@/i18n/client";
import { localePath } from "@/i18n/config";
import { bookingWindow, formatSlotTime, isFutureSlot, TIME_SLOTS } from "@/lib/booking";
import { SELECT_SERVICE_EVENT } from "@/lib/serviceEvents";
import { createLeadSchema, type LeadFormValues, type LeadInput } from "@/lib/validation";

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
  preferredDate: "",
  preferredTime: "",
  message: "",
  consent: false as unknown as true,
  website: "",
};

function FieldMessage({ id, error }: { id: string; error?: FieldError }) {
  if (!error?.message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 ps-1 text-sm text-error">
      <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
      {error.message}
    </p>
  );
}

export function AppointmentForm() {
  const { locale, t } = useI18n();
  const f = t.form;
  const leadSchema = useMemo(() => createLeadSchema(f.errors), [f.errors]);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    trigger,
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
      if ((SERVICE_SLUGS as readonly string[]).includes(slug)) {
        setValue("service", slug as LeadFormValues["service"], { shouldValidate: true });
      }
    };
    window.addEventListener(SELECT_SERVICE_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SERVICE_EVENT, onSelect);
  }, [setValue]);

  useEffect(() => {
    if (status.state === "success") successRef.current?.focus();
  }, [status.state]);

  // Bookable dates depend on the current time at the clinic. The page is prebuilt, so they are
  // worked out in the browser, and again every minute so a form left open stays correct.
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    setClock(new Date());
    const timer = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const dateRange = clock ? bookingWindow(clock) : null;
  const chosenDate = watch("preferredDate");

  // Changing the date can make the chosen time impossible (a time already past today): clear it.
  useEffect(() => {
    const time = getValues("preferredTime");
    if (chosenDate && time && clock && !isFutureSlot(chosenDate, time, clock)) {
      setValue("preferredTime", "" as LeadFormValues["preferredTime"]);
      void trigger("preferredTime");
    }
  }, [chosenDate, clock, getValues, setValue, trigger]);

  async function onSubmit(values: LeadInput) {
    setStatus({ state: "idle" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The language decides the error messages, the reply and the emails this person receives.
        body: JSON.stringify({ ...values, locale }),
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
        setStatus({ state: "error", message: f.checkFields });
        return;
      }
      if (!res.ok) throw new Error(data.message);

      setStatus({
        state: "success",
        duplicate: data.duplicate === true,
        message: data.message ?? f.successFallback,
      });
      reset(EMPTY);
    } catch (err) {
      setStatus({
        state: "error",
        message: (err instanceof Error && err.message) || f.networkError,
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
          {status.duplicate ? f.duplicateTitle : f.successTitle}
        </h3>
        <p className="t-body mt-3 max-w-[26rem] text-black/80">{status.message}</p>
        <button
          type="button"
          onClick={() => setStatus({ state: "idle" })}
          className="link-arrow group mt-6 text-sand-deep"
        >
          {f.another} <Arrow />
        </button>
      </div>
    );
  }

  const describedBy = (name: keyof LeadFormValues, hint?: string) =>
    [hint, errors[name] ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit(onSubmit)} aria-describedby="form-intro">
      <h3 className="font-heading text-[1.625rem] font-bold leading-none lg:text-[1.875rem]">{f.title}</h3>
      <p id="form-intro" className="mt-2 font-body text-[1.0625rem] font-medium text-black/80 lg:text-[1.25rem]">
        {f.intro}
      </p>

      <div className="mt-6 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:mt-[31px]">
        <div>
          <label htmlFor="fullName" className="t-label">
            {f.fullName}
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder={f.fullNamePlaceholder}
            aria-invalid={!!errors.fullName}
            aria-describedby={describedBy("fullName")}
            className="field mt-[7px]"
            {...register("fullName")}
          />
          <FieldMessage id="fullName-error" error={errors.fullName} />
        </div>

        <div>
          <label htmlFor="phone" className="t-label">
            {f.phone}
          </label>
          {/* Phone numbers read left to right in both languages, so this field always does. */}
          <div className="relative mt-[7px]" dir="ltr">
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
            {f.phoneHint}
          </span>
          <FieldMessage id="phone-error" error={errors.phone} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="email" className="t-label">
            {f.email}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            dir="ltr"
            aria-invalid={!!errors.email}
            aria-describedby={describedBy("email", "email-hint")}
            className="field mt-[7px]"
            {...register("email")}
          />
          <span id="email-hint" className="sr-only">
            {f.emailHint}
          </span>
          <FieldMessage id="email-error" error={errors.email} />
        </div>

        <div>
          <label htmlFor="service" className="t-label">
            {f.service}
          </label>
          <div className="relative mt-[7px]">
            <select
              id="service"
              aria-invalid={!!errors.service}
              aria-describedby={describedBy("service")}
              className="field cursor-pointer appearance-none pe-10 invalid:text-black/50"
              required
              {...register("service")}
            >
              <option value="" disabled>
                {f.selectOption}
              </option>
              {SERVICE_SLUGS.map((slug) => (
                <option key={slug} value={slug} className="text-black">
                  {t.services.items[slug].title}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="service-error" error={errors.service} />
        </div>

        <div>
          <label htmlFor="location" className="t-label">
            {f.location}
          </label>
          <div className="relative mt-[7px]">
            <select
              id="location"
              aria-invalid={!!errors.location}
              aria-describedby={describedBy("location")}
              className="field cursor-pointer appearance-none pe-10 invalid:text-black/50"
              required
              {...register("location")}
            >
              <option value="" disabled>
                {f.selectOption}
              </option>
              {LOCATION_VALUES.map((value) => (
                <option key={value} value={value} className="text-black">
                  {t.locations[value]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="location-error" error={errors.location} />
        </div>

        <div>
          <label htmlFor="preferredDate" className="t-label">
            {f.date}
          </label>
          <div className="relative mt-[7px]">
            <input
              id="preferredDate"
              type="date"
              min={dateRange?.min}
              max={dateRange?.max}
              aria-invalid={!!errors.preferredDate}
              aria-describedby={describedBy("preferredDate", "slot-hint")}
              className="field cursor-pointer pe-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
              required
              {...register("preferredDate")}
            />
            <CalendarDays
              aria-hidden="true"
              className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="preferredDate-error" error={errors.preferredDate} />
        </div>

        <div>
          <label htmlFor="preferredTime" className="t-label">
            {f.time}
          </label>
          <div className="relative mt-[7px]">
            <select
              id="preferredTime"
              aria-invalid={!!errors.preferredTime}
              aria-describedby={describedBy("preferredTime", "slot-hint")}
              className="field cursor-pointer appearance-none pe-10 invalid:text-black/50"
              required
              {...register("preferredTime")}
            >
              <option value="" disabled>
                {f.selectTime}
              </option>
              {TIME_SLOTS.map((time) => (
                <option
                  key={time}
                  value={time}
                  // Times already past today cannot be chosen.
                  disabled={Boolean(clock && chosenDate && !isFutureSlot(chosenDate, time, clock))}
                  className="text-black disabled:text-black/30"
                >
                  {formatSlotTime(time, locale)}
                </option>
              ))}
            </select>
            <Clock
              aria-hidden="true"
              className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-[#a88e78]"
            />
          </div>
          <FieldMessage id="preferredTime-error" error={errors.preferredTime} />
        </div>
        <p id="slot-hint" className="-mt-2 ps-1 text-sm text-black/60 sm:col-span-2">
          {f.timeHint}
        </p>

        <div className="sm:col-span-2">
          <label htmlFor="message" className="t-label">
            {f.message} <span className="font-normal text-black/60">{f.optional}</span>
          </label>
          <textarea
            id="message"
            rows={1}
            placeholder={f.messagePlaceholder}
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
              {f.consentBefore}{" "}
              <a href={localePath(locale, "/coming-soon?page=privacy")} className="underline underline-offset-2 hover:text-blue">
                {t.common.privacyPolicy}
              </a>
              {f.consentAfter}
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
            {f.sending}
          </>
        ) : (
          <>
            {f.submit} <Arrow />
          </>
        )}
      </button>
    </form>
  );
}
