import { Router } from "express";
import { optionalAuth, protect } from "../middleware/auth.middleware";
import {
  getFreelanceJobs,
  getFreelanceJobById,
  createFreelanceJob,
  applyToFreelanceJob,
  acceptFreelanceApplicant,
} from "../controllers/freelanceJob.controller";

const router = Router();

router.get("/", optionalAuth, getFreelanceJobs);
router.get("/:id", optionalAuth, getFreelanceJobById);
router.post("/", protect, createFreelanceJob);
router.post("/:id/apply", optionalAuth, applyToFreelanceJob);
router.patch("/:id/applicants/:applicantId/accept", protect, acceptFreelanceApplicant);

export default router;
