import type { Metadata } from "next";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini Payment System",
  description: "Accounts, balances and safe payments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-slate-50 bg-[radial-gradient(60rem_28rem_at_50%_-8rem,var(--color-emerald-100),transparent)] dark:bg-[radial-gradient(60rem_28rem_at_50%_-8rem,rgb(16_185_129/0.14),transparent)] bg-no-repeat text-slate-900 antialiased">{children}</body>
    </html>
  );
}
