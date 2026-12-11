import mongoose, { Document, Schema } from "mongoose";

export type SafetyContactCategory =
  | "police"
  | "ambulance"
  | "fire"
  | "women_helpline"
  | "hospital"
  | "disaster"
  | "security"
  | "other";

export interface ISafetyContact extends Document {
  category: SafetyContactCategory;
  name: string;
  phone: string;
  alternatePhone?: string;
  city: string;
  locality?: string;
  address?: string;
  notes?: string;
  isNationalDefault: boolean;
  isActive: boolean;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
}

const SafetyContactSchema = new Schema<ISafetyContact>(
  {
    category: {
      type: String,
      enum: [
        "police",
        "ambulance",
        "fire",
        "women_helpline",
        "hospital",
        "disaster",
        "security",
        "other",
      ],
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "All", index: true },
    locality: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    isNationalDefault: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 10 },
  },
  { timestamps: true }
);

SafetyContactSchema.index({ city: 1, locality: 1, isActive: 1, priority: 1 });

export const SafetyContact = mongoose.model<ISafetyContact>(
  "SafetyContact",
  SafetyContactSchema
);
