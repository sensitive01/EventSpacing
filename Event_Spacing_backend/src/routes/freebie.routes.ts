import { Router } from "express";
import {
  getActiveFreebies,
  getAllFreebies,
  createFreebie,
  updateFreebie,
  deleteFreebie,
  updateFreebiesLimit,
} from "../controllers/freebie.controller";

const router = Router();

router.get("/active", getActiveFreebies);
router.get("/", getAllFreebies);
router.post("/", createFreebie);
router.put("/settings/limit", updateFreebiesLimit);
router.put("/:id", updateFreebie);
router.delete("/:id", deleteFreebie);

export default router;
