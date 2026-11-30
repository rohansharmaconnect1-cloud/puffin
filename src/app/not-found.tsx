import Link from "next/link";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <main className="min-h-dvh bg-white">
      <Header />
      <section className="min-h-dvh grid place-items-center px-6 text-center">
        <div className="rise">
          <div className="text-[96px] font-light tracking-[-0.05em] text-faint leading-none">404</div>
          <h1 className="title mt-6 text-[36px]">This page flew off.</h1>
          <p className="mt-3 text-[17px] text-muted">The link might be old or mistyped.</p>
          <Link href="/" className="btn mt-8 inline-grid h-12 px-7 rounded-full text-[16px] place-items-center">
            Back to Puffin
          </Link>
        </div>
      </section>
    </main>
  );
}
