import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { ResetPasswordForm } from "@/components/admin/PasswordForms";
import { linkPurpose, MIN_PASSWORD_LENGTH } from "@/server/auth/passwordReset";

/** One page for both one-time links: "forgot password" and "you've been invited". */
export const metadata: Metadata = {
  title: "Set your password",
  // The token is in this page's URL: never send it to another site in a Referer header.
  referrer: "no-referrer",
};

const intro = `Use at least ${MIN_PASSWORD_LENGTH} characters. A short sentence is easy to remember and hard to guess.`;

async function LinkPage({ searchParams }: { searchParams: PageProps<"/admin/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  await io(); // the expiry check reads the clock: request-time work
  const purpose = await linkPurpose(value);

  if (!purpose) {
    return (
      <AuthCard title="Link expired" intro="For your security, each link works only once and for a limited time.">
        <div className="mt-6 space-y-3">
          <p role="alert" className="rounded-xl bg-[#fdecea] p-3 text-sm text-error">
            This link has expired or was already used.
          </p>
          <Link href="/admin/forgot-password" className="btn btn-sand w-full">
            Request a new reset link
          </Link>
          <p className="text-center text-sm text-black/60">Invited to the team? Ask your admin to resend the invite.</p>
        </div>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={purpose === "invite" ? "Set up your account" : "Choose a new password"} intro={intro}>
      <ResetPasswordForm token={value} />
    </AuthCard>
  );
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  return (
    <Suspense
      fallback={
        <AuthCard title="Set your password" intro={intro}>
          <div aria-hidden="true" className="mt-6 h-48 animate-pulse rounded-xl bg-black/5" />
        </AuthCard>
      }
    >
      <LinkPage searchParams={searchParams} />
    </Suspense>
  );
}
