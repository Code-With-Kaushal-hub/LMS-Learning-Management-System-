import express from "express";
import {
  changePassword,
  updateProfile,
  deleteUser,
  updateUserStatus,
  updateUserRole,
  getAdminStats,
} from "../controller/user.controller.js";
import { getAllUser } from "../controller/auth.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.get("/allUsers", isAuthenticated, getAllUser);
router.get("/admin/stats", isAuthenticated, getAdminStats);

router.put("/changePassword", isAuthenticated, changePassword);
router.put("/updateProfile", isAuthenticated, updateProfile);

router.patch("/status/:userId", isAuthenticated, updateUserStatus);
router.patch("/role/:userId", isAuthenticated, updateUserRole);
router.delete("/deleteUser/:userId", isAuthenticated, deleteUser);

export default router;
