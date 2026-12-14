import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Puffin — Send dollars. They get local money.",
  description:
    "Send dollars to Brazil, Mexico, Argentina, Colombia, Nigeria or Indonesia. Puffin's agent converts them on Celo and pays out local money in seconds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} antialiased`}>
      <head>
        {/* Satoshi (free, ITF Free Font License), served by Fontshare */}
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap" />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
