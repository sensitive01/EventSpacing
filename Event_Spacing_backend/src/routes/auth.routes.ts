import { Router } from "express";
import {
  register,
  login,
  sendOtp,
  verifyOtp,
  getMe,
  updateProfile,
  changePassword,
  getWishlist,
  toggleWishlist,
} from "../controllers/auth.controller";
import {
  getMyPriceAlerts,
  upsertPriceAlert,
  disablePriceAlert,
} from "../controllers/priceAlert.controller";
import { protect } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  registerSchema,
  loginSchema,
  sendOtpSchema,
  verifyOtpSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/auth.validator";

const router = Router();

router.post("/register", validate({ body: registerSchema }), register);
router.post("/login", validate({ body: loginSchema }), login);
router.post("/send-otp", validate({ body: sendOtpSchema }), sendOtp);
router.post("/verify-otp", validate({ body: verifyOtpSchema }), verifyOtp);
router.get("/me", protect, getMe);
router.put("/profile", protect, validate({ body: updateProfileSchema }), updateProfile);
router.put("/change-password", protect, validate({ body: changePasswordSchema }), changePassword);
router.get("/wishlist", protect, getWishlist);
router.post("/wishlist/:venueId", protect, toggleWishlist);
router.get("/price-alerts", protect, getMyPriceAlerts);
router.post("/price-alerts/:venueId", protect, upsertPriceAlert);
router.delete("/price-alerts/:venueId", protect, disablePriceAlert);

export default router;

