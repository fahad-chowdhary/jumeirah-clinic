"use client";

import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, resetPasswordAction } from "@/app/admin/actions";

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <button type="submit" disabled={pending} className="btn btn-sand w-full">
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> {busy}
        </>
      ) : (
        idle
      )}
    </button>
  );
}

function Message({ state }: { state: { ok?: boolean; message?: string } | null }) {
  return (
    <p role={state?.ok ? "status" : "alert"} aria-live="polite" className={`min-h-6 text-sm ${state?.ok ? "text-success" : "text-error"}`}>
      {state?.message && (
        <span className="flex items-start gap-1.5">
          {state.ok ? (
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : (
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          )}
          {state.message}
        </span>
      )}
    </p>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, null);
  return (
    <form action={formAction} className="mt-7 space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="t-label mb-1.5 block font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state?.email}
          key={state?.email ?? ""}
          className="field"
        />
      </div>
      <Message state={state} />
      <Submit pending={pending} idle="Send reset link" busy="Sending…" />
      <Link href="/admin/login" className="block text-center text-sm font-medium text-sand-deep hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, null);
  return (
    <form action={formAction} className="mt-7 space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="t-label mb-1.5 block font-medium">
          New password
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className="field" />
      </div>
      <div>
        <label htmlFor="confirm" className="t-label mb-1.5 block font-medium">
          Confirm new password
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="field" />
      </div>
      <Message state={state} />
      <Submit pending={pending} idle="Save new password" busy="Saving…" />
    </form>
  );
}
