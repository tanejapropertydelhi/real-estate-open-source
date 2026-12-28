import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taneja Property Delhi CRM",
  description: "Lead and follow-up management for Taneja Property Delhi.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
