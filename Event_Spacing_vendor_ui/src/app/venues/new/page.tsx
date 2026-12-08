"use client";

import React, { useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Sparkles, RotateCcw, Loader2, Save, CheckCircle2 } from "lucide-react";
import {
  VenueWizardProvider,
  useVenueWizard,
} from "@/context/VenueWizardContext";
import { StepperHeader } from "@/components/wizard/StepperHeader";
import { WizardSidebarLeft } from "@/components/wizard/WizardSidebarLeft";
import { WizardSidebarRight } from "@/components/wizard/WizardSidebarRight";
import { Step1BasicInfo } from "@/components/wizard/Step1BasicInfo";
import { Step2Location } from "@/components/wizard/Step2Location";
import { Step3Amenities } from "@/components/wizard/Step3Amenities";
import { Step4Pricing } from "@/components/wizard/Step4Pricing";
import { Step5Media } from "@/components/wizard/Step5Media";
import { Step6Review } from "@/components/wizard/Step6Review";

const WizardFormSwitcher: React.FC = () => {
  const { state } = useVenueWizard();
  const { currentStep } = state;

  switch (currentStep) {
    case 1:
      return <Step1BasicInfo />;
    case 2:
      return <Step2Location />;
    case 3:
      return <Step3Amenities />;
    case 4:
      return <Step4Pricing />;
    case 5:
      return <Step5Media />;
    case 6:
      return <Step6Review />;
    default:
      return <Step1BasicInfo />;
  }
};

const WizardWorkspace: React.FC = () => {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const {
    state,
    isLoadingEdit,
    isSavingEdit,
    saveEditMessage,
    loadVenueForEdit,
    saveEditedVenue,
    fillSampleData,
    resetWizard,
  } = useVenueWizard();

  useEffect(() => {
    if (editId && state.editingVenueId !== editId) {
      loadVenueForEdit(editId);
    }
  }, [editId, state.editingVenueId, loadVenueForEdit]);

  return (
    <div className="w-full pb-20 space-y-6">
      {isLoadingEdit && (
        <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 text-brand-900 text-xs font-semibold flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading venue details for editing...</span>
        </div>
      )}
      {/* Top back navigation & helper controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/venues"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Venues</span>
        </Link>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {state.editingVenueId ? (
            <button
              type="button"
              disabled={isSavingEdit}
              onClick={saveEditedVenue}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              {isSavingEdit ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{isSavingEdit ? "Saving..." : "Save Changes"}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={fillSampleData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-50 hover:bg-gold-100 text-gold-900 border border-gold-300 text-xs font-bold transition-all shadow-xs"
                title="Populate realistic test data across all 6 steps"
              >
                <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                <span>Quick Fill Sample</span>
              </button>

              <button
                type="button"
                onClick={resetWizard}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-100 text-xs font-medium transition-colors"
                title="Clear all fields and draft"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {saveEditMessage && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveEditMessage}</span>
        </div>
      )}

      {/* 1. Header Banner & Progress Stepper */}
      <StepperHeader />

      {/* 2. 3-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
        {/* Left Rail: Value Props & Verification Checklist (3 cols) */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <WizardSidebarLeft />
        </div>

        {/* Center Main Form Step (6 cols) */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <WizardFormSwitcher />
        </div>

        {/* Right Rail: Tips & Live Marketplace Card Preview (3 cols) */}
        <div className="lg:col-span-3 order-3">
          <WizardSidebarRight />
        </div>
      </div>
    </div>
  );
};

export default function NewVenueWizardPage() {
  return (
    <VenueWizardProvider>
      <Suspense fallback={<div className="p-8 text-center text-xs text-gray-500">Loading wizard...</div>}>
        <WizardWorkspace />
      </Suspense>
    </VenueWizardProvider>
  );
}
