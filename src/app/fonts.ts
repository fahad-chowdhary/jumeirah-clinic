import { IBM_Plex_Sans_Arabic, Inter, Manrope } from "next/font/google";

// Body text (Figma: Manrope 400/500). Headings use Helvetica Neue from the system, see globals.css.
export const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
// Buttons (Figma: Inter 600)
export const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["600"], display: "swap" });
// Arabic pages (Figma has no Arabic design): a clean sans-serif that pairs with Manrope and Inter.
// Not preloaded, so English pages never download it; the browser fetches it when Arabic text appears.
export const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

export const fontVariables = `${manrope.variable} ${inter.variable} ${arabic.variable}`;
