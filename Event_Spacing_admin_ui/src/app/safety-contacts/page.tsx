"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Plus, Trash2, Loader2, Phone } from "lucide-react";
import { api } from "@/lib/api";

interface SafetyContact {
  id: string;
  category: string;
  name: string;
  phone: string;
  alternatePhone?: string;
  city: string;
  locality?: string;
  notes?: string;
  isNationalDefault?: boolean;
  isActive: boolean;
  priority?: number;
}

export default function AdminSafetyContactsPage() {
  const [contacts, setContacts] = useState<SafetyContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [category, setCategory] = useState("police");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [locality, setLocality] = useState("");
  const [notes, setNotes] = useState("");

  const fetchContacts = async () => {
    setIsLoading(true);
    try {
      const res = await api.admin.getSafetyContacts();
      setContacts(res?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setIsSubmitting(true);
    try {
      await api.admin.createSafetyContact({
        category,
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim() || "All",
        locality: locality.trim(),
        notes: notes.trim(),
      });
      setName("");
      setPhone("");
      setLocality("");
      setNotes("");
      await fetchContacts();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (c: SafetyContact) => {
    await api.admin.updateSafetyContact(c.id, { isActive: !c.isActive });
    await fetchContacts();
  };

  const handleDelete = async (id: string) => {
    await api.admin.deleteSafetyContact(id);
    await fetchContacts();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-600" />
            <span>Safety &amp; Emergency Contacts</span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage Police, Ambulance, Fire Service, and city/locality emergency helplines shown to hosts, guests, and venue visitors.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
          >
            <option value="police">Police</option>
            <option value="ambulance">Ambulance</option>
            <option value="fire">Fire Service</option>
            <option value="hospital">Hospital</option>
            <option value="women_helpline">Women Helpline</option>
            <option value="disaster">Emergency / Disaster</option>
            <option value="security">Security</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Contact Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Indiranagar Police"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Phone Number *
          </label>
          <input
            type="text"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 100 or 080-..."
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            City
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="All or Bengaluru"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Notes
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="24x7 Control Room"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#380c48] text-white text-sm font-semibold hover:bg-[#4e1463] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>Add Contact</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-8 flex items-center justify-center gap-2 text-sm text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading safety contacts...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">City / Scope</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {contacts.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/70">
                    <td className="py-3 px-4 font-semibold uppercase text-xs text-gray-700">
                      {c.category.replace("_", " ")}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900">{c.name}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {c.phone}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {c.city || "All"}
                      {c.locality ? ` • ${c.locality}` : ""}
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs">{c.notes || "—"}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {c.isActive ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50"
                        title="Delete contact"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
