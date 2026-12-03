import { Router } from "express";
import { createSupportTicket, getMySupportTickets } from "../controllers/support.controller";
import { optionalAuth, protect } from "../middleware/auth.middleware";

const router = Router();

router.post("/", optionalAuth, createSupportTicket);
router.get("/my-tickets", protect, getMySupportTickets);

export default router;
