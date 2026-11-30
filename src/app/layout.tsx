import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import "./globals.css";

// Figtree: the closest free match to Phantom's custom (proprietary) Phantom Sans.
const geistSans = Figtree({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Puffin — Send dollars. They get local money.",
  description:
    "Send dollars to Brazil, Mexico, Argentina, Colombia, Nigeria or Indonesia. Puffin's agent converts them on Celo and pays out local money in seconds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
