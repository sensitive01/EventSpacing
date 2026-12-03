"use client";

import React, { useState } from "react";
import {
  Users,
  Building2,
  Store,
  Wallet,
  Send,
  Share2,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
} from "lucide-react";
import { api } from "@/lib/api";

export interface WalletTransaction {
  id: string;
  type: "credit" | "debit";
  amount: number;
  description: string;
  category: string;
  bookingRef?: string;
  createdAt: string;
}

export interface ReferralInviteItem {
  id: string;
  referralType: "user" | "venue" | "marketplace";
  nomineeName: string;
  nomineePhone?: string;
  nomineeEmail?: string;
  businessOrVenueName?: string;
  category?: string;
  rewardAmount: number;
  status: "pending" | "joined";
  createdAt: string;
}

interface ReferralHubSectionsProps {
  referralCode: string;
  walletBalance: number;
  totalEarned: number;
  totalRedeemed: number;
  walletTransactions: WalletTransaction[];
  referralInvites: ReferralInviteItem[];
  onInviteCreated: () => Promise<void>;
  onFeedback: (fb: { type: "success" | "error"; text: string }) => void;
}

const TAB_CONFIG = {
  user: {
    id: "user" as const,
    label: "Refer a User",
    bonus: 1000,
    subtitle: "Invite friends & event hosts (+₹1,000 for you, +₹500 for them)",
    nameLabel: "Friend's Name",
    namePlaceholder: "e.g. Aarav Sharma",
    businessLabel: "",
    businessPlaceholder: "",
    categoryLabel: "",
    categoryPlaceholder: "",
  },
  venue: {
    id: "venue" as const,
    label: "Refer a Venue",
    bonus: 2000,
    subtitle: "Refer a banquet hall, resort, or farmhouse owner (+₹2,000 bonus)",
    nameLabel: "Venue Owner / Manager Name",
    namePlaceholder: "e.g. Rajesh Gowda",
    businessLabel: "Venue Name",
    businessPlaceholder: "e.g. Emerald Courtyard Resort",
    categoryLabel: "Venue Type",
    categoryPlaceholder: "e.g. Banquet Hall, Lawn, Resort",
  },
  marketplace: {
    id: "marketplace" as const,
    label: "Refer Marketplace",
    bonus: 1500,
    subtitle: "Refer a caterer, decorator, photographer, or DJ (+₹1,500 bonus)",
    nameLabel: "Vendor Contact Name",
    namePlaceholder: "e.g. Meera Nair",
    businessLabel: "Business / Studio Name",
    businessPlaceholder: "e.g. Saffron Royal Catering",
    categoryLabel: "Service Category",
    categoryPlaceholder: "e.g. Catering, Decor, Photography",
  },
};

