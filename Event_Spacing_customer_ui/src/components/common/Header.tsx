"use client";

/**
 * @file Header.tsx
 * @description Global application header matching the exact reference layout: deep purple utility bar on top, crisp white main navbar with royal crest logo, deep purple navigation links, wishlist heart, sign in, and gold "List Your Venue" CTA.
 */

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  MapPin,
  Phone,
  Tag,
  ShoppingBag,
  Gift,
  User,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Sparkles,
  Smartphone,
} from "lucide-react";
import { Logo } from "./Logo";
import { NotificationsBell } from "./NotificationsBell";

interface NavChild {
  label: string;
  href: string;
}

interface NavItem {
  label: string;
  href?: string;
  children?: NavChild[];
}

/**
 * Master navigation items for Event Spacing.
 */
const NAV_ITEMS: NavItem[] = [
  { label: "Venues", href: "/venues" },
  { label: "Theatres", href: "/theatres" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Freelancers", href: "/freelancers" },
  { label: "Event Planner", href: "/planner" },
  {
    label: "Corporate",
    href: "/corporate",
    children: [
      { label: "Meeting Cabins", href: "/corporate?type=meeting-cabins" },
      { label: "Board Rooms", href: "/corporate?type=board-rooms" },
      { label: "Packages", href: "/corporate?type=packages" },
    ],
  },
  {
    label: "Events",
    href: "/venues",
    children: [
      { label: "Events", href: "/venues" },
      { label: "Blogs", href: "/about#blogs" },
      { label: "Posts", href: "/reviews" },
    ],
  },
  {
    label: "Contact us",
    href: "/support",
    children: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/about#careers" },
      { label: "Contact Us", href: "/support" },
    ],
  },
];

interface NavLinksProps {
  isMobile?: boolean;
  onLinkClick?: () => void;
}

