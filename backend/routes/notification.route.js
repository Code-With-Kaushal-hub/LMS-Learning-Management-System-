import express from "express";
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controller/notification.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.get("/", isAuthenticated, getMyNotifications);
router.patch("/read-all", isAuthenticated, markAllNotificationsRead);
router.patch("/:notificationId/read", isAuthenticated, markNotificationRead);

export default router;
