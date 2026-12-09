import { Router } from "express";
import { protect, optionalAuth } from "../middleware/auth.middleware";
import {
  createEventGroup,
  getMyEventGroups,
  deleteEventGroup,
  getGroupRoomByCode,
  joinGroupRoom,
  postGroupMessage,
  voteGroupPoll,
  addGroupTask,
  toggleGroupTask,
  addGroupExpense,
  toggleGroupExpense,
} from "../controllers/eventGroup.controller";

const router = Router();

// Host management
router.post("/", protect, createEventGroup);
router.get("/", protect, getMyEventGroups);
router.delete("/:id", protect, deleteEventGroup);

// Group room (host + invited members via inviteCode + Socket.IO)
router.get("/room/:inviteCode", optionalAuth, getGroupRoomByCode);
router.post("/room/:inviteCode/join", optionalAuth, joinGroupRoom);
router.post("/room/:inviteCode/messages", optionalAuth, postGroupMessage);
router.post("/room/:inviteCode/polls/:msgId/vote", optionalAuth, voteGroupPoll);
router.post("/room/:inviteCode/tasks", optionalAuth, addGroupTask);
router.patch("/room/:inviteCode/tasks/:taskId/toggle", optionalAuth, toggleGroupTask);
router.post("/room/:inviteCode/expenses", optionalAuth, addGroupExpense);
router.patch("/room/:inviteCode/expenses/:expId/toggle", optionalAuth, toggleGroupExpense);

export default router;
