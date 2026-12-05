import { Router } from "express";
import { optionalAuth, protect } from "../middleware/auth.middleware";
import {
  createFutureDateAlert,
  getMyFutureDateAlerts,
  deleteFutureDateAlert,
} from "../controllers/futureDateAlert.controller";

const router = Router();

router.post("/", optionalAuth, createFutureDateAlert);
router.get("/my", protect, getMyFutureDateAlerts);
router.delete("/:id", protect, deleteFutureDateAlert);

export default router;
