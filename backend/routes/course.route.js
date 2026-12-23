import express from "express";
import {
  createCourse,
  getAllCourses,
  getMyCourses,
  getAdminAllCourses,
  getCourseById,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
} from "../controller/course.controller.js";
import { isAuthenticated, optionalAuth } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/createCourse", isAuthenticated, createCourse);
router.get("/getAllCourses", optionalAuth, getAllCourses);
router.get("/myCourses", isAuthenticated, getMyCourses);
router.get("/admin/allCourses", isAuthenticated, getAdminAllCourses);
router.get("/getCourseById/:courseId", optionalAuth, getCourseById);
router.put("/updateCourse/:courseId", isAuthenticated, updateCourse);
router.patch("/status/:courseId", isAuthenticated, updateCourseStatus);
router.delete("/deleteCourse/:courseId", isAuthenticated, deleteCourse);

export default router;
