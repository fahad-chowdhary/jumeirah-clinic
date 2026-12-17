import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { LoginForm } from "@/components/admin/LoginForm";
import { getUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign in" };

/** Already signed in? Go straight to the dashboard. */
async function RedirectIfSignedIn() {
  if (await getUser()) redirect("/admin");
  return null;
}

/** Shown after a successful password reset. */
async function ResetNotice({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const { reset } = await searchParams;
  if (reset !== "done" && reset !== "welcome") return null;
  return (
    <p role="status" className="mt-6 flex items-start gap-2 rounded-xl bg-[#e7f3ec] p-3 text-sm text-success">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {reset === "welcome"
        ? "Your account is ready. Sign in with your email and the password you just chose."
        : "Your password has been changed. Please sign in with the new one."}
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <AuthCard title="Welcome back" intro="Sign in with your email address or username.">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
        <ResetNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </AuthCard>
  );
}
