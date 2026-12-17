"use client";

import { LoaderCircle, RotateCw } from "lucide-react";
import { useActionState } from "react";
import { retryAction } from "@/app/admin/actions";
import type { RetryKind } from "@/server/services/admin";

/**
 * Rendered on every email row, so it stays mounted after a successful retry: the row stops being
 * "failed" and the button goes, but the result message remains for the person who clicked it.
 */
export function RetryButton({
  leadId,
  kind,
  label,
  failed,
}: {
  leadId: string;
  kind: RetryKind;
  label: string;
  failed: boolean;
}) {
  const [state, formAction, pending] = useActionState(retryAction, null);
  if (!failed && !state?.message) return null;

  return (
    <form action={formAction} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="id" value={leadId} />
      <input type="hidden" name="kind" value={kind} />
      {failed && (
        <button
          type="submit"
          disabled={pending}
          className="btn btn-sand btn-sm"
        >
          {pending ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-3.5 animate-spin"
            />
          ) : (
            <RotateCw aria-hidden="true" className="size-3.5" />
          )}
          {pending ? "Retrying…" : label}
        </button>
      )}
      {state?.message && (
        <p
          role="status"
          className={`text-xs ${state.ok ? "text-success" : "text-error"}`}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
