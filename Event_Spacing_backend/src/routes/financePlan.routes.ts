import { Router } from "express";
import { protect } from "../middleware/auth.middleware";
import {
  createFinancePlan,
  getMyFinancePlans,
  getFinancePlanById,
  updateFinancePlan,
  deleteFinancePlan,
  addFinanceMember,
  removeFinanceMember,
  joinFinancePlanByInvite,
  addExpense,
  getExpenses,
  updateExpense,
  updateExpenseStatus,
  deleteExpense,
  getFinanceSummary,
  settleGroupDebt,
  getSettlements,
} from "../controllers/financePlan.controller";

const router = Router();

router.post("/", protect, createFinancePlan);
router.get("/", protect, getMyFinancePlans);
router.post("/join/:inviteCode", protect, joinFinancePlanByInvite);
router.get("/:id", protect, getFinancePlanById);
router.put("/:id", protect, updateFinancePlan);
router.delete("/:id", protect, deleteFinancePlan);

router.post("/:id/members", protect, addFinanceMember);
router.delete("/:id/members/:memberId", protect, removeFinanceMember);

router.post("/:id/expenses", protect, addExpense);
router.get("/:id/expenses", protect, getExpenses);
router.put("/:id/expenses/:expenseId", protect, updateExpense);
router.patch("/:id/expenses/:expenseId/status", protect, updateExpenseStatus);
router.delete("/:id/expenses/:expenseId", protect, deleteExpense);

router.get("/:id/summary", protect, getFinanceSummary);
router.post("/:id/settle", protect, settleGroupDebt);
router.get("/:id/settlements", protect, getSettlements);

export default router;
