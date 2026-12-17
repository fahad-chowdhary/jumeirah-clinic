import type { Stage } from "@/server/services/admin";

const TONES = {
  failed: "bg-[#fdecea] text-error ring-error/20",
  replied: "bg-[#e7f3ec] text-success ring-success/20",
  followed_up: "bg-[#e8eff5] text-blue-deep ring-blue/20",
  awaiting: "bg-[#fdf3e1] text-[#8a4b08] ring-[#8a4b08]/20",
  initial_sent: "bg-[#f3ede8] text-sand-deeper ring-sand-deep/20",
  sending: "bg-black/5 text-black/70 ring-black/10",
  neutral: "bg-black/5 text-black/70 ring-black/10",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  return <Badge tone={stage.key}>{stage.label}</Badge>;
}

/** Badge for a single email's delivery state on the lead page. */
const EMAIL_STATES: Record<string, { tone: Tone; label: string }> = {
  sent: { tone: "replied", label: "Sent" },
  failed: { tone: "failed", label: "Failed" },
  sending: { tone: "sending", label: "Sending" },
  pending: { tone: "awaiting", label: "Pending" },
  cancelled: { tone: "neutral", label: "Cancelled (reply received)" },
  not_scheduled: { tone: "neutral", label: "Not scheduled" },
};

export function EmailStateBadge({ status }: { status?: string | null }) {
  const state = (status && EMAIL_STATES[status]) || { tone: "neutral" as const, label: "Not sent" };
  return <Badge tone={state.tone}>{state.label}</Badge>;
}
