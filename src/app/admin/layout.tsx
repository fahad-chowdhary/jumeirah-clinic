import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Lead dashboard | Jumeirah American Clinic", template: "%s | JAC dashboard" },
  // Staff pages: keep them out of search engines.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-cream text-ink">{children}</div>;
}
