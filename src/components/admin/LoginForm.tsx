"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { PasswordInput } from "./PasswordInput";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="mt-7 space-y-4" noValidate>
      <div>
        <label htmlFor="login" className="t-label mb-1.5 block font-medium">
          Email or username
        </label>
        <input
          id="login"
          name="login"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state?.login}
          key={state?.login ?? ""}
          className="field"
        />
      </div>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label htmlFor="password" className="t-label block font-medium">
            Password
          </label>
          <Link href="/admin/forgot-password" className="text-sm font-medium text-sand-deep hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>

      <p role="alert" aria-live="assertive" className="min-h-6 text-sm text-error">
        {state?.message && (
          <span className="flex items-center gap-1.5">
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {state.message}
          </span>
        )}
      </p>

      <button type="submit" disabled={pending} className="btn btn-sand w-full">
        {pending ? (
          <>
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </button>
    </form>
  );
}
