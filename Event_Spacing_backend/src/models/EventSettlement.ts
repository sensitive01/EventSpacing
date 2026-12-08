import mongoose, { Document, Schema } from "mongoose";

export interface IEventSettlement extends Document {
  planId: mongoose.Types.ObjectId;
  fromMemberId: mongoose.Types.ObjectId;
  toMemberId: mongoose.Types.ObjectId;
  amount: number;
  paymentMethod: "upi" | "cash" | "bank_transfer" | "other";
  transactionRef?: string;
  note?: string;
  settledAt: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EventSettlementSchema = new Schema<IEventSettlement>(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: "EventFinancePlan",
      required: true,
      index: true,
    },
    fromMemberId: { type: Schema.Types.ObjectId, required: true },
    toMemberId: { type: Schema.Types.ObjectId, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: {
      type: String,
      enum: ["upi", "cash", "bank_transfer", "other"],
      default: "upi",
    },
    transactionRef: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
    settledAt: { type: Date, default: Date.now },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const EventSettlement = mongoose.model<IEventSettlement>(
  "EventSettlement",
  EventSettlementSchema
);
