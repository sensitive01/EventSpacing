import mongoose, { Document, Schema } from "mongoose";

export interface IFutureDateAlert extends Document {
  userId?: mongoose.Types.ObjectId | null;
  venueId?: mongoose.Types.ObjectId | null;
  eventDate: string; // YYYY-MM-DD
  flexibleDays: number;
  city: string;
  locality?: string;
  eventType?: string;
  guestCount?: number;
  maxBudget?: number;
  notifyEmail?: string;
  notifyPhone?: string;
  notes?: string;
  isActive: boolean;
  lastTriggeredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FutureDateAlertSchema = new Schema<IFutureDateAlert>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    venueId: {
      type: Schema.Types.ObjectId,
      ref: "Venue",
      default: null,
      index: true,
    },
    eventDate: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    flexibleDays: {
      type: Number,
      default: 0,
      min: 0,
      max: 30,
    },
    city: {
      type: String,
      default: "Bengaluru",
      trim: true,
    },
    locality: {
      type: String,
      trim: true,
      default: "",
    },
    eventType: {
      type: String,
      trim: true,
      default: "",
    },
    guestCount: {
      type: Number,
      min: 1,
    },
    maxBudget: {
      type: Number,
      min: 0,
    },
    notifyEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    notifyPhone: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastTriggeredAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const FutureDateAlert = mongoose.model<IFutureDateAlert>(
  "FutureDateAlert",
  FutureDateAlertSchema
);
