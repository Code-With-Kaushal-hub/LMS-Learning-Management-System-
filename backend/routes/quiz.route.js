import express from "express";
import {
  createQuiz,
  getCourseQuizzes,
  submitQuizAttempt,
  updateQuizStatus,
  deleteQuiz,
} from "../controller/quiz.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/course/:courseId", isAuthenticated, createQuiz);
router.get("/course/:courseId", isAuthenticated, getCourseQuizzes);
router.post("/:quizId/attempt", isAuthenticated, submitQuizAttempt);
router.patch("/:quizId/status", isAuthenticated, updateQuizStatus);
router.delete("/:quizId", isAuthenticated, deleteQuiz);

export default router;
