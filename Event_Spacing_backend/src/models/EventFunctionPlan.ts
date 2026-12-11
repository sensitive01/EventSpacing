import mongoose, { Document, Schema } from "mongoose";

export interface IProgramItem {
  _id: mongoose.Types.ObjectId;
  date?: string;
  time: string;
  title: string;
  locationZone?: string;
  notes?: string;
  isCompleted: boolean;
  sortOrder: number;
}

export interface IGuestRecipient {
  _id?: mongoose.Types.ObjectId;
  name: string;
  phone?: string;
  email?: string;
}

export interface IGuestGroup {
  _id: mongoose.Types.ObjectId;
  groupName: string;
  groupShareCode: string;
  selectedProgramIds: mongoose.Types.ObjectId[];
  guests: IGuestRecipient[];
}

export interface IDispatchLog {
  _id?: mongoose.Types.ObjectId;
  guestGroupId: mongoose.Types.ObjectId;
  groupName: string;
  channel: "email" | "whatsapp" | "sms" | "link_qr";
  recipientCount: number;
  programIdsSent: mongoose.Types.ObjectId[];
  sentAt: Date;
}

export interface IProcurementItem {
  _id: mongoose.Types.ObjectId;
  itemName: string;
  itemType: "item" | "service";
  quantity?: string;
  deadlineDate?: string;
  deadlineTime?: string;
  reminderEnabled: boolean;
  isProcured: boolean;
  procuredAt?: Date | null;
  notes?: string;
  lastRemindedDate?: string;
}

export interface IPlanSafetyContact {
  _id?: mongoose.Types.ObjectId;
  category: string;
  name: string;
  phone: string;
  notes?: string;
}

export interface IEventFunctionPlan extends Document {
  userId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  shareCode: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  venueAddress?: string;
  hostName?: string;
  hostPhone?: string;
  isPublic: boolean;
  programs: IProgramItem[];
  guestGroups: IGuestGroup[];
  dispatchPayment: {
    status: "unpaid" | "paid";
    amountPaid: number;
    paymentMethod?: string;
    transactionRef?: string;
    paidAt?: Date;
  };
  dispatchLogs: IDispatchLog[];
  procurementItems: IProcurementItem[];
  safetyContacts?: IPlanSafetyContact[];
  createdAt: Date;
  updatedAt: Date;
}

const ProgramItemSchema = new Schema<IProgramItem>({
  date: { type: String, trim: true, default: "" },
  time: { type: String, trim: true, default: "" },
  title: { type: String, required: true, trim: true },
  locationZone: { type: String, trim: true, default: "" },
  notes: { type: String, trim: true, default: "" },
  isCompleted: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
});

const GuestRecipientSchema = new Schema<IGuestRecipient>({
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
});

const GuestGroupSchema = new Schema<IGuestGroup>({
  groupName: { type: String, required: true, trim: true },
  groupShareCode: { type: String, required: true, trim: true },
  selectedProgramIds: [{ type: Schema.Types.ObjectId }],
  guests: [GuestRecipientSchema],
});

const DispatchLogSchema = new Schema<IDispatchLog>({
  guestGroupId: { type: Schema.Types.ObjectId, required: true },
  groupName: { type: String, required: true },
  channel: {
    type: String,
    enum: ["email", "whatsapp", "sms", "link_qr"],
    default: "whatsapp",
  },
  recipientCount: { type: Number, default: 0 },
  programIdsSent: [{ type: Schema.Types.ObjectId }],
  sentAt: { type: Date, default: Date.now },
});

const ProcurementItemSchema = new Schema<IProcurementItem>({
  itemName: { type: String, required: true, trim: true },
  itemType: {
    type: String,
    enum: ["item", "service"],
    default: "item",
  },
  quantity: { type: String, trim: true, default: "" },
  deadlineDate: { type: String, trim: true, default: "" },
  deadlineTime: { type: String, trim: true, default: "" },
  reminderEnabled: { type: Boolean, default: true },
  isProcured: { type: Boolean, default: false },
  procuredAt: { type: Date, default: null },
  notes: { type: String, trim: true, default: "" },
  lastRemindedDate: { type: String, trim: true, default: "" },
});

const EventFunctionPlanSchema = new Schema<IEventFunctionPlan>(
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
      required: true,
      index: true,
    },
    shareCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    eventTitle: { type: String, required: true, trim: true },
    eventDate: { type: String, trim: true, default: "" },
    venueName: { type: String, trim: true, default: "" },
    venueAddress: { type: String, trim: true, default: "" },
    hostName: { type: String, trim: true, default: "" },
    hostPhone: { type: String, trim: true, default: "" },
    isPublic: { type: Boolean, default: true },
    programs: [ProgramItemSchema],
    guestGroups: [GuestGroupSchema],
    dispatchPayment: {
      status: {
        type: String,
        enum: ["unpaid", "paid"],
        default: "unpaid",
      },
      amountPaid: { type: Number, default: 0 },
      paymentMethod: { type: String, trim: true },
      transactionRef: { type: String, trim: true },
      paidAt: { type: Date },
    },
    dispatchLogs: [DispatchLogSchema],
    procurementItems: [ProcurementItemSchema],
    safetyContacts: [
      {
        category: { type: String, trim: true, default: "security" },
        name: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        notes: { type: String, trim: true, default: "" },
      },
    ],
  },
  { timestamps: true }
);

export const EventFunctionPlan = mongoose.model<IEventFunctionPlan>(
  "EventFunctionPlan",
  EventFunctionPlanSchema
);
