import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { GetPaid } from "@/components/GetPaid";

export const metadata: Metadata = { title: "Get paid · Puffin" };
export const instant = false;

export default async function DashboardGetPaid() {
  if (!(await getSessionUser())) redirect("/signin");
  return (
    <main className="mx-auto max-w-[1080px] px-6 lg:px-10 pt-8 lg:pt-14 pb-24">
      <div className="rise">
        <h1 className="display text-[40px] md:text-[48px]">Get paid</h1>
        <p className="mt-3 text-[17px] text-muted">Make a link or QR code. Whoever opens it can pay you in your currency.</p>
      </div>
      <div className="rise mt-10" style={{ animationDelay: "80ms" }}>
        <GetPaid />
      </div>
    </main>
  );
}
