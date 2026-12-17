import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { MotionProvider } from "@/components/ui/MotionProvider";
import "./globals.css";

// Body text (Figma: Manrope 400/500). Headings use Helvetica Neue from the system, see globals.css.
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
// Buttons (Figma: Inter 600)
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["600"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://jumeirah-clinic.vercel.app"),
  title: "Jumeirah American Clinic | Personal healthcare in Dubai",
  description:
    "Thoughtful care, experienced specialists and advanced medical expertise in Dubai. Book an appointment at Jumeirah American Clinic.",
  openGraph: {
    title: "Jumeirah American Clinic",
    description: "A more personal approach to your health. Book an appointment with our specialists in Dubai.",
    images: ["/images/hero.webp"],
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#4a7396",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
      <body>
        <a
          href="#main"
          className="fixed left-4 top-4 z-[200] -translate-y-24 rounded-full bg-black px-5 py-3 font-medium text-white transition-transform focus:translate-y-0"
        >
          Skip to main content
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
