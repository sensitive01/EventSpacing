import mongoose, { Document, Schema } from "mongoose";

export interface IExpenseSplit {
  memberId: mongoose.Types.ObjectId;
  shareAmount: number;
  sharePercent?: number;
  shares?: number;
}

export interface IEventExpense extends Document {
  planId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  title: string;
  category: string;
  costType: "fixed" | "variable";
  unitPrice?: number;
  quantity?: number;
  estimatedAmount: number;
  actualAmount: number;
  status: "pending" | "completed" | "cancelled";
  isShared: boolean;
  paidByMemberId?: mongoose.Types.ObjectId | null;
  splitType: "equal" | "exact" | "percentage" | "shares";
  splits: IExpenseSplit[];
  expenseDate?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSplitSchema = new Schema<IExpenseSplit>(
  {
    memberId: { type: Schema.Types.ObjectId, required: true },
    shareAmount: { type: Number, required: true, min: 0 },
    sharePercent: { type: Number },
    shares: { type: Number },
  },
  { _id: false }
);

const EventExpenseSchema = new Schema<IEventExpense>(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: "EventFinancePlan",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "Misc", trim: true },
    costType: {
      type: String,
      enum: ["fixed", "variable"],
      required: true,
      default: "fixed",
    },
    unitPrice: { type: Number, min: 0 },
    quantity: { type: Number, min: 0 },
    estimatedAmount: { type: Number, default: 0, min: 0 },
    actualAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["pending", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    isShared: { type: Boolean, default: false },
    paidByMemberId: { type: Schema.Types.ObjectId, default: null },
    splitType: {
      type: String,
      enum: ["equal", "exact", "percentage", "shares"],
      default: "equal",
    },
    splits: [ExpenseSplitSchema],
    expenseDate: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export const EventExpense = mongoose.model<IEventExpense>(
  "EventExpense",
  EventExpenseSchema
);