export function ReferralHubSections({
  referralCode,
  walletBalance,
  totalEarned,
  totalRedeemed,
  walletTransactions,
  referralInvites,
  onInviteCreated,
  onFeedback,
}: ReferralHubSectionsProps) {
  const [activeTab, setActiveTab] = useState<"user" | "venue" | "marketplace">("user");
  const [nomineeName, setNomineeName] = useState("");
  const [nomineePhone, setNomineePhone] = useState("");
  const [nomineeEmail, setNomineeEmail] = useState("");
  const [businessOrVenueName, setBusinessOrVenueName] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const tabMeta = TAB_CONFIG[activeTab];

  const handleCopyInviteLink = () => {
    if (!referralCode || typeof window === "undefined") return;
    const inviteUrl = `${window.location.origin}/refer-and-earn?code=${encodeURIComponent(referralCode)}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareTabWhatsApp = () => {
    if (!referralCode) return;
    const inviteUrl = `${window.location.origin}/refer-and-earn?code=${encodeURIComponent(referralCode)}`;
    let msg = "";
    if (activeTab === "user") {
      msg = `Book luxury event venues on Event Spacing & get ₹500 bonus credits! Use my referral code ${referralCode}: ${inviteUrl}`;
    } else if (activeTab === "venue") {
      msg = `List your venue on Event Spacing & reach thousands of event hosts! Use my partner referral code ${referralCode} when registering: ${inviteUrl}`;
    } else {
      msg = `Join Event Spacing Marketplace as a service vendor (catering, decor, photo, DJ)! Use my referral code ${referralCode}: ${inviteUrl}`;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleSubmitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomineeName.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await api.referrals.invite({
        referralType: activeTab,
        nomineeName: nomineeName.trim(),
        nomineePhone: nomineePhone.trim() || undefined,
        nomineeEmail: nomineeEmail.trim() || undefined,
        businessOrVenueName: businessOrVenueName.trim() || undefined,
        category: category.trim() || undefined,
      });
      onFeedback({
        type: "success",
        text: res.message || `Invite logged! Share code ${referralCode} to claim your ₹${tabMeta.bonus} bonus.`,
      });
      setNomineeName("");
      setNomineePhone("");
      setNomineeEmail("");
      setBusinessOrVenueName("");
      setCategory("");
      await onInviteCreated();
    } catch (err: any) {
      onFeedback({
        type: "error",
        text: err?.message || "Failed to send referral invite.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderTabIcon = (id: "user" | "venue" | "marketplace") => {
    if (id === "venue") return <Building2 className="w-4 h-4" />;
    if (id === "marketplace") return <Store className="w-4 h-4" />;
    return <Users className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      {/* 1. 3-Tab Referral Program (User / Venue / Marketplace) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600">
              Multi-Program Referrals
            </span>
            <h2 className="font-serif text-xl font-bold text-gray-900">
              Refer Users, Venues &amp; Marketplace Vendors
            </h2>
          </div>
          <button
            type="button"
            onClick={handleShareTabWhatsApp}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share {tabMeta.label} on WhatsApp</span>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(["user", "venue", "marketplace"] as const).map((tabId) => {
            const cfg = TAB_CONFIG[tabId];
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                  isActive
                    ? "bg-[#380c48] text-white border-[#380c48] shadow-md"
                    : "bg-[#fbf9fc] text-gray-800 border-gray-200 hover:border-purple-300"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isActive ? "bg-white/15 text-gold-300" : "bg-purple-100 text-[#380c48]"
                    }`}
                  >
                    {renderTabIcon(tabId)}
                  </div>
                  <div>
                    <span className="text-xs font-bold block">{cfg.label}</span>
                    <span
                      className={`text-[11px] ${
                        isActive ? "text-gold-300 font-semibold" : "text-emerald-700 font-semibold"
                      }`}
                    >
                      +₹{cfg.bonus.toLocaleString("en-IN")} Bonus
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-gray-600 bg-purple-50/70 border border-purple-100 rounded-xl px-4 py-2.5">
          {tabMeta.subtitle}
        </p>

        {/* User Tab: One-Click Link/WhatsApp Share | Venue & Marketplace Tabs: Lead Form */}
        {activeTab === "user" ? (
          <div className="p-4 rounded-2xl bg-[#fbf9fc] border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-gray-700">
              <span className="font-bold text-gray-900 block">
                Share your link directly — no form needed!
              </span>
              <span className="text-[11px] text-gray-500">
                When your friend opens your link and applies code{" "}
                <strong className="font-mono text-[#380c48]">{referralCode}</strong>, you earn ₹1,000 and they get ₹500.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-gold-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? "Link Copied!" : "Copy Invite Link"}</span>
              </button>
              <button
                type="button"
                onClick={handleShareTabWhatsApp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitInvite} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                {tabMeta.nameLabel} *
              </label>
              <input
                type="text"
                required
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                placeholder={tabMeta.namePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={nomineePhone}
                onChange={(e) => setNomineePhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={nomineeEmail}
                onChange={(e) => setNomineeEmail(e.target.value)}
                placeholder="e.g. contact@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                {tabMeta.businessLabel}
              </label>
              <input
                type="text"
                value={businessOrVenueName}
                onChange={(e) => setBusinessOrVenueName(e.target.value)}
                placeholder={tabMeta.businessPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                {tabMeta.categoryLabel}
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={tabMeta.categoryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#380c48]"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#380c48] hover:bg-[#521369] text-white text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{isSubmitting ? "Sending Invite..." : `Log ${tabMeta.label} Invite`}</span>
              </button>
            </div>
          </form>
        )}

        {/* Sent Invites Tracker */}
        {referralInvites.length > 0 && (
          <div className="pt-4 border-t border-gray-100 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Tracked Invites ({referralInvites.length})
            </h3>
            <div className="divide-y divide-gray-100 text-xs">
              {referralInvites.map((inv) => (
                <div key={inv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">{inv.nomineeName}</span>
                      {inv.businessOrVenueName && (
                        <span className="text-gray-500">({inv.businessOrVenueName})</span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-[#380c48] text-[10px] font-bold uppercase">
                        {inv.referralType}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      Invited {new Date(inv.createdAt).toLocaleDateString("en-IN")}
                      {inv.category ? ` • ${inv.category}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-700">
                      +₹{inv.rewardAmount.toLocaleString("en-IN")}
                    </span>
                    {inv.status === "joined" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        Joined
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200 text-[11px]">
                        <Clock className="w-3 h-3" />
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Wallet Ledger */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              Event Spacing Wallet
            </span>
            <h3 className="font-serif text-lg font-bold text-gray-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#380c48]" />
              <span>Wallet Ledger &amp; Transactions</span>
            </h3>
          </div>
          <span className="text-[11px] text-gray-500">
            Redeemable automatically at venue booking checkout
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-[#380c48] text-white">
            <span className="text-[11px] uppercase tracking-wider text-gold-300 font-bold block">
              Available Balance
            </span>
            <span className="font-serif text-2xl font-extrabold">
              ₹{walletBalance.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
            <span className="text-[11px] uppercase tracking-wider text-emerald-700 font-bold block">
              Total Earned
            </span>
            <span className="font-serif text-2xl font-extrabold text-emerald-900">
              ₹{totalEarned.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200">
            <span className="text-[11px] uppercase tracking-wider text-purple-700 font-bold block">
              Total Redeemed
            </span>
            <span className="font-serif text-2xl font-extrabold text-purple-950">
              ₹{totalRedeemed.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {walletTransactions.length === 0 ? (
          <p className="text-xs text-gray-500 py-3">
            No wallet transactions yet. Earn credits by referring users, venues, or marketplace vendors, then redeem them on your next booking!
          </p>
        ) : (
          <div className="divide-y divide-gray-100 text-xs">
            {walletTransactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      tx.type === "credit"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-purple-50 text-[#380c48]"
                    }`}
                  >
                    {tx.type === "credit" ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-gray-900 block">{tx.description}</span>
                    <span className="text-[11px] text-gray-400">
                      {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {tx.bookingRef ? ` • Ref: ${tx.bookingRef}` : ""}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-bold text-sm shrink-0 ${
                    tx.type === "credit" ? "text-emerald-600" : "text-[#380c48]"
                  }`}
                >
                  {tx.type === "credit" ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
