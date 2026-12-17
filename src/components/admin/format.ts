/** Dates in the dashboard are shown in Dubai time, whatever the viewer's computer is set to. */
const TIME_ZONE = "Asia/Dubai";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const fullDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export const formatDateTime = (value?: Date | string | null) => (value ? dateTime.format(new Date(value)) : "");
export const formatFullDateTime = (value?: Date | string | null) => (value ? `${fullDateTime.format(new Date(value))} GST` : "");

/** "in 4 min", "12 min ago", "2 h ago" */
export function relativeTime(value: Date | string, now: number): string {
  const minutes = Math.round((new Date(value).getTime() - now) / 60_000);
  const abs = Math.abs(minutes);
  const text = abs < 1 ? "less than a minute" : abs < 60 ? `${abs} min` : abs < 48 * 60 ? `${Math.round(abs / 60)} h` : `${Math.round(abs / 1440)} days`;
  return minutes >= 0 ? `in ${text}` : `${text} ago`;
}

/** 501234567 -> +971 50 123 4567 */
export function formatPhone(local: string): string {
  if (/^5\d{8}$/.test(local)) return `+971 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  if (/^\d{8}$/.test(local)) return `+971 ${local.slice(0, 1)} ${local.slice(1, 4)} ${local.slice(4)}`;
  return `+971 ${local}`;
}
