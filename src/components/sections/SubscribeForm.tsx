"use client";

import { ArrowUpRight, CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { createSubscribeSchema } from "@/lib/validation";

type State = "idle" | "submitting" | "success" | "error";

/** Footer email signup with validation and a confirmation message. */
export function SubscribeForm() {
  const { locale, t } = useI18n();
  const subscribeSchema = useMemo(() => createSubscribeSchema(t.form.errors), [t.form.errors]);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = subscribeSchema.safeParse({ email });
    if (!parsed.success) {
      setState("error");
      setMessage(parsed.error.issues[0]?.message ?? t.form.errors.emailInvalid);
      return;
    }
    setState("submitting");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, locale }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(data.message);
      setState("success");
      setMessage(data.message ?? t.subscribe.success);
      setEmail("");
    } catch (err) {
      setState("error");
      setMessage((err instanceof Error && err.message) || t.subscribe.networkError);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="mt-5 max-w-[24rem] lg:mt-[21px]">
      <label htmlFor="subscribe-email" className="sr-only">
        {t.subscribe.label}
      </label>
      <div
        className={`flex h-[57px] items-center rounded-[30px] border ps-6 pe-[11px] transition-[border-color,box-shadow] has-[input:focus]:border-blue has-[input:focus]:shadow-[0_0_0_3px_rgb(74_115_150/0.18)] ${
          state === "error" ? "border-error" : "border-black"
        }`}
      >
        <input
          id="subscribe-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t.subscribe.placeholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "error") setState("idle");
          }}
          aria-invalid={state === "error"}
          aria-describedby="subscribe-status"
          className="h-full min-w-0 flex-1 bg-transparent font-body text-base text-black placeholder:text-black focus:outline-none"
        />
        <button
          type="submit"
          aria-label={t.subscribe.submit}
          disabled={state === "submitting"}
          className="group grid size-11 shrink-0 place-items-center rounded-full bg-black text-white transition-transform hover:scale-105 disabled:opacity-60 lg:size-[34px]"
        >
          {state === "submitting" ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-px group-hover:translate-x-px rtl:-scale-x-100 rtl:group-hover:-translate-x-px" />
          )}
        </button>
      </div>
      <p id="subscribe-status" role="status" className="mt-2 min-h-6 ps-2 text-sm">
        {state === "success" && (
          <span className="flex items-center gap-1.5 text-success">
            <CircleCheck aria-hidden="true" className="size-4" /> {message}
          </span>
        )}
        {state === "error" && (
          <span className="flex items-center gap-1.5 text-error">
            <CircleAlert aria-hidden="true" className="size-4" /> {message}
          </span>
        )}
      </p>
    </form>
  );
}
