import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { EventGroupRoom } from "../models/EventGroupRoom";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";
import { emitGroupEvent } from "../config/socket";

function generateInviteCode(length = 8): string {
  return crypto.randomBytes(Math.ceil(length / 2)).toString("hex").slice(0, length);
}

function serializeRoom(room: any) {
  const expenses = room.groupExpenses || [];
  const totalSpent = expenses
    .filter((e: any) => e.status === "completed")
    .reduce((sum: number, e: any) => sum + (e.amount || 0), 0);

  return {
    id: room._id.toString(),
    ownerId: room.ownerId.toString(),
    bookingId: room.bookingId.toString(),
    groupName: room.groupName,
    inviteCode: room.inviteCode,
    members: (room.members || []).map((m: any) => ({
      id: m._id.toString(),
      userId: m.userId ? m.userId.toString() : null,
      name: m.name,
      phone: m.phone || "",
      role: m.role || "member",
      joinedAt: m.joinedAt,
    })),
    messages: (room.messages || []).map((msg: any) => ({
      id: msg._id.toString(),
      senderName: msg.senderName,
      senderUserId: msg.senderUserId ? msg.senderUserId.toString() : null,
      type: msg.type || "chat",
      text: msg.text,
      pollOptions: (msg.pollOptions || []).map((opt: any) => ({
        id: opt._id.toString(),
        label: opt.label,
        votes: opt.votes || [],
        voteCount: (opt.votes || []).length,
      })),
      createdAt: msg.createdAt,
    })),
    groupTasks: (room.groupTasks || []).map((t: any) => ({
      id: t._id.toString(),
      title: t.title,
      taskType: t.taskType || "procurement",
      deadlineDate: t.deadlineDate || "",
      assignedTo: t.assignedTo || "",
      isDone: Boolean(t.isDone),
      createdAt: t.createdAt,
    })),
    groupExpenses: expenses.map((e: any) => ({
      id: e._id.toString(),
      title: e.title,
      amount: e.amount,
      paidByName: e.paidByName,
      splitAmong: e.splitAmong || [],
      status: e.status || "completed",
      createdAt: e.createdAt,
    })),
    totalGroupSpent: totalSpent,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

export const createEventGroup = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const { bookingId, groupName } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(String(bookingId))) {
      res.status(400).json({ success: false, message: "Valid bookingId is required." });
      return;
    }
    if (!String(groupName || "").trim()) {
      res.status(400).json({ success: false, message: "groupName is required." });
      return;
    }

    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking || !["confirmed", "completed"].includes(booking.status)) {
      res.status(403).json({
        success: false,
        message: "Event Groups are available after your booking is confirmed or completed.",
      });
      return;
    }

    let inviteCode = generateInviteCode(8);
    while (await EventGroupRoom.exists({ inviteCode })) {
      inviteCode = generateInviteCode(8);
    }

    const room = await EventGroupRoom.create({
      ownerId: req.user._id,
      bookingId: booking._id,
      groupName: String(groupName).trim(),
      inviteCode,
      members: [
        {
          _id: new mongoose.Types.ObjectId(),
          userId: req.user._id,
          name: req.user.name || "Host",
          phone: req.user.phone || "",
          role: "admin",
          joinedAt: new Date(),
        },
      ],
      messages: [],
      groupTasks: [],
      groupExpenses: [],
    });

    res.status(201).json({ success: true, data: serializeRoom(room) });
  } catch (error) {
    next(error);
  }
};

export const getMyEventGroups = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const filter: any = {
      $or: [{ ownerId: req.user._id }, { "members.userId": req.user._id }],
    };
    if (req.query.bookingId && mongoose.Types.ObjectId.isValid(String(req.query.bookingId))) {
      filter.bookingId = req.query.bookingId;
    }

    const rooms = await EventGroupRoom.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: rooms.map(serializeRoom) });
  } catch (error) {
    next(error);
  }
};

export const deleteEventGroup = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const id = String(req.params.id || "");
    const deleted = await EventGroupRoom.findOneAndDelete({
      _id: id,
      ownerId: req.user._id,
    });
    if (!deleted) {
      res.status(404).json({ success: false, message: "Event group not found." });
      return;
    }

    res.status(200).json({ success: true, message: "Event group deleted." });
  } catch (error) {
    next(error);
  }
};

export const getGroupRoomByCode = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    res.status(200).json({ success: true, data: serializeRoom(room) });
  } catch (error) {
    next(error);
  }
};