function NavLinksInner({ isMobile, onLinkClick }: NavLinksProps) {
  const pathname = usePathname();
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);

  const checkIsActive = (href?: string) => {
    if (!href) return false;
    const baseHref = href.split("?")[0].split("#")[0];
    if (baseHref === "/") return pathname === "/";
    if (!baseHref) return false;
    return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
  };

  if (isMobile) {
    return (
      <div className="space-y-1 max-h-[60vh] overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = checkIsActive(item.href);
          if (item.children && item.children.length > 0) {
            const isExpanded = openMobileGroup === item.label;
            return (
              <div key={item.label} className="rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMobileGroup(isExpanded ? null : item.label)
                  }
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md font-semibold text-[#380c48] hover:bg-gray-50 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isExpanded && (
                  <div className="pl-4 pb-1 space-y-1 bg-purple-50/40 rounded-lg">
                    {item.children.map((sub) => (
                      <Link
                        key={sub.label}
                        href={sub.href}
                        onClick={onLinkClick}
                        className="block px-3 py-1.5 text-xs font-medium text-[#380c48]/90 hover:text-[#380c48]"
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (!item.href) {
            return (
              <span
                key={item.label}
                className="block px-3 py-2 rounded-md font-semibold text-[#380c48] cursor-default"
              >
                {item.label}
              </span>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onLinkClick}
              className={`block px-3 py-2 rounded-md font-semibold transition-colors ${
                isActive
                  ? "bg-purple-50 text-[#380c48] font-bold"
                  : "text-[#380c48] hover:bg-gray-50"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="hidden xl:flex items-center gap-4 text-[13px] font-semibold tracking-normal text-[#380c48]">
      {NAV_ITEMS.map((item) => {
        const isActive = checkIsActive(item.href);
        if (item.children && item.children.length > 0) {
          return (
            <div key={item.label} className="relative group/nav">
              <button
                type="button"
                className="inline-flex items-center gap-1 py-1.5 text-[#380c48]/90 hover:text-gold-600 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{item.label}</span>
                <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover/nav:rotate-180" />
              </button>
              <div className="invisible opacity-0 group-hover/nav:visible group-hover/nav:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1.5 z-50">
                <div className="min-w-[180px] rounded-xl bg-white border border-gray-100 shadow-xl py-1.5">
                  {item.children.map((sub) => (
                    <Link
                      key={sub.label}
                      href={sub.href}
                      className="block px-4 py-2 text-xs font-semibold text-[#380c48] hover:bg-purple-50 hover:text-[#5a136b] transition-colors"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        }

        if (!item.href) {
          return (
            <span
              key={item.label}
              className="py-1.5 relative whitespace-nowrap text-[#380c48]/90 cursor-default"
            >
              {item.label}
            </span>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            className={`transition-colors duration-200 py-1.5 relative whitespace-nowrap ${
              isActive
                ? "text-[#380c48] font-bold"
                : "text-[#380c48]/90 hover:text-gold-600"
            }`}
          >
            {item.label}
            {isActive && (
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#380c48] rounded-full" />
            )}
          </Link>
        );
      })}
    </div>
  );
}

function NavLinksFallback({ isMobile, onLinkClick }: NavLinksProps) {
  if (isMobile) return null;
  return (
    <div className="hidden xl:flex items-center gap-4 text-[13px] font-semibold text-[#380c48]">
      {NAV_ITEMS.map((item) =>
        item.href ? (
          <Link
            key={item.label}
            href={item.href}
            onClick={onLinkClick}
            className="py-1.5 whitespace-nowrap text-[#380c48]/90"
          >
            {item.label}
          </Link>
        ) : (
          <span
            key={item.label}
            className="py-1.5 whitespace-nowrap text-[#380c48]/90 cursor-default"
          >
            {item.label}
          </span>
        )
      )}
    </div>
  );
}

/**
 * Suspense-wrapped Navigation Links component.
 *
 * @param props - Navigation links props
 * @returns React JSX element
 */
function NavLinks(props: NavLinksProps) {
  return (
    <React.Suspense fallback={<NavLinksFallback {...props} />}>
      <NavLinksInner {...props} />
    </React.Suspense>
  );
}

/**
 * Header component featuring top contact bar and white main brand navigation.
 *
 * @returns React JSX element
 */
export const Header: React.FC = () => {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState("Bengaluru, Karnataka");
  const [currentUser, setCurrentUser] = useState<{
    name?: string;
    email?: string;
    role?: string;
    phone?: string;
  } | null>(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isDownloadAppOpen, setIsDownloadAppOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfileDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsProfileDropdownOpen(false);
      }
    };

    if (isProfileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileDropdownOpen]);

  // Close profile dropdown on route change
  useEffect(() => {
    setIsProfileDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    const syncAuth = () => {
      try {
        const stored = localStorage.getItem("es_user");
        if (stored) {
          setCurrentUser(JSON.parse(stored));
        } else {
          setCurrentUser(null);
        }
      } catch {
        setCurrentUser(null);
      }
    };

    syncAuth();

    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem("es_auth_token");
    localStorage.removeItem("es_user");
    setCurrentUser(null);
    window.location.href = "/";
  };

  /**
   * Toggles the mobile navigation drawer visibility.
   */
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  if (pathname === "/signin") {
    return null;
  }

  return (
    <header className="w-full z-50 sticky top-0 shadow-md">
      {/* 1. Top Utility Info Bar (Deep Royal Purple) */}
      <div className="bg-[#380c48] text-white text-[11px] sm:text-xs py-1.5 sm:py-2 px-3 sm:px-8 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Location, Contact number, Offers */}
          <div className="flex items-center justify-between lg:justify-start gap-2 sm:gap-4 w-full lg:w-auto">
            {/* City Selector */}
            <div className="flex items-center gap-1.5 cursor-pointer hover:text-gold-300 transition-colors whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
              <div className="relative flex items-center">
                <select
                  aria-label="Select City"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="appearance-none bg-transparent text-white cursor-pointer focus:outline-none pr-5 text-xs font-medium"
                >
                  <option value="Bengaluru, Karnataka" className="bg-[#380c48] text-white">
                    Bengaluru, Karnataka
                  </option>
                  <option value="Mumbai, Maharashtra" className="bg-[#380c48] text-white">
                    Mumbai, Maharashtra
                  </option>
                  <option value="Delhi NCR" className="bg-[#380c48] text-white">
                    Delhi NCR
                  </option>
                  <option value="Hyderabad, Telangana" className="bg-[#380c48] text-white">
                    Hyderabad, Telangana
                  </option>
                  <option value="Chennai, Tamil Nadu" className="bg-[#380c48] text-white">
                    Chennai, Tamil Nadu
                  </option>
                </select>
                <ChevronDown className="w-3 h-3 text-white/70 pointer-events-none -ml-4" />
              </div>
            </div>

            <span className="text-white/30">|</span>

            {/* Contact number */}
            <a
              href="tel:+919876543210"
              className="flex items-center gap-1.5 hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
              <span className="font-medium">+91 98765 43210</span>
            </a>

            <span className="text-white/30">|</span>

            {/* Offers */}
            <span className="flex items-center gap-1.5 text-white/90 whitespace-nowrap cursor-default">
              <Tag className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
              <span className="font-medium">Offers</span>
            </span>
          </div>

          {/* Right: Partner, Referral & Support Links */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-4 text-xs font-medium text-white/90">
            <Link
              href="/list-your-venue"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              List your Venue
            </Link>
            <span className="text-white/30">|</span>
            <a
              href={`${process.env.NEXT_PUBLIC_VENDOR_HUB_URL || "http://localhost:3001"}/signin`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              Become a service partner
            </a>
            <span className="text-white/30">|</span>
            <Link
              href="/refer-and-earn"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              Refer and Earn
            </Link>
            <span className="text-white/30">|</span>
            <Link
              href="/support"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              Help &amp; Support
            </Link>
            <span className="text-white/30">|</span>
            <Link
              href="/support?tab=feature_request"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              Suggest Feature
            </Link>
            <span className="text-white/30">|</span>
            <Link
              href="/support?tab=feedback"
              className="hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              Feedback
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Main Navigation Bar */}
      <nav className="bg-white border-b border-gray-100/80 text-brand-950 px-4 sm:px-6 h-16 sm:h-[68px] relative flex items-center">
        <div className="max-w-[1440px] mx-auto w-full flex items-center justify-between gap-4 relative">
          {/* Brand Logo Centered Inside White Navbar */}
          <div className="flex-shrink-0 flex items-center">
            <Logo size="md" />
          </div>

          {/* Center Navigation Links & Dropdowns */}
          <NavLinks />

          {/* Right Section: Call, WhatsApp, Signin, Download App, Book Now */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            {/* Call Icon */}
            <a
              href="tel:+919876543210"
              className="w-9 h-9 rounded-full border border-gray-200 hover:border-[#380c48]/30 hover:bg-purple-50 text-[#380c48] flex items-center justify-center transition-colors"
              title="Call +91 98765 43210"
              aria-label="Call Support"
            >
              <Phone className="w-4 h-4" />
            </a>

            {/* WhatsApp Icon */}
            <a
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full border border-emerald-200 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] flex items-center justify-center transition-colors"
              title="Chat on WhatsApp"
              aria-label="WhatsApp"
            >
              <svg
                viewBox="0 0 32 32"
                className="w-4 h-4 fill-current"
                aria-hidden="true"
              >
                <path d="M16.002 3C8.832 3 3 8.832 3 16c0 2.297.603 4.539 1.748 6.512L3 29l6.656-1.744A12.94 12.94 0 0 0 16.002 29C23.168 29 29 23.168 29 16S23.168 3 16.002 3zm0 23.625a10.57 10.57 0 0 1-5.388-1.473l-.387-.23-3.95 1.036 1.055-3.852-.252-.398A10.556 10.556 0 0 1 5.375 16c0-5.86 4.766-10.625 10.627-10.625 5.86 0 10.623 4.765 10.623 10.625 0 5.86-4.763 10.625-10.623 10.625zm5.826-7.959c-.319-.16-1.889-.932-2.182-1.038-.292-.106-.505-.16-.718.16-.213.319-.825 1.038-1.011 1.251-.186.213-.372.24-.691.08-.319-.16-1.348-.497-2.567-1.584-.949-.846-1.59-1.891-1.776-2.21-.186-.319-.02-.491.14-.65.143-.143.319-.372.479-.558.16-.186.213-.319.319-.532.106-.213.053-.399-.027-.558-.08-.16-.718-1.73-.984-2.368-.259-.622-.522-.538-.718-.548-.186-.009-.399-.011-.612-.011s-.558.08-.851.399c-.292.319-1.117 1.091-1.117 2.661s1.144 3.087 1.304 3.3c.16.213 2.251 3.437 5.454 4.819.762.329 1.357.526 1.821.673.765.243 1.461.209 2.011.127.614-.092 1.889-.772 2.155-1.518.266-.746.266-1.385.186-1.518-.08-.133-.292-.213-.612-.372z" />
              </svg>
            </a>

            {currentUser && <NotificationsBell />}

            {/* User Sign In / Profile Dropdown */}
            {currentUser ? (
              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 text-[#380c48] hover:text-[#5a136b] text-xs font-semibold transition-all bg-purple-50 hover:bg-purple-100/80 px-2.5 py-1.5 rounded-xl border border-purple-100/90 shadow-2xs cursor-pointer select-none"
                  aria-expanded={isProfileDropdownOpen}
                  aria-haspopup="true"
                >
                  <div className="w-6 h-6 rounded-full bg-purple-200/80 text-[#380c48] flex items-center justify-center font-bold text-xs uppercase">
                    {currentUser.name ? currentUser.name.charAt(0) : "U"}
                  </div>
                  <span className="max-w-[90px] truncate">
                    {currentUser.name?.split(" ")[0] || "Account"}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-purple-900/60 transition-transform duration-200 ${
                      isProfileDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Profile Dropdown Menu */}
                {isProfileDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl shadow-purple-950/10 border border-purple-100/80 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* User Identity Header */}
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {currentUser.name || "Customer"}
                      </p>
                      {currentUser.email && (
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {currentUser.email}
                        </p>
                      )}
                    </div>

                    {/* Links */}
                    <div className="py-1">
                      <Link
                        href="/account"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:text-[#380c48] hover:bg-purple-50/70 transition-colors"
                      >
                        <User className="w-4 h-4 text-gold-600 stroke-[2.2]" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/my-bookings"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:text-[#380c48] hover:bg-purple-50/70 transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4 text-[#380c48] stroke-[2]" />
                        <span>My Bookings</span>
                      </Link>
                      <Link
                        href="/planner"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:text-[#380c48] hover:bg-purple-50/70 transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-emerald-600 stroke-[2]" />
                        <span>Function Planner</span>
                      </Link>
                      <Link
                        href="/refer-and-earn"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:text-[#380c48] hover:bg-purple-50/70 transition-colors"
                      >
                        <Gift className="w-4 h-4 text-gold-600 stroke-[2]" />
                        <span>Refer &amp; Earn</span>
                      </Link>
                    </div>

                    {/* Logout Button */}
                    <div className="pt-1 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50/80 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-500 stroke-[2]" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/signin"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:border-[#380c48]/30 text-[#380c48] hover:bg-purple-50 text-xs font-bold whitespace-nowrap transition-colors"
              >
                <User className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Download App Button */}
            <button
              type="button"
              onClick={() => setIsDownloadAppOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-[#380c48] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Download App</span>
            </button>

            {/* Book Now Primary CTA */}
            <Link
              href="/venues"
              className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-[#380c48] hover:bg-[#2b0837] text-white text-xs font-bold whitespace-nowrap shadow-sm transition-colors"
            >
              Book Now
            </Link>
          </div>

          {/* Mobile Menu Hamburger Button */}
          <div className="flex items-center gap-2 sm:gap-3 xl:hidden">
            {currentUser ? (
              <Link
                href="/account"
                className="sm:hidden w-8 h-8 rounded-full bg-purple-100 text-[#380c48] flex items-center justify-center font-bold text-xs uppercase border border-purple-200"
                title={currentUser.name || "My Profile"}
                aria-label="My Profile"
              >
                {currentUser.name ? currentUser.name.charAt(0) : <User className="w-4 h-4" />}
              </Link>
            ) : (
              <Link
                href="/signin"
                className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 text-[#380c48] hover:bg-purple-50 text-xs font-bold whitespace-nowrap transition-colors"
              >
                <User className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Sign In</span>
              </Link>
            )}
            {currentUser && <NotificationsBell />}
            <button
              onClick={toggleMobileMenu}
              className="p-2 rounded-lg text-[#380c48] hover:bg-gray-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Drawer (Positioned Absolutely Below Navbar) */}
        {isMobileMenuOpen && (
          <>
            {/* Backdrop Overlay */}
            <div
              className="lg:hidden fixed inset-0 top-[96px] bg-black/40 backdrop-blur-xs z-40 transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Slide Drawer Content */}
            <div className="xl:hidden absolute top-full left-0 right-0 w-full bg-white shadow-2xl border-b border-gray-200 z-50 px-4 py-4 text-sm space-y-3 max-h-[82vh] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
              <NavLinks isMobile onLinkClick={() => setIsMobileMenuOpen(false)} />

              {/* Call & WhatsApp Quick Actions */}
              <div className="pt-2 border-t border-gray-100 px-3 grid grid-cols-2 gap-2.5">
                <a
                  href="tel:+919876543210"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-purple-200 bg-purple-50/70 text-[#380c48] text-xs font-bold hover:bg-purple-100 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Us</span>
                </a>
                <a
                  href="https://wa.me/919876543210"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-emerald-200 bg-[#25D366]/10 text-[#128C7E] text-xs font-bold hover:bg-[#25D366]/20 transition-colors"
                >
                  <svg viewBox="0 0 32 32" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M16.002 3C8.832 3 3 8.832 3 16c0 2.297.603 4.539 1.748 6.512L3 29l6.656-1.744A12.94 12.94 0 0 0 16.002 29C23.168 29 29 23.168 29 16S23.168 3 16.002 3zm0 23.625a10.57 10.57 0 0 1-5.388-1.473l-.387-.23-3.95 1.036 1.055-3.852-.252-.398A10.556 10.556 0 0 1 5.375 16c0-5.86 4.766-10.625 10.627-10.625 5.86 0 10.623 4.765 10.623 10.625 0 5.86-4.763 10.625-10.623 10.625zm5.826-7.959c-.319-.16-1.889-.932-2.182-1.038-.292-.106-.505-.16-.718.16-.213.319-.825 1.038-1.011 1.251-.186.213-.372.24-.691.08-.319-.16-1.348-.497-2.567-1.584-.949-.846-1.59-1.891-1.776-2.21-.186-.319-.02-.491.14-.65.143-.143.319-.372.479-.558.16-.186.213-.319.319-.532.106-.213.053-.399-.027-.558-.08-.16-.718-1.73-.984-2.368-.259-.622-.522-.538-.718-.548-.186-.009-.399-.011-.612-.011s-.558.08-.851.399c-.292.319-1.117 1.091-1.117 2.661s1.144 3.087 1.304 3.3c.16.213 2.251 3.437 5.454 4.819.762.329 1.357.526 1.821.673.765.243 1.461.209 2.011.127.614-.092 1.889-.772 2.155-1.518.266-.746.266-1.385.186-1.518-.08-.133-.292-.213-.612-.372z" />
                  </svg>
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="pt-2 border-t border-gray-100 px-3">
                {currentUser ? (
                  <div className="flex items-center justify-between py-1.5">
                    <Link
                      href="/account"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 text-sm font-bold text-[#380c48]"
                    >
                      <User className="w-4 h-4 text-gold-600" />
                      <span>{currentUser.name || "My Profile"}</span>
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMobileMenuOpen(false);
                      }}
                      className="text-xs text-rose-600 font-semibold cursor-pointer flex items-center gap-1 hover:text-rose-700"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/signin"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-sm font-bold text-[#380c48] py-1.5"
                  >
                    <User className="w-4 h-4" />
                    <span>Sign In / Register</span>
                  </Link>
                )}
              </div>

              {/* Top Header Links in Mobile Menu */}
              <div className="pt-2 border-t border-gray-100 px-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs font-semibold text-[#380c48]">
                <Link
                  href="/list-your-venue"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  List your Venue
                </Link>
                <a
                  href={`${process.env.NEXT_PUBLIC_VENDOR_HUB_URL || "http://localhost:3001"}/signin`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  Become a service partner
                </a>
                <Link
                  href="/refer-and-earn"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  Refer and Earn
                </Link>
                <Link
                  href="/support"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  Help &amp; Support
                </Link>
                <Link
                  href="/support?tab=feature_request"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  Suggest Feature
                </Link>
                <Link
                  href="/support?tab=feedback"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1 hover:text-gold-600 transition-colors"
                >
                  Feedback
                </Link>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between px-3 text-xs text-gray-600">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gold-500" /> Bengaluru
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-gold-500" /> +91 98765 43210
                </span>
              </div>
            </div>
          </>
        )}
      </nav>

      {/* Download App Modal */}
      {isDownloadAppOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsDownloadAppOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 text-center space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsDownloadAppOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#380c48] flex items-center justify-center mx-auto">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-brand-950">
                Get the Event Spacing App
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Book venues, manage event schedules, and chat with guest groups on the go.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href="#app-android"
                onClick={(e) => {
                  e.preventDefault();
                  setIsDownloadAppOpen(false);
                }}
                className="py-2.5 px-3 rounded-xl bg-[#380c48] text-white text-xs font-bold hover:bg-[#2b0837] transition-colors"
              >
                Google Play
              </a>
              <a
                href="#app-ios"
                onClick={(e) => {
                  e.preventDefault();
                  setIsDownloadAppOpen(false);
                }}
                className="py-2.5 px-3 rounded-xl border border-gray-200 text-gray-800 text-xs font-bold hover:bg-gray-50 transition-colors"
              >
                App Store
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
