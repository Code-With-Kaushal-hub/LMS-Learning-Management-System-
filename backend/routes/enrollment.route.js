import express from "express";
import {
  enrollInCourse,
  getMyEnrollments,
  unenrollFromCourse,
  getCourseStudents,
} from "../controller/enrollment.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/course/:courseId", isAuthenticated, enrollInCourse);
router.get("/my", isAuthenticated, getMyEnrollments);
router.delete("/course/:courseId", isAuthenticated, unenrollFromCourse);
router.get("/course/:courseId/students", isAuthenticated, getCourseStudents);

export default router;
