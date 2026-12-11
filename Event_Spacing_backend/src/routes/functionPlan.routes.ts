import { Router } from "express";
import { protect } from "../middleware/auth.middleware";
import {
  createFunctionPlan,
  getMyFunctionPlans,
  updateFunctionPlan,
  toggleProgramCheckbox,
  deleteFunctionPlan,
  upsertGuestGroup,
  deleteGuestGroup,
  payForGuestDispatch,
  sendScheduleToGuestGroups,
  getPublicFunctionPlan,
  addProcurementItem,
  toggleProcurementItem,
  updateProcurementItem,
  deleteProcurementItem,
  checkProcurementReminders,
  addPlanSafetyContact,
  deletePlanSafetyContact,
} from "../controllers/functionPlan.controller";

const router = Router();

// Public guest view (link / QR)
router.get("/public/:shareCode", getPublicFunctionPlan);

// Protected host routes
router.post("/", protect, createFunctionPlan);
router.get("/my-plans", protect, getMyFunctionPlans);
router.put("/:id", protect, updateFunctionPlan);
router.patch("/:id/programs/:programId/toggle", protect, toggleProgramCheckbox);
router.delete("/:id", protect, deleteFunctionPlan);

// Guest groups, owner payment & dispatch (#12)
router.post("/:id/groups", protect, upsertGuestGroup);
router.delete("/:id/groups/:groupId", protect, deleteGuestGroup);
router.post("/:id/pay-dispatch", protect, payForGuestDispatch);
router.post("/:id/send", protect, sendScheduleToGuestGroups);

// Procurement checklist & item reminders (#15 & #16)
router.post("/:id/procurement", protect, addProcurementItem);
router.post("/:id/procurement/check-reminders", protect, checkProcurementReminders);
router.patch("/:id/procurement/:itemId/toggle", protect, toggleProcurementItem);
router.put("/:id/procurement/:itemId", protect, updateProcurementItem);
router.delete("/:id/procurement/:itemId", protect, deleteProcurementItem);

// Event-specific safety contacts (#14)
router.post("/:id/safety-contacts", protect, addPlanSafetyContact);
router.delete("/:id/safety-contacts/:contactId", protect, deletePlanSafetyContact);

export default router;
