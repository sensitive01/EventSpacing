import mongoose, { Document, Schema } from "mongoose";

export interface IGuestContact extends Document {
  name: string;
  phone?: string;
  email?: string;
  groupName?: string;
  eventTitle?: string;
  eventDate?: string;
  venueName?: string;
  planId: mongoose.Types.ObjectId;
  addedByUserId: mongoose.Types.ObjectId;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const GuestContactSchema = new Schema<IGuestContact>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: "", index: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    groupName: { type: String, trim: true, default: "" },
    eventTitle: { type: String, trim: true, default: "" },
    eventDate: { type: String, trim: true, default: "" },
    venueName: { type: String, trim: true, default: "" },
    planId: {
      type: Schema.Types.ObjectId,
      ref: "EventFunctionPlan",
      required: true,
      index: true,
    },
    addedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    source: {
      type: String,
      default: "function_planner_group",
      trim: true,
    },
  },
  { timestamps: true }
);

export const GuestContact = mongoose.model<IGuestContact>(
  "GuestContact",
  GuestContactSchema
);
