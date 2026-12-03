"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Gift, Plus, Trash2, CheckCircle2, X, Loader2, Save } from "lucide-react";
import { api } from "@/lib/api";

export interface FreebieItem {
  id: string;
  _id?: string;
  title: string;
  description: string;
  category: string;
  estimatedValue: number;
  minBookingAmount: number;
  isActive: boolean;
}

export function FreebiesManagerTab() {
  const [freebies, setFreebies] = useState<FreebieItem[]>([]);
  const [maxLimit, setMaxLimit] = useState<number>(2);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingLimit, setIsSavingLimit] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Event Perk");
  const [estimatedValue, setEstimatedValue] = useState("1500");
  const [minBookingAmount, setMinBookingAmount] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadFreebies = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: any = await api.freebies.getAll();
      if (res?.success) {
        setFreebies(res.data || []);
        if (typeof res.maxFreebiesPerBooking === "number") {
          setMaxLimit(res.maxFreebiesPerBooking);
        }
      }
    } catch (err) {
      console.error("Failed to load freebies:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFreebies();
  }, [loadFreebies]);

  const handleSaveLimit = async () => {
    setIsSavingLimit(true);
    try {
      await api.freebies.updateLimit(maxLimit);
    } catch (err) {
      console.error("Failed to update limit:", err);
    } finally {
      setIsSavingLimit(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory("Event Perk");
    setEstimatedValue("1500");
    setMinBookingAmount("0");
    setIsModalOpen(true);
  };

  const openEditModal = (item: FreebieItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description || "");
    setCategory(item.category || "Event Perk");
    setEstimatedValue(String(item.estimatedValue || 0));
    setMinBookingAmount(String(item.minBookingAmount || 0));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        estimatedValue: Number(estimatedValue) || 0,
        minBookingAmount: Number(minBookingAmount) || 0,
      };
      if (editingId) {
        await api.freebies.update(editingId, payload);
      } else {
        await api.freebies.create({ ...payload, isActive: true });
      }
      setIsModalOpen(false);
      await loadFreebies();
    } catch (err) {
      console.error("Failed to save freebie:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (item: FreebieItem) => {
    try {
      await api.freebies.update(item.id, { isActive: !item.isActive });
      setFreebies((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, isActive: !f.isActive } : f))
      );
    } catch (err) {
      console.error("Failed to toggle freebie:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.freebies.remove(id);
      setFreebies((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      console.error("Failed to delete freebie:", err);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Selection Limit + Add CTA */}
      <div className="p-4 rounded-2xl bg-[#14061d] border border-brand-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2 text-gold-300 font-bold">
            <Gift className="w-4 h-4" />
            <span>Max Freebies Pickable Per Venue Booking:</span>
          </div>
          <input
            type="number"
            min={0}
            max={10}
            value={maxLimit}
            onChange={(e) => setMaxLimit(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
            className="w-20 px-3 py-1.5 rounded-xl bg-brand-950 border border-brand-800 text-white font-bold text-center focus:outline-none focus:border-gold-500"
          />
          <button
            type="button"
            onClick={handleSaveLimit}
            disabled={isSavingLimit}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-900 hover:bg-brand-800 border border-brand-700 text-white font-bold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-gold-400" />
            <span>{isSavingLimit ? "Saving..." : "Save Limit"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 hover:from-amber-600 hover:to-gold-600 text-brand-950 font-bold text-xs shadow-md cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Freebie Item</span>
        </button>
      </div>

      {/* Freebies Table */}
      <div className="bg-[#14061d] rounded-3xl border border-brand-900/60 shadow-soft overflow-hidden">
        {isLoading ? (
          <div className="py-12 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
            <span>Loading Event Spacing Freebies...</span>
          </div>
        ) : freebies.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs space-y-2">
            <Gift className="w-7 h-7 text-gold-400 mx-auto opacity-80" />
            <p>No freebies added yet. Add complimentary items for customers booking venues.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-brand-900/60 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-brand-950/40">
                <th className="py-3 px-4">Freebie Item</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Est. Value</th>
                <th className="py-3 px-4">Min Booking</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-900/40 text-xs">
              {freebies.map((item) => (
                <tr key={item.id} className="hover:bg-brand-950/50 transition-colors">
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-white block">{item.title}</span>
                    {item.description && (
                      <span className="text-[11px] text-gray-400">{item.description}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-brand-900/60 text-gray-300 text-[10px] border border-brand-800">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gold-400 font-semibold">
                    {item.estimatedValue > 0 ? `₹${item.estimatedValue.toLocaleString("en-IN")}` : "Complimentary"}
                  </td>
                  <td className="py-3.5 px-4 text-gray-300">
                    {item.minBookingAmount > 0
                      ? `₹${item.minBookingAmount.toLocaleString("en-IN")}+`
                      : "All Bookings"}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                        item.isActive
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-gray-800 text-gray-500 border border-gray-700"
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.isActive ? "Active" : "Paused"}</span>
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="px-2.5 py-1 rounded-lg bg-brand-900 hover:bg-brand-800 text-gray-200 text-[11px] font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer inline-flex align-middle"
                      title="Delete Freebie"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-md w-full bg-[#14061d] rounded-3xl p-6 border border-brand-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-white">
                {editingId ? "Edit Freebie" : "Add Event Spacing Freebie"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-300 font-bold mb-1">Freebie Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Digital Event Invite & QR Pass"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-bold mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Custom shareable schedule & QR entry for guests"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-bold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
                  >
                    <option value="Event Perk">Event Perk</option>
                    <option value="Digital">Digital</option>
                    <option value="Decor">Decor</option>
                    <option value="Audio/Visual">Audio/Visual</option>
                    <option value="Hospitality">Hospitality</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 font-bold mb-1">Est. Value (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 font-bold mb-1">Min Booking Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={minBookingAmount}
                  onChange={(e) => setMinBookingAmount(e.target.value)}
                  placeholder="0 for all venue bookings"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-brand-950 border border-brand-800 text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-brand-800 text-gray-300 hover:bg-brand-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-500 text-brand-950 font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingId ? "Update Freebie" : "Save Freebie"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
