import type { Metadata } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Lead dashboard | Jumeirah American Clinic", template: "%s | JAC dashboard" },
  // Staff pages: keep them out of search engines.
  robots: { index: false, follow: false },
};

/** The dashboard is in English and has its own root layout (the public site's is app/[lang]). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <div className="min-h-dvh bg-cream text-ink">{children}</div>
      </body>
    </html>
  );
}
