import mongoose, { Document, Schema, Model } from "mongoose";

export type ContactSharingMode = "on_accept" | "public";
export type FreelanceJobStatus = "open" | "filled" | "closed";
export type ApplicantStatus = "pending" | "accepted" | "rejected";

export interface IFreelanceApplicant {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId | null;
  name: string;
  phone: string;
  email: string;
  note?: string;
  status: ApplicantStatus;
  createdAt: Date;
}

export interface IFreelanceJob extends Document {
  userId: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId | null;
  postedByName: string;
  venueName?: string;
  postDetails: string;
  requiresExperience: boolean;
  category?: string;
  preferredLanguage?: string;
  contactSharing: ContactSharingMode;
  contactPhone?: string;
  contactEmail?: string;
  voiceNoteDataUrl?: string;
  location?: string;
  eventDate?: string;
  status: FreelanceJobStatus;
  applicants: IFreelanceApplicant[];
  createdAt: Date;
  updatedAt: Date;
}

const FreelanceApplicantSchema = new Schema<IFreelanceApplicant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const FreelanceJobSchema = new Schema<IFreelanceJob>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    postedByName: {
      type: String,
      required: true,
      trim: true,
    },
    venueName: {
      type: String,
      trim: true,
      default: "",
    },
    postDetails: {
      type: String,
      required: true,
      trim: true,
    },
    requiresExperience: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      trim: true,
      default: "",
    },
    preferredLanguage: {
      type: String,
      trim: true,
      default: "",
    },
    contactSharing: {
      type: String,
      enum: ["on_accept", "public"],
      default: "on_accept",
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },
    contactEmail: {
      type: String,
      trim: true,
      default: "",
    },
    voiceNoteDataUrl: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    eventDate: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["open", "filled", "closed"],
      default: "open",
      index: true,
    },
    applicants: {
      type: [FreelanceApplicantSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const FreelanceJob: Model<IFreelanceJob> =
  mongoose.models.FreelanceJob ||
  mongoose.model<IFreelanceJob>("FreelanceJob", FreelanceJobSchema);
