import mongoose, { Document, Schema, Model } from "mongoose";

export interface IUpiSettings {
  upiId: string;
  payeeName: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  qrCodeUrl?: string;
  isEnabled: boolean;
}

export interface IPromoPopupSettings {
  active: boolean;
  title?: string;
  subtitle?: string;
  imageUrl: string;
  mediaType?: "image" | "gif" | "video";
  description?: string;
  targetPage?: "home" | "venues" | "marketplace" | "free-venues" | "all";
  displayType?: "popup" | "banner";
  triggerCondition?: "on_load" | "immediate" | "on_scroll";
  delaySeconds?: number;
  ctaText?: string;
  ctaUrl?: string;
}

export interface IPlatformSettings extends Document {
  key: string;
  upiSettings: IUpiSettings;
  maxFreebiesPerBooking: number;
  promoPopup?: IPromoPopupSettings;
  createdAt: Date;
  updatedAt: Date;
}

const UpiSettingsSchema = new Schema<IUpiSettings>({
  upiId: { type: String, default: "eventspacing@okhdfcbank", trim: true },
  payeeName: { type: String, default: "Event Spacing Venues Pvt Ltd", trim: true },
  bankName: { type: String, default: "HDFC Bank Ltd", trim: true },
  accountNumber: { type: String, default: "50200088192831", trim: true },
  ifscCode: { type: String, default: "HDFC0001234", trim: true },
  qrCodeUrl: { type: String, default: "" },
  isEnabled: { type: Boolean, default: true },
});

const PlatformSettingsSchema = new Schema<IPlatformSettings>(
  {
    key: { type: String, required: true, unique: true, default: "platform_config" },
    upiSettings: {
      type: UpiSettingsSchema,
      default: () => ({
        upiId: "eventspacing@okhdfcbank",
        payeeName: "Event Spacing Venues Pvt Ltd",
        bankName: "HDFC Bank Ltd",
        accountNumber: "50200088192831",
        ifscCode: "HDFC0001234",
        isEnabled: true,
      }),
    },
    maxFreebiesPerBooking: { type: Number, default: 2, min: 0, max: 10 },
    promoPopup: {
      active: { type: Boolean, default: false },
      title: { type: String, default: "", trim: true },
      subtitle: { type: String, default: "", trim: true },
      imageUrl: { type: String, default: "", trim: true },
      mediaType: { type: String, enum: ["image", "gif", "video"], default: "image" },
      description: { type: String, default: "", trim: true },
      targetPage: {
        type: String,
        enum: ["home", "venues", "marketplace", "free-venues", "all"],
        default: "home",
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
  },
  { timestamps: true }
);

export const PlatformSettings: Model<IPlatformSettings> =
  mongoose.models.PlatformSettings || mongoose.model<IPlatformSettings>("PlatformSettings", PlatformSettingsSchema);

