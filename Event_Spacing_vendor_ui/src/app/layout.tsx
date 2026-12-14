import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { VendorLayout } from "@/components/layout/VendorLayout";
import { PwaInstallBanner } from "@/components/common/PwaInstallBanner";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#380c48",
};

export const metadata: Metadata = {
  title: "Vendor Hub | Event Spacing - Manage Listings & Bookings",
  description:
    "Partner portal for venue hosts and event managers to manage venue listings, customer inquiries, calendar availability, and payouts.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ES Vendor",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/icon-192x192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-gray-900 bg-[#faf7fb]">
        <VendorLayout>{children}</VendorLayout>
        <PwaInstallBanner />
      </body>
    </html>
  );
}
