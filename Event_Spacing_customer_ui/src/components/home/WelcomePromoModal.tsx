  "use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ArrowRight, Phone } from "lucide-react";

interface PromoPopupConfig {
  active: boolean;
  title?: string;
  subtitle?: string;
  imageUrl: string;
  mediaType?: "image" | "gif" | "video";
  description?: string;
  targetPage?: "home" | "venues" | "marketplace" | "free-venues" | "all";
  displayType?: "popup" | "banner";
  triggerCondition?: "on_load" | "immediate" | "on_scroll";
  delaySeconds?: number;
  ctaText?: string;
  ctaUrl?: string;
}

const SESSION_KEY = "welcome_popup_seen";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

function matchesTargetPage(
  pathname: string | null,
  targetPage?: string
): boolean {
  if (!pathname || pathname === "/signin") return false;
  switch (targetPage || "home") {
    case "all":
      return true;
    case "home":
      return pathname === "/";
    case "venues":
      return pathname.startsWith("/venues");
    case "marketplace":
      return pathname.startsWith("/marketplace");
    case "free-venues":
      return pathname.startsWith("/free-venues");
    default:
      return pathname === "/";
  }
}

export const WelcomePromoModal: React.FC = () => {
  const pathname = usePathname();
  const [config, setConfig] = useState<PromoPopupConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "true") {
        return;
      }
    } catch {}

    let cancelled = false;
    let openTimer: number | undefined;
    let scrollHandler: (() => void) | undefined;

    const loadConfig = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/promo-popup?pathname=${encodeURIComponent(pathname || "/")}`,
          {
            cache: "no-store",
          }
        );
        if (!res.ok) return;
        const json = await res.json();

        // Strictly only open if Admin has explicitly enabled it and provided media
        if (!json?.active || !String(json?.imageUrl || "").trim()) {
          return;
        }

        if (!matchesTargetPage(pathname, json.targetPage)) {
          return;
        }

        if (cancelled) return;
        const loaded: PromoPopupConfig = {
          active: true,
          title: json.title || "",
          subtitle: json.subtitle || "",
          imageUrl: String(json.imageUrl).trim(),
          mediaType: json.mediaType || "image",
          description: json.description || "",
          targetPage: json.targetPage || "home",
          displayType: json.displayType || "popup",
          triggerCondition: json.triggerCondition || "on_load",
          delaySeconds:
            typeof json.delaySeconds === "number" ? json.delaySeconds : 3,
          ctaText: json.ctaText || "Explore Venues",
          ctaUrl: json.ctaUrl || "/venues",
        };
        setConfig(loaded);

        if (loaded.displayType === "banner") {
          setIsOpen(true);
          return;
        }

        if (loaded.triggerCondition === "immediate") {
          setIsOpen(true);
        } else if (loaded.triggerCondition === "on_scroll") {
          scrollHandler = () => {
            const scrolled =
              window.scrollY /
              Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            if (scrolled >= 0.35 && !cancelled) {
              setIsOpen(true);
              if (scrollHandler) {
                window.removeEventListener("scroll", scrollHandler);
              }
            }
          };
          window.addEventListener("scroll", scrollHandler, { passive: true });
        } else {
          const delayMs = Math.max(0, (loaded.delaySeconds ?? 3) * 1000);
          openTimer = window.setTimeout(() => {
            if (!cancelled) setIsOpen(true);
          }, delayMs);
        }
      } catch {
        // Not configured or unreachable -> do not show any default popup
      }
    };

    loadConfig();

    return () => {
      cancelled = true;
      if (openTimer) window.clearTimeout(openTimer);
      if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
    };
  }, [pathname]);

  // Body scroll lock & Escape key handler (only for popup modal)
  useEffect(() => {
    if (!isOpen || config?.displayType === "banner") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, config?.displayType, handleClose]);

  if (!isOpen || !config || !matchesTargetPage(pathname, config.targetPage)) {
    return null;
  }

  const renderMedia = (isBanner = false) => {
    const mediaClass = isBanner
      ? "w-full max-h-48 object-contain rounded-2xl bg-black/20"
      : "w-auto max-w-full max-h-[58vh] h-auto block mx-auto";

    if (config.mediaType === "video") {
      return (
        <video
          src={config.imageUrl}
          autoPlay
          muted
          loop
          playsInline
          controls
          className={mediaClass}
        />
      );
    }

    return (
      <img
        src={config.imageUrl}
        alt={config.title || "Event Spacing Promotion"}
        className={mediaClass}
      />
    );
  };

  // In-Page Banner Display Mode
  if (config.displayType === "banner") {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="relative rounded-3xl bg-gradient-to-r from-[#2b0d38] via-[#380c48] to-[#1d0527] text-white p-4 sm:p-5 shadow-xl border border-gold-400/20 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close banner"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="md:col-span-4">{renderMedia(true)}</div>

          <div className="md:col-span-8 space-y-1.5 pr-8">
            {config.title && (
              <h3 className="font-serif text-lg sm:text-2xl font-bold text-white">
                {config.title}
              </h3>
            )}
            {config.subtitle && (
              <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                {config.subtitle}
              </p>
            )}
            {config.description && (
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                {config.description}
              </p>
            )}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <Link
                href={config.ctaUrl || "/venues"}
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e5a83b] hover:bg-[#d4992b] text-[#240b2e] text-xs font-bold transition-colors"
              >
                <span>{config.ctaText || "Explore Venues"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href="tel:+919876543210"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-gold-300" />
                <span>Call Support</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Popup Modal Display Mode
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-label={config.title || "Welcome Promotion"}
      onClick={handleClose}
    >
      <div
        className="relative inline-flex flex-col w-fit max-w-[92vw] sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl transition-all duration-300 scale-100 opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close promotion popup"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition-colors shadow-lg cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {(config.title || config.subtitle) && (
          <div className="w-0 min-w-full px-4 sm:px-6 pt-4 pb-3 pr-14 bg-white border-b border-gray-100 space-y-0.5">
            {config.title && (
              <h3 className="text-base font-bold text-brand-950">
                {config.title}
              </h3>
            )}
            {config.subtitle && (
              <p className="text-xs font-bold text-blue-600">
                {config.subtitle}
              </p>
            )}
          </div>
        )}

        <div className="flex justify-center bg-transparent">{renderMedia(false)}</div>

        <div className="w-0 min-w-full px-4 sm:px-6 py-4 bg-white border-t border-gray-100 flex flex-col gap-3">
          {config.description && (
            <div className="min-w-0">
              <p className="text-xs text-gray-600 leading-relaxed">
                {config.description}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <a
              href="tel:+919876543210"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#380c48]" />
              <span>Call Support</span>
            </a>
            <Link
              href={config.ctaUrl || "/venues"}
              onClick={handleClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#380c48] hover:bg-[#2b0837] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <span>{config.ctaText || "Explore Venues"}</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
