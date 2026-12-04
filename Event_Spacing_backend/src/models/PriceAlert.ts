import mongoose, { Document, Schema, Model } from "mongoose";

export interface IPriceAlert extends Document {
  userId: mongoose.Types.ObjectId;
  venueId: mongoose.Types.ObjectId;
  baselinePrice: number;
  alertMode: "any_drop" | "target_price";
  targetPrice?: number;
  notifyEmail?: string;
  notifyPhone?: string;
  durationDays: number;
  expiresAt?: Date | null;
  note?: string;
  isActive: boolean;
  lastNotifiedPrice?: number;
  lastNotifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PriceAlertSchema = new Schema<IPriceAlert>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    venueId: {
      type: Schema.Types.ObjectId,
      ref: "Venue",
      required: true,
      index: true,
    },
    baselinePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    alertMode: {
      type: String,
      enum: ["any_drop", "target_price"],
      default: "any_drop",
    },
    targetPrice: {
      type: Number,
      min: 0,
    },
    notifyEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    notifyPhone: {
      type: String,
      trim: true,
    },
    durationDays: {
      type: Number,
      default: 30,
      min: 0,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    note: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastNotifiedPrice: {
      type: Number,
    },
    lastNotifiedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

PriceAlertSchema.index({ userId: 1, venueId: 1 }, { unique: true });

export const PriceAlert: Model<IPriceAlert> =
  mongoose.models.PriceAlert || mongoose.model<IPriceAlert>("PriceAlert", PriceAlertSchema);
