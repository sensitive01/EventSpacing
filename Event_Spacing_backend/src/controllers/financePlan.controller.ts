import crypto from "crypto";
import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { EventFinancePlan } from "../models/EventFinancePlan";
import { EventExpense } from "../models/EventExpense";
import { EventSettlement } from "../models/EventSettlement";
import {
  computeExpenseSplits,
  calculateGroupBalances,
} from "../services/financeSplit.service";

function generateInviteCode(length = 8): string {
  return crypto.randomBytes(Math.ceil(length / 2)).toString("hex").slice(0, length);
}

function canAccessPlan(plan: any, userId: mongoose.Types.ObjectId): boolean {
  if (plan.ownerId.toString() === userId.toString()) return true;
  return (plan.members || []).some(
    (m: any) => m.userId && m.userId.toString() === userId.toString()
  );
}

function serializePlan(plan: any) {
  return {
    id: plan._id.toString(),
    ownerId: plan.ownerId.toString(),
    bookingId: plan.bookingId ? plan.bookingId.toString() : null,
    title: plan.title,
    eventDate: plan.eventDate || "",
    currency: plan.currency || "INR",
    totalBudget: plan.totalBudget || 0,
    inviteCode: plan.inviteCode,
    status: plan.status || "active",
    members: (plan.members || []).map((m: any) => ({
      id: m._id.toString(),
      userId: m.userId ? m.userId.toString() : null,
      name: m.name,
      phone: m.phone || "",
      email: m.email || "",
      role: m.role || "member",
    })),
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  };
}

function serializeExpense(exp: any) {
  return {
    id: exp._id.toString(),
    planId: exp.planId.toString(),
    title: exp.title,
    category: exp.category || "Misc",
    costType: exp.costType,
    unitPrice: exp.unitPrice ?? null,
    quantity: exp.quantity ?? null,
    estimatedAmount: exp.estimatedAmount || 0,
    actualAmount: exp.actualAmount || 0,
    status: exp.status || "pending",
    isShared: Boolean(exp.isShared),
    paidByMemberId: exp.paidByMemberId ? exp.paidByMemberId.toString() : null,
    splitType: exp.splitType || "equal",
    splits: (exp.splits || []).map((s: any) => ({
      memberId: s.memberId.toString(),
      shareAmount: s.shareAmount,
      sharePercent: s.sharePercent,
      shares: s.shares,
    })),
    expenseDate: exp.expenseDate || "",
    notes: exp.notes || "",
    createdAt: exp.createdAt,
    updatedAt: exp.updatedAt,
  };
}

export const createFinancePlan = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const { bookingId, title, eventDate = "", totalBudget = 0 } = req.body || {};
    if (!String(title || "").trim()) {
      res.status(400).json({ success: false, message: "Finance plan title is required." });
      return;
    }

    if (bookingId && mongoose.Types.ObjectId.isValid(String(bookingId))) {
      const existing = await EventFinancePlan.findOne({
        bookingId,
        ownerId: req.user._id,
      });
      if (existing) {
        res.status(200).json({ success: true, data: serializePlan(existing) });
        return;
      }
    }

    let inviteCode = generateInviteCode(8);
    while (await EventFinancePlan.exists({ inviteCode })) {
      inviteCode = generateInviteCode(8);
    }

    const plan = await EventFinancePlan.create({
      ownerId: req.user._id,
      bookingId:
        bookingId && mongoose.Types.ObjectId.isValid(String(bookingId))
          ? new mongoose.Types.ObjectId(String(bookingId))
          : null,
      title: String(title).trim(),
      eventDate: String(eventDate || "").trim(),
      currency: "INR",
      totalBudget: Math.max(0, Number(totalBudget) || 0),
      inviteCode,
      members: [
        {
          _id: new mongoose.Types.ObjectId(),
          userId: req.user._id,
          name: req.user.name || "Host",
          phone: req.user.phone || "",
          email: req.user.email || "",
          role: "owner",
        },
      ],
      status: "active",
    });

    res.status(201).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const getMyFinancePlans = async (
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

    const plans = await EventFinancePlan.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: plans.map(serializePlan) });
  } catch (error) {
    next(error);
  }
};

