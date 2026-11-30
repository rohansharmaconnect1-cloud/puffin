import type { Metadata } from "next";
import { GetPaid } from "@/components/GetPaid";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Get paid with Puffin",
  description: "Make a link or QR code so anyone can pay you in your own currency.",
};

export default function GetPaidPage() {
  return (
    <main className="min-h-dvh bg-white">
      <Header />
      <section className="mx-auto max-w-[1200px] px-6 pt-32 md:pt-40 pb-24 flex flex-col items-center">
        <div className="rise text-center">
          <span className="badge">
            <span className="live-dot" /> Get paid
          </span>
          <h1 className="display mt-6 text-[44px] md:text-[60px]">Share a link. Get paid.</h1>
          <p className="mt-5 max-w-[460px] mx-auto text-[18px] leading-[1.5] text-muted">
            Make a link or QR code with your wallet and currency. Whoever opens it can pay you in seconds.
          </p>
        </div>
        <div className="rise mt-12 w-full flex justify-center" style={{ animationDelay: "120ms" }}>
          <GetPaid />
        </div>
      </section>
    </main>
  );
}
