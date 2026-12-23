import express from "express";
import {
  createModule,
  getModulesByCourse,
  updateModule,
  deleteModule,
} from "../controller/module.controller.js";
import { isAuthenticated, optionalAuth } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/course/:courseId", isAuthenticated, createModule);
router.get("/course/:courseId", optionalAuth, getModulesByCourse);
router.put("/:moduleId", isAuthenticated, updateModule);
router.delete("/:moduleId", isAuthenticated, deleteModule);

export default router;
