import express from "express";
import {
  toggleLessonProgress,
  getCourseProgress,
} from "../controller/progress.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.put("/lesson/:lessonId", isAuthenticated, toggleLessonProgress);
router.get("/course/:courseId", isAuthenticated, getCourseProgress);

export default router;
