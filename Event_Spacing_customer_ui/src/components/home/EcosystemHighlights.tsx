"use client";

import React from "react";
import {
  CheckCircle2,
  Sparkles,
  Users,
  Briefcase,
  AlertTriangle,
} from "lucide-react";

const WHY_EVENT_SPACING_POINTS = [
  "Discover venues for every occasion.",
  "Compare prices, packages, facilities & Price History.",
  "Find free venues, Freebies and offers.",
  "Access event services and vendors.",
  "Plan your event with smart checklists.",
  "Organize guests and procurement.",
  "Manage bookings and payments.",
  "Discover accommodation options.",
  "Coordinate event teams and freelancers.",
  "Earn rewards through referrals.",
  "Stay informed through smart notifications.",
  "Get assistance from event professionals.",
];

/**
 * Three alternating homepage sections placed between Event Add-ons and Simple Steps:
 * 1. Welcome to the Grand Event Spacing (Logo left, content right)
 * 2. Why Event Spacing? (Content left, image right)
 * 3. Freelance Corner (Image left, content right)
 */
export const EcosystemHighlights: React.FC = () => {
  return (
    <>
      {/* Section 1: Welcome to the Grand Event Spacing (Violet — Logo Left | Content Right) */}
      <section className="w-full py-20 bg-gradient-to-br from-[#380c48] via-[#4a115f] to-[#260733] text-white border-t border-purple-900/40 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Logo Card */}
            <div className="lg:col-span-5 flex justify-center es-parallax-card">
              <div className="es-float-slow w-full max-w-md rounded-3xl bg-white/10 backdrop-blur-md p-8 sm:p-10 shadow-2xl border border-gold-400/30 flex flex-col items-center justify-center text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-400/60">
                <div className="bg-white rounded-2xl px-6 py-5 shadow-lg">
                  <img
                    src="/logo.png"
                    alt="Event Spacing Logo"
                    className="w-52 sm:w-60 h-auto object-contain"
                  />
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-gold-300">
                  <Sparkles className="w-3.5 h-3.5 text-gold-400 animate-pulse" />
                  <span>Complete Event Ecosystem</span>
                </span>
              </div>
            </div>

            {/* Right: Welcome Content */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white leading-tight">
                  Welcome to the Grand{" "}
                  <span className="text-gold-400">Event Spacing</span>
                </h2>
                <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
                  EventSpacing is more than just a venue booking platform. It is
                  a complete event booking and management ecosystem designed to
                  simplify everything from finding the perfect venue to managing
                  every little detail of your event.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-bold text-gold-300">
                  EventSpacing – One Ecosystem for Every Event
                </h3>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  From an intimate family gathering to a grand wedding, from a
                  corporate board meeting to a large-scale conference,
                  EventSpacing brings everything together.
                </p>
              </div>

              <blockquote className="rounded-2xl bg-white/10 border-l-4 border-gold-400 px-5 py-4 text-sm sm:text-base font-medium italic text-gold-200 shadow-sm backdrop-blur-xs transition-all duration-300 hover:bg-white/15">
                &ldquo;Discover your space. Organize your services. Coordinate
                your people. Manage your budget. Celebrate your moments.&rdquo;
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Why Event Spacing? (Grey — Content Left | Image Right) */}
      <section className="w-full py-20 bg-gray-50 border-t border-gray-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Why Event Spacing Checklist */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-600 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>All-In-One Advantage</span>
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-gray-900">
                  Why Event Spacing?
                </h2>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WHY_EVENT_SPACING_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 rounded-xl bg-white border border-gray-200/80 px-3.5 py-2.5 text-sm text-gray-700 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#5a136b] flex-shrink-0 mt-0.5" />
                    <span className="leading-snug font-medium">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Event Management Image */}
            <div className="lg:col-span-5 es-parallax-card">
              <div className="group relative rounded-3xl overflow-hidden shadow-xl border border-gray-200/80 aspect-[4/3]">
                <img
                  src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=85"
                  alt="Grand celebration and event setup"
                  className="w-full h-full object-cover es-parallax-img transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1e0a29]/60 via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Freelance Corner (White — Image Left | Content Right) */}
      <section className="w-full py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Event Freelancers Image */}
            <div className="lg:col-span-5 es-parallax-card">
              <div className="group relative rounded-3xl overflow-hidden shadow-xl border border-gray-200/80 aspect-[4/3]">
                <img
                  src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=85"
                  alt="Event freelancers and production crew"
                  className="w-full h-full object-cover es-parallax-img transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1e0a29]/60 via-transparent to-transparent" />
              </div>
            </div>

            {/* Right: Freelance Corner Content */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-600 mb-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Talent &amp; Crew Network</span>
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-gray-900">
                  Freelance Corner
                </h2>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-gray-50/80 border border-gray-200/80 p-4 sm:p-5 shadow-xs space-y-1.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
                  <h3 className="text-sm sm:text-base font-bold text-[#380c48] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-gold-600 flex-shrink-0" />
                    <span>
                      Are you a Service Provider (or) a Venue Owner (or) an
                      Event Owner?
                    </span>
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    No worries, anybody can hire a freelancer for your event
                    needs from EventSpacing Freelance Corner. Simply Post
                    Freelance Jobs, Shortlist and hire freelancers for the
                    event.
                  </p>
                </div>

                <div className="rounded-2xl bg-gray-50/80 border border-gray-200/80 p-4 sm:p-5 shadow-xs space-y-1.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
                  <h3 className="text-sm sm:text-base font-bold text-[#380c48] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gold-600 flex-shrink-0" />
                    <span>
                      Are you looking for additional earning opportunities?
                    </span>
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    EventSpacing is the Right Platform to give you more job
                    opportunities on a temporary basis, you may get hired
                    permanently as well on some jobs. Enroll as Freelancer now
                    and start earning when you get free.
                  </p>
                </div>

                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 text-xs sm:text-sm text-amber-950 space-y-1 transition-all duration-300 hover:border-amber-300">
                  <p className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Terms &amp; Conditions:</span>
                  </p>
                  <p className="leading-relaxed text-amber-900/90">
                    Hiring Freelancers, payments and Handling Freelancers in the
                    event is responsible by the job owner and Freelance Corner @
                    EventSpacing is just a support service to help you handle
                    things better. Kindly{" "}
                    <strong className="font-semibold underline">
                      read the risks involved
                    </strong>{" "}
                    carefully before posting and hiring Freelancers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
