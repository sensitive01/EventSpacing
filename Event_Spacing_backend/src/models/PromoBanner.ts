import mongoose, { Document, Schema, Model } from "mongoose";

export interface IPromoBanner extends Document {
  active: boolean;
  title: string;
  subtitle?: string;
  imageUrl: string;
  mediaType: "image" | "gif" | "video";
  description?: string;
  targetPage: "home" | "venues" | "marketplace" | "free-venues" | "all";
  displayType: "popup" | "banner";
  triggerCondition: "on_load" | "immediate" | "on_scroll";
  delaySeconds: number;
  ctaText: string;
  ctaUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const PromoBannerSchema = new Schema<IPromoBanner>(
  {
    active: { type: Boolean, default: true, index: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "", trim: true },
    imageUrl: { type: String, required: true, trim: true },
    mediaType: { type: String, enum: ["image", "gif", "video"], default: "image" },
    description: { type: String, default: "", trim: true },
    targetPage: {
      type: String,
      enum: ["home", "venues", "marketplace", "free-venues", "all"],
      default: "home",
      index: true,
    },
    displayType: { type: String, enum: ["popup", "banner"], default: "popup" },
    triggerCondition: {
      type: String,
      enum: ["on_load", "immediate", "on_scroll"],
      default: "on_load",
    },
    delaySeconds: { type: Number, default: 3, min: 0, max: 60 },
    ctaText: { type: String, default: "Explore Venues", trim: true },
    ctaUrl: { type: String, default: "/venues", trim: true },
  },
  { timestamps: true }
);

export const PromoBanner: Model<IPromoBanner> =
  mongoose.models.PromoBanner ||
  mongoose.model<IPromoBanner>("PromoBanner", PromoBannerSchema);
