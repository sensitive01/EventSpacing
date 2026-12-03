import mongoose, { Document, Schema, Model } from "mongoose";

export type SupportTicketType = "feature_request" | "bug_report" | "feedback" | "support";
export type SupportTicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type SupportTicketPriority = "low" | "medium" | "high";

export interface ISupportTicket extends Document {
  ticketRef: string;
  userId?: mongoose.Types.ObjectId;
  type: SupportTicketType;
  subject: string;
  description: string;
  category: string;
  priority: SupportTicketPriority;
  rating?: number;
  bookingRef?: string;
  pageUrl?: string;
  screenshotUrl?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  status: SupportTicketStatus;
  adminReply?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketRef: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    type: {
      type: String,
      enum: ["feature_request", "bug_report", "feedback", "support"],
      required: true,
      index: true,
    },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    rating: { type: Number, min: 1, max: 5 },
    bookingRef: { type: String, trim: true },
    pageUrl: { type: String, trim: true },
    screenshotUrl: { type: String, trim: true },
    contactName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
      index: true,
    },
    adminReply: { type: String, trim: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
