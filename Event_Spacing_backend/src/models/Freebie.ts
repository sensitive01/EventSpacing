import mongoose, { Document, Schema, Model } from "mongoose";

export interface IFreebie extends Document {
  title: string;
  description: string;
  category: string;
  estimatedValue: number;
  minBookingAmount: number;
  applicableEventTypes: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const FreebieSchema = new Schema<IFreebie>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    category: { type: String, default: "Event Perk", trim: true },
    estimatedValue: { type: Number, default: 0, min: 0 },
    minBookingAmount: { type: Number, default: 0, min: 0 },
    applicableEventTypes: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Freebie: Model<IFreebie> =
  mongoose.models.Freebie || mongoose.model<IFreebie>("Freebie", FreebieSchema);
