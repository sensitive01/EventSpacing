"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Trash2,
  Users,
  CheckCircle2,
  Loader2,
  ArrowRight,
  X,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";

interface FinanceSplitTabProps {
  bookingId: string;
  eventTitle: string;
  eventDate: string;
}

export const FinanceSplitTab: React.FC<FinanceSplitTabProps> = ({
  bookingId,
  eventTitle,
  eventDate,
}) => {
  const [summary, setSummary] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Inline budget editing
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState("200000");

  // Add person inline
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [memberPhone, setMemberPhone] = useState("");

  // Add Expense Modal
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expCostType, setExpCostType] = useState<"fixed" | "variable">("fixed");
  const [expUnitPrice, setExpUnitPrice] = useState("");
  const [expQty, setExpQty] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expStatus, setExpStatus] = useState<"pending" | "completed" | "cancelled">("completed");
  const [expShared, setExpShared] = useState(true);
  const [expPaidBy, setExpPaidBy] = useState("");
  const [expSplitMemberIds, setExpSplitMemberIds] = useState<string[]>([]);

  // Simple status filter
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "completed" | "cancelled">("all");

  const loadFinancePlan = useCallback(async () => {
    if (!bookingId) return;
    setIsLoading(true);
    setErr("");
    try {
      const listRes = await api.financePlans.getMyPlans(bookingId);
      const list = Array.isArray(listRes?.data) ? listRes.data : [];
      let planId = list[0]?.id;

      if (!planId) {
        const createdRes = await api.financePlans.create({
          bookingId,
          title: eventTitle || "Event Finance Plan",
          eventDate,
          totalBudget: 200000,
        });
        planId = createdRes?.data?.id;
      }

      if (planId) {
        const sumRes = await api.financePlans.getSummary(planId);
        const data = sumRes?.data || null;
        setSummary(data);
        setBudgetInput(String(data?.plan?.totalBudget || 0));
        const members = data?.plan?.members || [];
        if (members.length > 0) {
          setExpPaidBy((prev) => prev || members[0].id);
          setExpSplitMemberIds(members.map((m: any) => m.id));
        }
      }
    } catch (e: any) {
      setErr(e?.message || "Could not load finance plan.");
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, eventTitle, eventDate]);

  useEffect(() => {
    loadFinancePlan();
  }, [loadFinancePlan]);

  const notify = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3000);
  };

  const refreshSummary = async (planId: string) => {
    const sumRes = await api.financePlans.getSummary(planId);
    const data = sumRes?.data || null;
    setSummary(data);
    const members = data?.plan?.members || [];
    setExpSplitMemberIds(members.map((m: any) => m.id));
  };

  const handleSaveBudget = async () => {
    if (!summary?.plan?.id) return;
    setIsSaving(true);
    try {
      await api.financePlans.update(summary.plan.id, {
        totalBudget: Number(budgetInput) || 0,
      });
      await refreshSummary(summary.plan.id);
      setIsEditingBudget(false);
      notify("Budget updated!");
    } catch {
      setErr("Failed to update budget.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary?.plan?.id || !memberName.trim()) return;
    setIsSaving(true);
    try {
      await api.financePlans.addMember(summary.plan.id, {
        name: memberName.trim(),
        phone: memberPhone.trim(),
      });
      setMemberName("");
      setMemberPhone("");
      setShowAddPerson(false);
      await refreshSummary(summary.plan.id);
      notify("Person added to split!");
    } catch {
      setErr("Failed to add person.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!summary?.plan?.id) return;
    try {
      await api.financePlans.removeMember(summary.plan.id, memberId);
      await refreshSummary(summary.plan.id);
    } catch (e: any) {
      setErr(e?.message || "Could not remove person.");
    }
  };

  const openExpenseModal = () => {
    const members = summary?.plan?.members || [];
    setExpTitle("");
    setExpCostType("fixed");
    setExpUnitPrice("");
    setExpQty("");
    setExpAmount("");
    setExpStatus("completed");
    setExpShared(members.length > 1);
    if (members[0]?.id) setExpPaidBy(members[0].id);
    setExpSplitMemberIds(members.map((m: any) => m.id));
    setIsExpenseModalOpen(true);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary?.plan?.id || !expTitle.trim()) return;
    setIsSaving(true);
    setErr("");
    try {
      const computedVar =
        expCostType === "variable" && expUnitPrice && expQty
          ? Number(expUnitPrice) * Number(expQty)
          : undefined;
      const finalAmt = Number(expAmount || computedVar || 0);

      await api.financePlans.addExpense(summary.plan.id, {
        title: expTitle.trim(),
        costType: expCostType,
        unitPrice: expCostType === "variable" && expUnitPrice ? Number(expUnitPrice) : undefined,
        quantity: expCostType === "variable" && expQty ? Number(expQty) : undefined,
        actualAmount: finalAmt,
        estimatedAmount: finalAmt,
        status: expStatus,
        isShared: expShared,
        paidByMemberId: expShared ? expPaidBy || summary.plan.members[0]?.id : undefined,
        splitType: "equal",
        participants: expShared
          ? expSplitMemberIds.map((memberId) => ({ memberId }))
          : [],
      });

      setIsExpenseModalOpen(false);
      await refreshSummary(summary.plan.id);
      notify("Expense added!");
    } catch (e: any) {
      setErr(e?.message || "Failed to add expense.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (
    expenseId: string,
    status: "pending" | "completed" | "cancelled"
  ) => {
    if (!summary?.plan?.id) return;
    try {
      await api.financePlans.updateExpenseStatus(summary.plan.id, expenseId, status);
      await refreshSummary(summary.plan.id);
    } catch {
      setErr("Could not update expense status.");
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!summary?.plan?.id) return;
    try {
      await api.financePlans.deleteExpense(summary.plan.id, expenseId);
      await refreshSummary(summary.plan.id);
    } catch {
      setErr("Could not delete expense.");
    }
  };

  const handleSettleDebt = async (debt: any) => {
    if (!summary?.plan?.id) return;
    setIsSaving(true);
    try {
      await api.financePlans.settle(summary.plan.id, {
        fromMemberId: debt.fromMemberId,
        toMemberId: debt.toMemberId,
        amount: debt.amount,
        paymentMethod: "upi",
      });
      await refreshSummary(summary.plan.id);
      notify(`Settled ₹${debt.amount.toLocaleString("en-IN")} (${debt.fromName} → ${debt.toName})`);
    } catch {
      setErr("Could not record settlement.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 flex items-center justify-center gap-2 text-xs text-brand-900">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading Event Split...</span>
      </div>
    );
  }

  if (!summary) return null;

  const { plan, totals, simplifiedDebts = [], expenses = [] } = summary;
  const membersMap = new Map<string, string>(
    (plan.members || []).map((m: any) => [m.id, m.name])
  );

  const filteredExpenses = expenses.filter((e: any) => {
    if (filterStatus !== "all" && e.status !== filterStatus) return false;
    return true;
  });

  const budget = Number(totals.totalBudget || 0);
  const spent = Number(totals.completedTotal || 0);
  const spendPct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

  const computedVarPreview =
    expCostType === "variable" && expUnitPrice && expQty
      ? Number(expUnitPrice) * Number(expQty)
      : null;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {err}
        </div>
      )}

      {/* 1. Clean Summary Header Card */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Event Budget &amp; Split
              </span>
              {!isEditingBudget ? (
                <button
                  type="button"
                  onClick={() => setIsEditingBudget(true)}
                  className="text-[11px] font-semibold text-brand-800 hover:underline"
                >
                  Edit Budget (₹{budget.toLocaleString("en-IN")})
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <input
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-28 text-xs font-bold px-2 py-1 rounded-lg border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={handleSaveBudget}
                    className="px-2.5 py-1 rounded-lg bg-brand-800 text-white text-[11px] font-bold"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingBudget(false)}
                    className="text-[11px] text-gray-500"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-3 mt-1">
              <span className="font-serif text-2xl sm:text-3xl font-bold text-brand-950">
                ₹{spent.toLocaleString("en-IN")}
              </span>
              <span className="text-xs text-gray-500">
                spent of ₹{budget.toLocaleString("en-IN")} •{" "}
                <strong className="text-amber-700">
                  ₹{(totals.pendingTotal || 0).toLocaleString("en-IN")} pending
                </strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openExpenseModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>

        {/* Single clean progress bar + Fixed/Variable breakdown */}
        <div className="space-y-1.5">
          <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${spendPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between text-[11px] text-gray-500">
            <span>
              Fixed: <strong>₹{(totals.fixedTotal || 0).toLocaleString("en-IN")}</strong> • Variable:{" "}
              <strong>₹{(totals.variableTotal || 0).toLocaleString("en-IN")}</strong>
            </span>
            <span>Remaining: ₹{(totals.remainingBudget || 0).toLocaleString("en-IN")}</span>
          </div>
        </div>

        {/* People in Split (Compact Chips) */}
        <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-gray-700 inline-flex items-center gap-1 mr-1">
            <Users className="w-3.5 h-3.5 text-brand-700" />
            <span>People:</span>
          </span>
          {(plan.members || []).map((m: any) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-brand-950 text-xs font-semibold border border-purple-100"
            >
              <span>{m.name}</span>
              {m.role !== "owner" && (
                <button
                  type="button"
                  onClick={() => handleRemoveMember(m.id)}
                  className="text-rose-500 hover:text-rose-700 font-bold"
                  title="Remove person"
                >
                  ×
                </button>
              )}
            </span>
          ))}

          {!showAddPerson ? (
            <button
              type="button"
              onClick={() => setShowAddPerson(true)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-dashed border-gray-300 hover:border-brand-700 text-xs font-semibold text-gray-600 hover:text-brand-900"
            >
              <Plus className="w-3 h-3" />
              <span>Add Person</span>
            </button>
          ) : (
            <form onSubmit={handleAddMember} className="inline-flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                required
                placeholder="Name"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-28 text-xs px-2.5 py-1 rounded-full border border-gray-300"
              />
              <input
                type="tel"
                placeholder="Phone (opt)"
                value={memberPhone}
                onChange={(e) => setMemberPhone(e.target.value)}
                className="w-28 text-xs px-2.5 py-1 rounded-full border border-gray-300"
              />
              <button
                type="submit"
                disabled={isSaving}
                className="px-3 py-1 rounded-full bg-brand-800 text-white text-xs font-bold"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowAddPerson(false)}
                className="text-xs text-gray-500 px-1"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 2. GPay-Style "Who Owes Whom" Strip */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-soft">
        {simplifiedDebts.length === 0 ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span>All settled up! No pending split balances.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Pending Settlements
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {simplifiedDebts.map((debt: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2"
                >
                  <div className="text-xs">
                    <span className="font-bold text-gray-900">{debt.fromName}</span>{" "}
                    <span className="text-gray-500">owes</span>{" "}
                    <span className="font-bold text-gray-900">{debt.toName}</span>
                    <div className="text-base font-extrabold text-brand-950">
                      ₹{debt.amount.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSettleDebt(debt)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                  >
                    Settle Up
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Simple Expense Feed */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-base font-bold text-brand-950 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-brand-700" />
            <span>Expenses ({filteredExpenses.length})</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "pending", "completed", "cancelled"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize border ${
                  filterStatus === st
                    ? "bg-brand-800 text-white border-brand-800"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500">
            No expenses yet. Click <strong>+ Add Expense</strong> to get started.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredExpenses.map((exp: any) => {
              const splitCount = exp.splits?.length || 0;
              const perPerson =
                exp.isShared && splitCount > 0 ? Math.round((exp.actualAmount || 0) / splitCount) : 0;

              return (
                <div
                  key={exp.id}
                  className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    exp.status === "cancelled"
                      ? "bg-gray-50 border-gray-200 opacity-65"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          exp.status === "cancelled" ? "line-through text-gray-500" : "text-gray-900"
                        }`}
                      >
                        {exp.title}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-brand-900 text-[10px] font-bold uppercase">
                        {exp.costType}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {exp.isShared ? (
                        <>
                          Paid by <strong>{membersMap.get(exp.paidByMemberId) || "Host"}</strong> • Split
                          among {splitCount} (₹{perPerson.toLocaleString("en-IN")}/person)
                        </>
                      ) : (
                        "Personal expense"
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-base font-extrabold text-brand-950">
                      ₹{(exp.actualAmount || 0).toLocaleString("en-IN")}
                    </span>
                    <select
                      value={exp.status}
                      onChange={(e) => handleStatusChange(exp.id, e.target.value as any)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        exp.status === "completed"
                          ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                          : exp.status === "cancelled"
                          ? "bg-rose-100 text-rose-800 border-rose-300"
                          : "bg-amber-100 text-amber-900 border-amber-300"
                      }`}
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Delete expense"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Simple GPay-Style Add Expense Modal */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative space-y-4">
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-lg font-bold text-brand-950">Add Expense</h3>

            <form onSubmit={handleAddExpense} className="space-y-4">
              {/* Big Amount */}
              <div className="text-center py-2">
                <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  required={!computedVarPreview}
                  placeholder={computedVarPreview ? `${computedVarPreview}` : "0"}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="w-44 text-center text-3xl font-extrabold text-brand-950 border-b-2 border-brand-800 pb-1 focus:outline-none"
                />
              </div>

              {/* For what */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  What is this for? *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Catering, Stage Decor, DJ"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>

              {/* Fixed vs Variable */}
              <div className="grid grid-cols-2 gap-2">
                {(["fixed", "variable"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setExpCostType(t)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border ${
                      expCostType === t
                        ? "bg-brand-800 text-white border-brand-800"
                        : "bg-gray-50 text-gray-700 border-gray-200"
                    }`}
                  >
                    {t} Cost
                  </button>
                ))}
              </div>

              {expCostType === "variable" && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Rate / unit (₹)"
                    value={expUnitPrice}
                    onChange={(e) => setExpUnitPrice(e.target.value)}
                    className="text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Guests / Qty"
                    value={expQty}
                    onChange={(e) => setExpQty(e.target.value)}
                    className="text-xs px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>
              )}

              {/* Split Toggle & Paid By */}
              <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-gray-800 cursor-pointer">
                  <span>Split equally with group</span>
                  <input
                    type="checkbox"
                    checked={expShared}
                    onChange={(e) => setExpShared(e.target.checked)}
                    className="accent-brand-800 w-4 h-4"
                  />
                </label>

                {expShared && (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                        Paid by
                      </label>
                      <select
                        value={expPaidBy}
                        onChange={(e) => setExpPaidBy(e.target.value)}
                        className="w-full text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-white"
                      >
                        {(plan.members || []).map((m: any) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <span className="block text-[11px] font-semibold text-gray-500">
                        Split with
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(plan.members || []).map((m: any) => {
                          const checked = expSplitMemberIds.includes(m.id);
                          return (
                            <label
                              key={m.id}
                              className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-800 cursor-pointer hover:bg-purple-50/50"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setExpSplitMemberIds((prev) =>
                                    checked
                                      ? prev.filter((id) => id !== m.id)
                                      : [...prev, m.id]
                                  )
                                }
                                className="w-4 h-4 accent-brand-800 rounded"
                              />
                              <span className="truncate">{m.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Status */}
              <div className="grid grid-cols-3 gap-2">
                {(["pending", "completed", "cancelled"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setExpStatus(st)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border ${
                      expStatus === st
                        ? st === "completed"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : st === "cancelled"
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-amber-500 text-brand-950 border-amber-500"
                        : "bg-gray-50 text-gray-700 border-gray-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
              >
                <span>{isSaving ? "Saving..." : "Save Expense"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
