"use client";

import React, { useEffect, useState } from "react";
import { Download, X, Share } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "es_vendor_pwa_dismissed";

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

    if (isStandalone || localStorage.getItem(DISMISS_KEY) === "1") {
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const ua = window.navigator.userAgent || "";
    const isIos =
      /iPad|iPhone|iPod/.test(ua) ||
      (window.navigator.platform === "MacIntel" &&
        window.navigator.maxTouchPoints > 1);
    if (isIos) {
      setShowIosTip(true);
      setDismissed(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosTip(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setDismissed(true);
  };

  if (dismissed || (!deferredPrompt && !showIosTip)) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40 rounded-2xl bg-[#2a0838] text-white border border-amber-400/40 shadow-2xl p-3.5 flex items-center gap-3">
      <img
        src="/icons/icon-192x192.png"
        alt="Event Spacing Vendor Hub"
        className="w-10 h-10 rounded-xl shrink-0 bg-white p-0.5 object-contain"
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white truncate">
          Install Vendor Hub App
        </p>
        {showIosTip ? (
          <p className="text-[11px] text-white/80 flex items-center gap-1 mt-0.5">
            <span>Tap</span>
            <Share className="w-3 h-3 text-amber-300 inline" />
            <span>then &ldquo;Add to Home Screen&rdquo;</span>
          </p>
        ) : (
          <p className="text-[11px] text-white/75 truncate">
            Manage venues, bookings &amp; calendar on mobile
          </p>
        )}
      </div>

      {deferredPrompt && (
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 text-[#2a0838] text-xs font-bold shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss install prompt"
        className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
