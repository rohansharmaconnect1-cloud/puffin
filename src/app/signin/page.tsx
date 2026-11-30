import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Wordmark } from "@/components/Header";
import { SignInForm } from "@/components/SignInForm";

export const metadata: Metadata = { title: "Sign in · Puffin" };

// Depends on the session cookie, so it renders per request.
export const instant = false;

export default async function SignInPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <main className="min-h-dvh bg-white grid place-items-center px-5 py-16">
      <div className="rise w-full flex flex-col items-center">
        <Link href="/" aria-label="Puffin home">
          <Wordmark size={26} />
        </Link>
        <h1 className="title mt-10 text-[34px] text-center">Sign in</h1>
        <p className="mt-2 mb-8 text-[16px] text-muted text-center">See your payments and the people you pay.</p>
        <SignInForm />
        <p className="mt-6 text-[13px] text-muted text-center max-w-[320px]">
          Accounts are invite-only while Puffin is in beta. You can still{" "}
          <Link href="/#send" className="text-ink underline underline-offset-2">
            send money
          </Link>{" "}
          without one.
        </p>
      </div>
    </main>
  );
}
