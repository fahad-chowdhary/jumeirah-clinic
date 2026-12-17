"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import { FormMessage } from "./ui";

const PRESETS = [5, 15, 30, 60, 120];

export function FollowUpDelayForm({ value, defaultValue, lastChange }: { value: number; defaultValue: number; lastChange?: string }) {
  const [state, formAction, pending] = useActionState(saveSettingsAction, null);
  const current = state?.followUpDelayMinutes ?? String(value);

  return (
    <form action={formAction} className="p-6 pt-4" noValidate>
      <label htmlFor="followUpDelayMinutes" className="mb-1.5 block text-sm font-medium">
        Follow-up delay
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-40">
          <input
            id="followUpDelayMinutes"
            name="followUpDelayMinutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            step={1}
            required
            defaultValue={current}
            key={current}
            aria-describedby="delay-help"
            aria-invalid={state?.ok === false || undefined}
            className="field field-sm pr-16"
          />
          <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-black/50">
            minutes
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick values">
          {PRESETS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={(event) => {
                const input = event.currentTarget.form?.elements.namedItem("followUpDelayMinutes");
                if (input instanceof HTMLInputElement) input.value = String(minutes);
              }}
              className="rounded-full border border-[#e2d9ce] bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:bg-cream"
            >
              {minutes < 60 ? `${minutes} min` : `${minutes / 60} h`}
            </button>
          ))}
        </div>
      </div>
      <p id="delay-help" className="mt-2 text-sm text-black/60">
        Between 1 minute and 24 hours. The standard value is {defaultValue} minutes. A change applies to new leads;
        leads already waiting keep the time they were given.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#ece6dc] pt-5">
        <button type="submit" disabled={pending} className="btn btn-sand btn-sm">
          {pending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
          {pending ? "Saving…" : "Save changes"}
        </button>
        {lastChange && !state?.message && <p className="text-xs text-black/50">{lastChange}</p>}
        <FormMessage state={state} />
      </div>
    </form>
  );
}
