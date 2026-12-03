import mongoose, { Document, Schema } from "mongoose";

export interface IReferralInvite extends Document {
  referrerId: mongoose.Types.ObjectId;
  referralCode: string;
  referralType: "user" | "venue" | "marketplace";
  nomineeName: string;
  nomineePhone?: string;
  nomineeEmail?: string;
  businessOrVenueName?: string;
  category?: string;
  rewardAmount: number;
  status: "pending" | "joined";
  joinedUserId?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReferralInviteSchema = new Schema<IReferralInvite>(
  {
    referrerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    referralCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    referralType: {
      type: String,
      enum: ["user", "venue", "marketplace"],
      required: true,
      default: "user",
    },
    nomineeName: {
      type: String,
      required: true,
      trim: true,
    },
    nomineePhone: {
      type: String,
      trim: true,
    },
    nomineeEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    businessOrVenueName: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
    },
    rewardAmount: {
      type: Number,
      required: true,
      default: 1000,
    },
    status: {
      type: String,
      enum: ["pending", "joined"],
      default: "pending",
    },
    joinedUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "referral_invites",
  }
);

export const ReferralInvite =
  mongoose.models.ReferralInvite ||
  mongoose.model<IReferralInvite>("ReferralInvite", ReferralInviteSchema);
