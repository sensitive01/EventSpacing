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

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("es-assemble-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    const applyToSections = () => {
      const sections = Array.from(root.querySelectorAll("section"));
      sections.forEach((sec, idx) => {
        if (sec.dataset.esAssembleInit === "1") return;
        sec.dataset.esAssembleInit = "1";

        const cfg = SECTION_VARIANTS[idx] || { animClass: "es-anim-rise" };
        sec.classList.add("es-assemble-base", cfg.animClass);
        if (cfg.stagger) {
          sec.classList.add("es-stagger-children");
        }

        const rect = sec.getBoundingClientRect();
        const inViewNow = rect.top < window.innerHeight * 0.92 && rect.bottom > 0;

        if (inViewNow || idx === 0) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              sec.classList.add("es-assemble-visible");
            });
          });
        } else {
          io.observe(sec);
        }
      });
    };

    applyToSections();

    const mo = new MutationObserver(() => {
      applyToSections();
    });
    mo.observe(root, { childList: true, subtree: true });

    // Safety fallback: ensure no section stays invisible after scrolling/loading
    const safetyTimer = window.setInterval(() => {
      const hidden = root.querySelectorAll(
        "section.es-assemble-base:not(.es-assemble-visible)"
      );
      hidden.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top < window.innerHeight + 60) {
          sec.classList.add("es-assemble-visible");
          io.unobserve(sec);
        }
      });
    }, 500);

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearInterval(safetyTimer);
    };
  }, [containerId]);

  return null;
}
