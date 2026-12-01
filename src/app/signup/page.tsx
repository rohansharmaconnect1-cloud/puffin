import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Wordmark } from "@/components/Header";
import { SignInForm } from "@/components/SignInForm";

export const metadata: Metadata = { title: "Create an account · Puffin" };

// Depends on the session cookie, so it renders per request.
export const instant = false;

export default async function SignUpPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <main className="min-h-dvh bg-white grid place-items-center px-5 py-16">
      <div className="rise w-full flex flex-col items-center">
        <Link href="/" aria-label="Puffin home">
          <Wordmark size={26} />
        </Link>
        <h1 className="title mt-10 text-[34px] text-center">Create your account</h1>
        <p className="mt-2 mb-8 text-[16px] text-muted text-center">Save the people you pay and see every payment in one place.</p>
        <SignInForm mode="signup" />
        <p className="mt-6 text-[14px] text-muted text-center">
          Already have an account?{" "}
          <Link href="/signin" className="text-ink font-medium underline underline-offset-2">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
