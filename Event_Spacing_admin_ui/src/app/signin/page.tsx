"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  Building2,
  CreditCard,
  Settings,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function AdminSignInPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter your admin email address and password.");
      return;
    }

    setIsLoading(true);
    try {
      // 1. Try backend /auth/login for any admin user in MongoDB
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: trimmedEmail, password }),
      }).catch(() => null);

      if (res && res.ok) {
        const json = await res.json();
        const user = json?.data?.user;
        const token = json?.data?.token;
        if (user && user.role === "admin" && token) {
          localStorage.setItem("es_admin_token", token);
          localStorage.setItem(
            "es_admin_session",
            JSON.stringify({
              email: user.email || trimmedEmail,
              name: user.name || "Admin",
              role: "admin",
              rememberMe,
              loggedInAt: Date.now(),
            })
          );
          setAuthSuccess(true);
          setTimeout(() => router.replace("/"), 600);
          return;
        }
        if (user && user.role !== "admin") {
          setErrorMessage("This account does not have admin access.");
          setIsLoading(false);
          return;
        }
      }

      // 2. Fallback check for configured executive admin credentials
      const isValidFallback =
        (trimmedEmail === "admin@eventspacing.com" && password === "Admin@2026") ||
        (trimmedEmail === "devika.sen@eventspacing.internal" &&
          password === "OpsGovernance2026#Secure");

      if (isValidFallback) {
        localStorage.setItem(
          "es_admin_session",
          JSON.stringify({
            email: trimmedEmail,
            name: "Admin",
            role: "admin",
            rememberMe,
            loggedInAt: Date.now(),
          })
        );
        setAuthSuccess(true);
        setTimeout(() => router.replace("/"), 600);
        return;
      }

      setErrorMessage("Invalid email address or password.");
    } catch {
      setErrorMessage("Unable to sign in. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0413] text-gray-100 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full mb-4 flex items-center justify-between text-xs text-gray-400">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-400 to-gold-600 flex items-center justify-center text-brand-950 font-bold shadow-xs">
            <ShieldAlert className="w-4 h-4 text-brand-950" />
          </div>
          <span className="font-serif text-sm font-bold text-white">Event Spacing</span>
          <span className="text-[11px] font-sans font-medium text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
            Admin Portal
          </span>
        </Link>
      </div>

      <div className="max-w-5xl mx-auto w-full bg-[#14061d] rounded-3xl shadow-2xl overflow-hidden border border-brand-900/60 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Info Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative bg-gradient-to-br from-[#1b0827] via-[#11041a] to-[#08020d] text-white p-10 flex-col justify-between overflow-hidden border-r border-brand-900/50">
          <div className="relative z-10 space-y-6">
            <div className="space-y-2">
              <h2 className="font-serif text-3xl font-bold leading-tight text-white">
                Event Spacing <br />
                Admin Panel
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                Manage venues, vendor approvals, bookings, guest contacts, and safety contacts in one place.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5 bg-white/5 p-3.5 rounded-2xl border border-white/10">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-white">
                    Venue &amp; Partner Approvals
                  </h4>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                    Review and approve new venue listings and vendor partner accounts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/5 p-3.5 rounded-2xl border border-white/10">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-white">
                    Bookings &amp; Payments
                  </h4>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                    Track customer bookings, payment confirmations, and platform revenue.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/5 p-3.5 rounded-2xl border border-white/10">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 shrink-0">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-white">
                    Platform Settings
                  </h4>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                    Manage event categories, safety contacts, and support tickets.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-500 relative z-10">
            &copy; {new Date().getFullYear()} Event Spacing
          </p>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 md:p-12 flex flex-col justify-center bg-[#180823]">
          <div className="space-y-1.5 mb-7">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
              Admin Sign In
            </h1>
            <p className="text-xs text-gray-400">
              Sign in with your administrator email address and password.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {authSuccess ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-white">Signed In</h3>
              <p className="text-xs text-gray-400">
                Opening Admin Dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Email Address <span className="text-rose-400">*</span>
                </label>
                <div className="relative flex items-center rounded-xl border border-brand-800/80 bg-[#100418] focus-within:border-amber-400 transition-all">
                  <Mail className="w-4 h-4 text-gray-500 ml-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@eventspacing.com"
                    className="w-full py-3 px-3 text-sm bg-transparent border-none outline-none text-white placeholder-gray-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Password <span className="text-rose-400">*</span>
                </label>
                <div className="relative flex items-center rounded-xl border border-brand-800/80 bg-[#100418] focus-within:border-amber-400 transition-all">
                  <Lock className="w-4 h-4 text-gray-500 ml-3.5" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full py-3 px-3 text-sm bg-transparent border-none outline-none text-white placeholder-gray-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="pr-3.5 text-gray-400 hover:text-gray-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 accent-amber-500"
                />
                <span>Keep me signed in</span>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 hover:from-amber-600 hover:to-gold-600 text-brand-950 font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <span>Signing in...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