export const joinGroupRoom = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const memberName = String(req.body?.name || req.user?.name || "").trim();
    const memberPhone = String(req.body?.phone || req.user?.phone || "").trim();
    if (!memberName) {
      res.status(400).json({ success: false, message: "Member name is required." });
      return;
    }

    const exists = room.members.some(
      (m) =>
        (req.user && m.userId && m.userId.toString() === req.user._id.toString()) ||
        (memberPhone && m.phone === memberPhone) ||
        m.name.toLowerCase() === memberName.toLowerCase()
    );

    if (!exists) {
      room.members.push({
        _id: new mongoose.Types.ObjectId(),
        userId: req.user?._id ? (req.user._id as mongoose.Types.ObjectId) : null,
        name: memberName,
        phone: memberPhone,
        role: "member",
        joinedAt: new Date(),
      });
      await room.save();
    }

    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:member_joined", serialized);
    res.status(200).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const postGroupMessage = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const { senderName, type = "chat", text, pollOptions = [] } = req.body || {};
    const resolvedSender = String(senderName || req.user?.name || "").trim();
    if (!resolvedSender || !String(text || "").trim()) {
      res.status(400).json({
        success: false,
        message: "senderName and message text are required.",
      });
      return;
    }

    const validType = ["chat", "announcement", "poll"].includes(type) ? type : "chat";
    const options =
      validType === "poll" && Array.isArray(pollOptions)
        ? pollOptions
            .map((opt: any) => String(typeof opt === "string" ? opt : opt?.label || "").trim())
            .filter(Boolean)
            .map((label: string) => ({
              _id: new mongoose.Types.ObjectId(),
              label,
              votes: [],
            }))
        : [];

    room.messages.push({
      _id: new mongoose.Types.ObjectId(),
      senderName: resolvedSender,
      senderUserId: req.user?._id ? (req.user._id as mongoose.Types.ObjectId) : null,
      type: validType,
      text: String(text).trim(),
      pollOptions: options,
      createdAt: new Date(),
    });

    await room.save();

    if (validType === "announcement") {
      for (const m of room.members) {
        if (m.userId && (!req.user || m.userId.toString() !== req.user._id.toString())) {
          await Notification.create({
            userId: m.userId,
            title: `${room.groupName} Reminder`,
            message: `${resolvedSender}: ${String(text).trim()}`,
            type: "alert",
          }).catch(() => {});
        }
      }
    }

    const serialized = serializeRoom(room);
    const latestMsg = serialized.messages[serialized.messages.length - 1];
    emitGroupEvent(inviteCode, "group:message", latestMsg);
    res.status(201).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const voteGroupPoll = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const msgId = String(req.params.msgId || "");
    const { optionId, voterName } = req.body || {};
    const voter = String(voterName || req.user?.name || "").trim();

    if (!voter || !optionId) {
      res.status(400).json({ success: false, message: "voterName and optionId are required." });
      return;
    }

    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const msg = room.messages.find((m) => m._id.toString() === msgId);
    if (!msg || msg.type !== "poll") {
      res.status(404).json({ success: false, message: "Poll not found." });
      return;
    }

    for (const opt of msg.pollOptions) {
      opt.votes = opt.votes.filter((v) => v !== voter);
      if (opt._id.toString() === String(optionId)) {
        opt.votes.push(voter);
      }
    }

    await room.save();
    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:poll_voted", serialized);
    res.status(200).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const addGroupTask = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const { title, taskType = "procurement", deadlineDate = "", assignedTo = "" } = req.body || {};
    if (!String(title || "").trim()) {
      res.status(400).json({ success: false, message: "Task title is required." });
      return;
    }

    room.groupTasks.push({
      _id: new mongoose.Types.ObjectId(),
      title: String(title).trim(),
      taskType: taskType === "reminder" ? "reminder" : "procurement",
      deadlineDate: String(deadlineDate || "").trim(),
      assignedTo: String(assignedTo || "").trim(),
      isDone: false,
      createdAt: new Date(),
    });

    await room.save();
    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:task_updated", serialized);
    res.status(201).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const toggleGroupTask = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const taskId = String(req.params.taskId || "");
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const task = room.groupTasks.find((t) => t._id.toString() === taskId);
    if (!task) {
      res.status(404).json({ success: false, message: "Task not found." });
      return;
    }

    task.isDone = !task.isDone;
    await room.save();
    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:task_updated", serialized);
    res.status(200).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const addGroupExpense = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const { title, amount, paidByName, splitAmong = [], status = "completed" } = req.body || {};
    if (!String(title || "").trim() || Number(amount) <= 0) {
      res.status(400).json({
        success: false,
        message: "Expense title and positive amount are required.",
      });
      return;
    }

    room.groupExpenses.push({
      _id: new mongoose.Types.ObjectId(),
      title: String(title).trim(),
      amount: Number(amount),
      paidByName: String(paidByName || req.user?.name || "Member").trim(),
      splitAmong: Array.isArray(splitAmong) ? splitAmong.map(String) : [],
      status: status === "pending" ? "pending" : "completed",
      createdAt: new Date(),
    });

    await room.save();
    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:expense_updated", serialized);
    res.status(201).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};

export const toggleGroupExpense = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const inviteCode = String(req.params.inviteCode || "").trim();
    const expId = String(req.params.expId || "");
    const room = await EventGroupRoom.findOne({ inviteCode });
    if (!room) {
      res.status(404).json({ success: false, message: "Group room not found." });
      return;
    }

    const exp = room.groupExpenses.find((e) => e._id.toString() === expId);
    if (!exp) {
      res.status(404).json({ success: false, message: "Expense not found." });
      return;
    }

    exp.status = exp.status === "completed" ? "pending" : "completed";
    await room.save();
    const serialized = serializeRoom(room);
    emitGroupEvent(inviteCode, "group:expense_updated", serialized);
    res.status(200).json({ success: true, data: serialized });
  } catch (error) {
    next(error);
  }
};
