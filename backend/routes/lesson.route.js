import express from "express";
import {
  createLesson,
  getLessonById,
  updateLesson,
  deleteLesson,
} from "../controller/lesson.controller.js";
import { isAuthenticated, optionalAuth } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/module/:moduleId", isAuthenticated, createLesson);
router.get("/:lessonId", optionalAuth, getLessonById);
router.put("/:lessonId", isAuthenticated, updateLesson);
router.delete("/:lessonId", isAuthenticated, deleteLesson);

export default router;
