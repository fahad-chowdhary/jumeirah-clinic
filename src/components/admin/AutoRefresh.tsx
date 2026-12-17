"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

/** Re-fetches the dashboard every 30 seconds while the tab is visible, so statuses update by themselves. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") startTransition(() => router.refresh());
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [router, seconds]);

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      className="btn btn-outline btn-sm"
      title={`Updates automatically every ${seconds} seconds`}
    >
      <RefreshCw aria-hidden="true" className={`size-4 ${pending ? "animate-spin" : ""}`} />
      {pending ? "Updating…" : "Refresh"}
    </button>
  );
}
