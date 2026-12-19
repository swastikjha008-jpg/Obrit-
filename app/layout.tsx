import type { Metadata } from "next";
import localFont from "next/font/local";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const space = localFont({
  src: "../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-space",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Orbit — Explore the on-chain universe", template: "%s | Orbit" },
  description: "An interactive observatory for Solana and Ethereum. Explore sample wallets, transactions, and smart contracts in 3D.",
  applicationName: "Orbit",
  icons: { icon: "/brand/orbit-icon.svg", apple: "/brand/orbit-app.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${space.variable} ${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
