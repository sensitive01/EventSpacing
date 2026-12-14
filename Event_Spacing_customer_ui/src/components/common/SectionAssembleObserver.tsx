"use client";

import { useEffect } from "react";

const SECTION_VARIANTS: Array<{ animClass: string; stagger?: boolean }> = [
  { animClass: "es-anim-zoom-fade" },               // 1. HeroSearch
  { animClass: "es-anim-slide-right", stagger: true }, // 2. CategoryBar
  { animClass: "es-anim-pop-up", stagger: true },   // 3. TrustMetrics
  { animClass: "es-anim-rise", stagger: true },     // 4. FeaturedVenues
  { animClass: "es-anim-slide-left", stagger: true }, // 5. VendorAddons
  { animClass: "es-anim-split" },                   // 6. Welcome to the Grand Event Spacing
  { animClass: "es-anim-split", stagger: true },    // 7. Why Event Spacing?
  { animClass: "es-anim-split" },                   // 8. Freelance Corner
  { animClass: "es-anim-cascade", stagger: true },  // 9. HowItWorks
  { animClass: "es-anim-soft-scale", stagger: true }, // 10. Testimonials
  { animClass: "es-anim-split" },                   // 11. FaqSection
  { animClass: "es-anim-split" },                   // 12. LeadContact
];

export function SectionAssembleObserver({
  containerId = "es-home-sections",
}: {
  containerId?: string;
}) {
  useEffect(() => {
    const root = document.getElementById(containerId);
    if (!root) return;

    const initSections = () => {
      const sections = Array.from(root.querySelectorAll("section"));
      sections.forEach((sec, idx) => {
        if (sec.dataset.esAssembleInit === "1") return;
        sec.dataset.esAssembleInit = "1";
        sec.dataset.esAssembleIndex = String(idx);

        const cfg = SECTION_VARIANTS[idx] || { animClass: "es-anim-rise" };
        sec.classList.add("es-assemble-base", cfg.animClass);
        if (cfg.stagger) {
          sec.classList.add("es-stagger-children");
        }
        if (idx === 0) {
          sec.classList.add("es-assemble-visible");
        }
      });
    };

    const updateOnScroll = () => {
      const vh = window.innerHeight || 800;
      const viewportCenter = vh / 2;
      const sections = Array.from(root.querySelectorAll("section"));

      sections.forEach((sec, idx) => {
        const rect = sec.getBoundingClientRect();
        const sectionCenter = rect.top + rect.height / 2;
        const rawProgress = (viewportCenter - sectionCenter) / vh;
        const clamped = Math.max(-1, Math.min(1, rawProgress));
        sec.style.setProperty("--es-p", clamped.toFixed(3));

        if (idx === 0) {
          sec.classList.add("es-assemble-visible");
          return;
        }

        const inRevealZone = rect.top < vh * 0.88 && rect.bottom > vh * 0.12;
        const completelyOffscreen = rect.bottom <= 0 || rect.top >= vh;

        if (inRevealZone) {
          sec.classList.add("es-assemble-visible");
        } else if (completelyOffscreen) {
          sec.classList.remove("es-assemble-visible");
        }
      });
    };

    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateOnScroll();
      });
    };

    initSections();
    // Run initial reveal on next frame so transitions play cleanly on load
    window.requestAnimationFrame(() => {
      updateOnScroll();
    });

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    const mo = new MutationObserver(() => {
      initSections();
      scheduleUpdate();
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      mo.disconnect();
    };
  }, [containerId]);

  return null;
}
