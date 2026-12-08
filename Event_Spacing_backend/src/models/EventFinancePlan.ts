import mongoose, { Document, Schema } from "mongoose";

export interface IFinanceMember {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId | null;
  name: string;
  phone?: string;
  email?: string;
  role: "owner" | "co_planner" | "member";
}

export interface IEventFinancePlan extends Document {
  ownerId: mongoose.Types.ObjectId;
  bookingId?: mongoose.Types.ObjectId | null;
  title: string;
  eventDate?: string;
  currency: string;
  totalBudget: number;
  inviteCode: string;
  members: IFinanceMember[];
  status: "active" | "settled" | "archived";
  createdAt: Date;
  updatedAt: Date;
}

const FinanceMemberSchema = new Schema<IFinanceMember>({
  userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  role: {
    type: String,
    enum: ["owner", "co_planner", "member"],
    default: "member",
  },
});

const EventFinancePlanSchema = new Schema<IEventFinancePlan>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    eventDate: { type: String, trim: true, default: "" },
    currency: { type: String, default: "INR", trim: true },
    totalBudget: { type: Number, default: 0, min: 0 },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    members: [FinanceMemberSchema],
    status: {
      type: String,
      enum: ["active", "settled", "archived"],
      default: "active",
    },
  },
  { timestamps: true }
);

export const EventFinancePlan = mongoose.model<IEventFinancePlan>(
  "EventFinancePlan",
  EventFinancePlanSchema
);
