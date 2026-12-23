import express from "express";
import {
  createAssignment,
  getCourseAssignments,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissionsByAssignment,
  gradeSubmission,
} from "../controller/assignment.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/course/:courseId", isAuthenticated, createAssignment);
router.get("/course/:courseId", isAuthenticated, getCourseAssignments);
router.put("/:assignmentId", isAuthenticated, updateAssignment);
router.delete("/:assignmentId", isAuthenticated, deleteAssignment);
router.post("/:assignmentId/submit", isAuthenticated, submitAssignment);
router.get("/:assignmentId/submissions", isAuthenticated, getSubmissionsByAssignment);
router.patch("/submission/:submissionId/grade", isAuthenticated, gradeSubmission);

export default router;