export const getFinancePlanById = async (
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid plan ID." });
      return;
    }

    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const updateFinancePlan = async (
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
    const plan = await EventFinancePlan.findOne({ _id: id, ownerId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const { title, eventDate, totalBudget, status } = req.body || {};
    if (title !== undefined && String(title).trim()) plan.title = String(title).trim();
    if (eventDate !== undefined) plan.eventDate = String(eventDate).trim();
    if (totalBudget !== undefined) plan.totalBudget = Math.max(0, Number(totalBudget) || 0);
    if (status && ["active", "settled", "archived"].includes(status)) plan.status = status;

    await plan.save();
    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const deleteFinancePlan = async (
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
    const plan = await EventFinancePlan.findOneAndDelete({ _id: id, ownerId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    await Promise.all([
      EventExpense.deleteMany({ planId: plan._id }),
      EventSettlement.deleteMany({ planId: plan._id }),
    ]);

    res.status(200).json({ success: true, message: "Finance plan deleted." });
  } catch (error) {
    next(error);
  }
};

export const addFinanceMember = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const { name, phone = "", email = "", role = "member" } = req.body || {};
    if (!String(name || "").trim()) {
      res.status(400).json({ success: false, message: "Member name is required." });
      return;
    }

    plan.members.push({
      _id: new mongoose.Types.ObjectId(),
      userId: null,
      name: String(name).trim(),
      phone: String(phone || "").trim(),
      email: String(email || "").trim().toLowerCase(),
      role: ["owner", "co_planner", "member"].includes(role) ? role : "member",
    });

    await plan.save();
    res.status(201).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const removeFinanceMember = async (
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
    const memberId = String(req.params.memberId || "");
    const plan = await EventFinancePlan.findOne({ _id: id, ownerId: req.user._id });
    if (!plan) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const target = plan.members.find((m) => m._id.toString() === memberId);
    if (!target) {
      res.status(404).json({ success: false, message: "Member not found." });
      return;
    }
    if (target.role === "owner") {
      res.status(400).json({ success: false, message: "Cannot remove the plan owner." });
      return;
    }

    plan.members = plan.members.filter((m) => m._id.toString() !== memberId);
    await plan.save();
    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const joinFinancePlanByInvite = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const inviteCode = String(req.params.inviteCode || "").trim();
    const plan = await EventFinancePlan.findOne({ inviteCode });
    if (!plan) {
      res.status(404).json({ success: false, message: "Invalid invite code." });
      return;
    }

    const alreadyMember = plan.members.some(
      (m) => m.userId && m.userId.toString() === req.user!._id.toString()
    );
    if (!alreadyMember) {
      plan.members.push({
        _id: new mongoose.Types.ObjectId(),
        userId: req.user._id as mongoose.Types.ObjectId,
        name: req.user.name || "Member",
        phone: req.user.phone || "",
        email: req.user.email || "",
        role: "member",
      });
      await plan.save();
    }

    res.status(200).json({ success: true, data: serializePlan(plan) });
  } catch (error) {
    next(error);
  }
};

export const addExpense = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const {
      title,
      category = "Misc",
      costType = "fixed",
      unitPrice,
      quantity,
      estimatedAmount,
      actualAmount,
      status = "pending",
      isShared = false,
      paidByMemberId,
      splitType = "equal",
      participants = [],
      expenseDate = "",
      notes = "",
    } = req.body || {};

    if (!String(title || "").trim()) {
      res.status(400).json({ success: false, message: "Expense title is required." });
      return;
    }

    const validCostType = costType === "variable" ? "variable" : "fixed";
    const validStatus = ["pending", "completed", "cancelled"].includes(status)
      ? status
      : "pending";

    const computedVariableAmt =
      validCostType === "variable" && unitPrice !== undefined && quantity !== undefined
        ? Math.max(0, Number(unitPrice) * Number(quantity))
        : undefined;

    const resolvedActual = Math.max(
      0,
      Number(actualAmount ?? computedVariableAmt ?? estimatedAmount ?? 0)
    );
    const resolvedEstimated = Math.max(
      0,
      Number(estimatedAmount ?? computedVariableAmt ?? resolvedActual)
    );

    let resolvedPaidBy: mongoose.Types.ObjectId | null = null;
    let computedSplits: any[] = [];

    if (isShared) {
      const defaultPayer =
        paidByMemberId && mongoose.Types.ObjectId.isValid(String(paidByMemberId))
          ? String(paidByMemberId)
          : plan.members[0]?._id.toString();

      if (defaultPayer) {
        resolvedPaidBy = new mongoose.Types.ObjectId(defaultPayer);
      }

      const splitParticipants =
        Array.isArray(participants) && participants.length > 0
          ? participants
          : plan.members.map((m) => ({ memberId: m._id.toString() }));

      computedSplits = computeExpenseSplits(
        resolvedActual,
        ["equal", "exact", "percentage", "shares"].includes(splitType) ? splitType : "equal",
        splitParticipants
      );
    }

    const expense = await EventExpense.create({
      planId: plan._id,
      createdBy: req.user._id,
      title: String(title).trim(),
      category: String(category || "Misc").trim(),
      costType: validCostType,
      unitPrice: unitPrice !== undefined ? Number(unitPrice) : undefined,
      quantity: quantity !== undefined ? Number(quantity) : undefined,
      estimatedAmount: resolvedEstimated,
      actualAmount: resolvedActual,
      status: validStatus,
      isShared: Boolean(isShared),
      paidByMemberId: resolvedPaidBy,
      splitType: ["equal", "exact", "percentage", "shares"].includes(splitType)
        ? splitType
        : "equal",
      splits: computedSplits,
      expenseDate: String(expenseDate || "").trim(),
      notes: String(notes || "").trim(),
    });

    res.status(201).json({ success: true, data: serializeExpense(expense) });
  } catch (error) {
    next(error);
  }
};

export const getExpenses = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const filter: any = { planId: plan._id };
    if (req.query.costType && ["fixed", "variable"].includes(String(req.query.costType))) {
      filter.costType = String(req.query.costType);
    }
    if (
      req.query.status &&
      ["pending", "completed", "cancelled"].includes(String(req.query.status))
    ) {
      filter.status = String(req.query.status);
    }
    if (req.query.isShared === "true" || req.query.isShared === "false") {
      filter.isShared = req.query.isShared === "true";
    }
    if (req.query.category) {
      filter.category = String(req.query.category);
    }

    const expenses = await EventExpense.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: expenses.map(serializeExpense) });
  } catch (error) {
    next(error);
  }
};

