import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found | Jumeirah American Clinic",
};

/** 404 for any address that matches no page. The site has two root layouts, so this one stands alone. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <main className="grid min-h-svh place-items-center bg-cream px-6 py-16 text-center">
          <div className="max-w-md">
            <Image src="/icons/logo-mark-blue.svg" alt="" width={62} height={61} className="mx-auto" />
            <p className="t-eyebrow mt-8 text-sand-deep">404</p>
            <h1 className="t-h2 mt-3">Page not found</h1>
            <p className="t-body mt-4 text-black/70" lang="ar" dir="rtl">
              الصفحة غير موجودة
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/en" className="btn btn-sand">
                Home page
              </Link>
              <Link href="/ar" lang="ar" className="btn btn-white">
                الصفحة الرئيسية
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
