import mongoose, { Document, Schema, Model } from "mongoose";

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: "price_drop" | "system" | "booking";
  title: string;
  message: string;
  link?: string;
  metadata?: {
    venueId?: mongoose.Types.ObjectId;
    oldPrice?: number;
    newPrice?: number;
    dropAmount?: number;
    dropPercent?: number;
  };
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["price_drop", "system", "booking"],
      default: "price_drop",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      trim: true,
    },
    metadata: {
      venueId: { type: Schema.Types.ObjectId, ref: "Venue" },
      oldPrice: { type: Number },
      newPrice: { type: Number },
      dropAmount: { type: Number },
      dropPercent: { type: Number },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
