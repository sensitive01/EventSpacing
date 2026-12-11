import { Router } from "express";
import {
  listSafetyContacts,
  createSafetyContact,
  updateSafetyContact,
  deleteSafetyContact,
} from "../controllers/safetyContact.controller";

const router = Router();

router.get("/", listSafetyContacts);
router.post("/", createSafetyContact);
router.put("/:id", updateSafetyContact);
router.delete("/:id", deleteSafetyContact);

export default router;
