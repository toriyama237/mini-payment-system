import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini Payment System",
  description: "Accounts, balances and safe payments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 bg-[radial-gradient(60rem_28rem_at_50%_-8rem,var(--color-emerald-100),transparent)] bg-no-repeat text-slate-900 antialiased">{children}</body>
    </html>
  );
}
