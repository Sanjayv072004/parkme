import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ThemeSync } from "@/components/ui/ThemeSync";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ParkMee — Hourly Paid Parking in Bengaluru",
  description:
    "Find, book, and pay for verified hourly parking spaces across Bengaluru. Role-based Driver, Vendor, and Admin marketplace.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full dark`} suppressHydrationWarning>
      <body className="min-h-full bg-canvas text-primary antialiased selection:bg-[#e85d2a]/30">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