export const updateExpense = async (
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
    const expenseId = String(req.params.expenseId || "");
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const expense = await EventExpense.findOne({ _id: expenseId, planId: plan._id });
    if (!expense) {
      res.status(404).json({ success: false, message: "Expense not found." });
      return;
    }

    const {
      title,
      category,
      costType,
      unitPrice,
      quantity,
      estimatedAmount,
      actualAmount,
      status,
      isShared,
      paidByMemberId,
      splitType,
      participants,
      expenseDate,
      notes,
    } = req.body || {};

    if (title !== undefined && String(title).trim()) expense.title = String(title).trim();
    if (category !== undefined) expense.category = String(category).trim();
    if (costType && ["fixed", "variable"].includes(costType)) expense.costType = costType;
    if (unitPrice !== undefined) expense.unitPrice = Number(unitPrice);
    if (quantity !== undefined) expense.quantity = Number(quantity);
    if (estimatedAmount !== undefined) expense.estimatedAmount = Math.max(0, Number(estimatedAmount));
    if (actualAmount !== undefined) expense.actualAmount = Math.max(0, Number(actualAmount));
    if (status && ["pending", "completed", "cancelled"].includes(status)) expense.status = status;
    if (isShared !== undefined) expense.isShared = Boolean(isShared);
    if (expenseDate !== undefined) expense.expenseDate = String(expenseDate).trim();
    if (notes !== undefined) expense.notes = String(notes).trim();

    if (expense.isShared) {
      if (paidByMemberId && mongoose.Types.ObjectId.isValid(String(paidByMemberId))) {
        expense.paidByMemberId = new mongoose.Types.ObjectId(String(paidByMemberId));
      } else if (!expense.paidByMemberId && plan.members[0]) {
        expense.paidByMemberId = plan.members[0]._id;
      }
      if (splitType && ["equal", "exact", "percentage", "shares"].includes(splitType)) {
        expense.splitType = splitType;
      }
      const splitParticipants =
        Array.isArray(participants) && participants.length > 0
          ? participants
          : expense.splits.length > 0
          ? expense.splits.map((s) => ({
              memberId: s.memberId.toString(),
              shareAmount: s.shareAmount,
              sharePercent: s.sharePercent,
              shares: s.shares,
            }))
          : plan.members.map((m) => ({ memberId: m._id.toString() }));

      expense.splits = computeExpenseSplits(
        expense.actualAmount,
        expense.splitType,
        splitParticipants
      );
    } else {
      expense.splits = [];
      expense.paidByMemberId = null;
    }

    await expense.save();
    res.status(200).json({ success: true, data: serializeExpense(expense) });
  } catch (error) {
    next(error);
  }
};

export const updateExpenseStatus = async (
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
    const expenseId = String(req.params.expenseId || "");
    const { status } = req.body || {};

    if (!["pending", "completed", "cancelled"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Status must be pending, completed, or cancelled.",
      });
      return;
    }

    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const expense = await EventExpense.findOneAndUpdate(
      { _id: expenseId, planId: plan._id },
      { $set: { status } },
      { new: true }
    );
    if (!expense) {
      res.status(404).json({ success: false, message: "Expense not found." });
      return;
    }

    res.status(200).json({ success: true, data: serializeExpense(expense) });
  } catch (error) {
    next(error);
  }
};

