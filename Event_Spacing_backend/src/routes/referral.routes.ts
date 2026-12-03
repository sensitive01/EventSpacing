import { Router } from "express";
import {
  applyReferralCode,
  createReferralInvite,
  getMyReferrals,
} from "../controllers/referral.controller";
import { protect } from "../middleware/auth.middleware";

const router = Router();

router.get("/me", protect, getMyReferrals);
router.post("/apply", protect, applyReferralCode);
router.post("/invite", protect, createReferralInvite);

export default router;

