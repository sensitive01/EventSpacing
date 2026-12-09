import mongoose, { Document, Schema } from "mongoose";

export interface IGroupMember {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId | null;
  name: string;
  phone?: string;
  role: "admin" | "member";
  joinedAt: Date;
}

export interface IPollOption {
  _id: mongoose.Types.ObjectId;
  label: string;
  votes: string[];
}

export interface IGroupMessage {
  _id: mongoose.Types.ObjectId;
  senderName: string;
  senderUserId?: mongoose.Types.ObjectId | null;
  type: "chat" | "announcement" | "poll";
  text: string;
  pollOptions: IPollOption[];
  createdAt: Date;
}

export interface IGroupTask {
  _id: mongoose.Types.ObjectId;
  title: string;
  taskType: "procurement" | "reminder";
  deadlineDate?: string;
  assignedTo?: string;
  isDone: boolean;
  createdAt: Date;
}

export interface IGroupExpense {
  _id: mongoose.Types.ObjectId;
  title: string;
  amount: number;
  paidByName: string;
  splitAmong: string[];
  status: "pending" | "completed";
  createdAt: Date;
}

export interface IEventGroupRoom extends Document {
  ownerId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  groupName: string;
  inviteCode: string;
  members: IGroupMember[];
  messages: IGroupMessage[];
  groupTasks: IGroupTask[];
  groupExpenses: IGroupExpense[];
  createdAt: Date;
  updatedAt: Date;
}

const GroupMemberSchema = new Schema<IGroupMember>({
  userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  role: { type: String, enum: ["admin", "member"], default: "member" },
  joinedAt: { type: Date, default: Date.now },
});

const PollOptionSchema = new Schema<IPollOption>({
  label: { type: String, required: true, trim: true },
  votes: [{ type: String, trim: true }],
});

const GroupMessageSchema = new Schema<IGroupMessage>({
  senderName: { type: String, required: true, trim: true },
  senderUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  type: {
    type: String,
    enum: ["chat", "announcement", "poll"],
    default: "chat",
  },
  text: { type: String, required: true, trim: true },
  pollOptions: [PollOptionSchema],
  createdAt: { type: Date, default: Date.now },
});

const GroupTaskSchema = new Schema<IGroupTask>({
  title: { type: String, required: true, trim: true },
  taskType: {
    type: String,
    enum: ["procurement", "reminder"],
    default: "procurement",
  },
  deadlineDate: { type: String, trim: true, default: "" },
  assignedTo: { type: String, trim: true, default: "" },
  isDone: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const GroupExpenseSchema = new Schema<IGroupExpense>({
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  paidByName: { type: String, required: true, trim: true },
  splitAmong: [{ type: String, trim: true }],
  status: {
    type: String,
    enum: ["pending", "completed"],
    default: "completed",
  },
  createdAt: { type: Date, default: Date.now },
});

const EventGroupRoomSchema = new Schema<IEventGroupRoom>(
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
      required: true,
      index: true,
    },
    groupName: { type: String, required: true, trim: true },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    members: [GroupMemberSchema],
    messages: [GroupMessageSchema],
    groupTasks: [GroupTaskSchema],
    groupExpenses: [GroupExpenseSchema],
  },
  { timestamps: true }
);

export const EventGroupRoom = mongoose.model<IEventGroupRoom>(
  "EventGroupRoom",
  EventGroupRoomSchema
);