export const deleteExpense = async (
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
    const expenseId = String(req.params.expenseId || "");
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const deleted = await EventExpense.findOneAndDelete({ _id: expenseId, planId: plan._id });
    if (!deleted) {
      res.status(404).json({ success: false, message: "Expense not found." });
      return;
    }

    res.status(200).json({ success: true, message: "Expense deleted." });
  } catch (error) {
    next(error);
  }
};

export const getFinanceSummary = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const [expenses, settlements] = await Promise.all([
      EventExpense.find({ planId: plan._id }).sort({ createdAt: -1 }),
      EventSettlement.find({ planId: plan._id }).sort({ settledAt: -1 }),
    ]);

    let fixedTotal = 0;
    let variableTotal = 0;
    let pendingTotal = 0;
    let completedTotal = 0;
    let cancelledTotal = 0;
    let sharedTotal = 0;
    let personalTotal = 0;
    const categoryMap = new Map<
      string,
      { category: string; fixedTotal: number; variableTotal: number; total: number }
    >();

    for (const exp of expenses) {
      const amt = exp.actualAmount || 0;
      if (exp.status === "cancelled") {
        cancelledTotal += amt;
        continue;
      }
      if (exp.status === "pending") pendingTotal += amt;
      if (exp.status === "completed") completedTotal += amt;

      if (exp.costType === "fixed") fixedTotal += amt;
      else variableTotal += amt;

      if (exp.isShared) sharedTotal += amt;
      else personalTotal += amt;

      const cat = exp.category || "Misc";
      if (!categoryMap.has(cat)) {
        categoryMap.set(cat, { category: cat, fixedTotal: 0, variableTotal: 0, total: 0 });
      }
      const entry = categoryMap.get(cat)!;
      if (exp.costType === "fixed") entry.fixedTotal += amt;
      else entry.variableTotal += amt;
      entry.total += amt;
    }

    const activeTotal = pendingTotal + completedTotal;
    const remainingBudget = Math.max(0, (plan.totalBudget || 0) - completedTotal);

    const { memberBalances, simplifiedDebts } = calculateGroupBalances(
      plan.members,
      expenses,
      settlements
    );

    res.status(200).json({
      success: true,
      data: {
        plan: serializePlan(plan),
        totals: {
          totalBudget: plan.totalBudget || 0,
          activeTotal,
          completedTotal,
          pendingTotal,
          cancelledTotal,
          remainingBudget,
          fixedTotal,
          variableTotal,
          sharedTotal,
          personalTotal,
        },
        categoryBreakdown: Array.from(categoryMap.values()),
        memberBalances,
        simplifiedDebts,
        expenses: expenses.map(serializeExpense),
        settlements: settlements.map((s) => ({
          id: s._id.toString(),
          fromMemberId: s.fromMemberId.toString(),
          toMemberId: s.toMemberId.toString(),
          amount: s.amount,
          paymentMethod: s.paymentMethod,
          transactionRef: s.transactionRef || "",
          note: s.note || "",
          settledAt: s.settledAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const settleGroupDebt = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const { fromMemberId, toMemberId, amount, paymentMethod = "upi", transactionRef = "", note = "" } =
      req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(String(fromMemberId)) ||
      !mongoose.Types.ObjectId.isValid(String(toMemberId)) ||
      Number(amount) <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Valid fromMemberId, toMemberId, and positive amount are required.",
      });
      return;
    }

    const settlement = await EventSettlement.create({
      planId: plan._id,
      fromMemberId: new mongoose.Types.ObjectId(String(fromMemberId)),
      toMemberId: new mongoose.Types.ObjectId(String(toMemberId)),
      amount: Number(amount),
      paymentMethod: ["upi", "cash", "bank_transfer", "other"].includes(paymentMethod)
        ? paymentMethod
        : "upi",
      transactionRef: String(transactionRef || "").trim(),
      note: String(note || "").trim(),
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: settlement });
  } catch (error) {
    next(error);
  }
};

export const getSettlements = async (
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
    const plan = await EventFinancePlan.findById(id);
    if (!plan || !canAccessPlan(plan, req.user._id as mongoose.Types.ObjectId)) {
      res.status(404).json({ success: false, message: "Finance plan not found." });
      return;
    }

    const settlements = await EventSettlement.find({ planId: plan._id }).sort({ settledAt: -1 });
    res.status(200).json({ success: true, data: settlements });
  } catch (error) {
    next(error);
  }
};
