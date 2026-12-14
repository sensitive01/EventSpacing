import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/common/Header";
import { Footer } from "@/components/common/Footer";
import { FloatingAiVenueFinder } from "@/components/common/FloatingAiVenueFinder";
import { PwaInstallBanner } from "@/components/common/PwaInstallBanner";
import { WelcomePromoModal } from "@/components/home/WelcomePromoModal";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";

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
  title: "Event Spacing - Perfect Spaces for Every Occasion",
  description:
    "Find and book the best wedding halls, banquet spaces, conference rooms, lawns, and party venues in Bengaluru. Direct booking with verified venues.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Event Spacing",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/icon-192x192.png",
  },
};

/**
 * Root Layout component wrapping all pages with global fonts, Header, and Footer.
 *
 * @param children - Active page components
 * @returns Root HTML structure
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-gray-900 bg-[#fbf9fc] selection:bg-gold-500/30 selection:text-brand-950">
        <CartProvider>
          <WishlistProvider>
            {/* Global Navigation Header */}
            <Header />

            {/* Main Content Area */}
            <main className="flex-1 w-full">
              <WelcomePromoModal />
              {children}
            </main>

            {/* Global Master Footer */}
            <Footer />

            {/* Floating Bottom-Right AI Venue Finder */}
            <FloatingAiVenueFinder />
            <PwaInstallBanner />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
