import mongoose from "mongoose";
import Assignment from "../Models/assignment.model.js";
import AssignmentSubmission from "../Models/assignmentSubmission.model.js";
import Course from "../Models/course.model.js";
import Enrollment from "../Models/enrolment.model.js";
import User from "../Models/user.model.js";
import { createNotification, createBulkNotifications } from "../utils/notify.js";

async function canManageCourse(courseId, userId) {
  const course = await Course.findById(courseId);
  if (!course) return { error: "Course not found", status: 404 };
  const user = await User.findById(userId);
  if (!user) return { error: "User not found", status: 404 };
  if (user.role !== "admin" && course.instructorId.toString() !== userId.toString()) {
    return { error: "Not authorized to manage assignments for this course", status: 403 };
  }
  return { course, user };
}

export const createAssignment = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, moduleId, dueDate, totalMarks, allowedSubmissionTypes, status } = req.body;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const auth = await canManageCourse(courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }

    const assignment = await Assignment.create({
      title,
      description,
      courseId,
      moduleId: moduleId || null,
      instructorId: req.id,
      dueDate: dueDate || null,
      totalMarks: Number(totalMarks) || 100,
      allowedSubmissionTypes:
        Array.isArray(allowedSubmissionTypes) && allowedSubmissionTypes.length > 0
          ? allowedSubmissionTypes
          : ["text", "link"],
      status: status === "published" ? "published" : "draft",
    });

    if (assignment.status === "published") {
      const enrolled = await Enrollment.find({ courseId, status: { $ne: "cancelled" } }).select("studentId");
      await createBulkNotifications(
        enrolled.map((e) => e.studentId),
        {
          title: "New Assignment Posted",
          message: `"${assignment.title}" was added to "${auth.course.title}".`,
          type: "assignment",
          relatedId: courseId,
        }
      );
    }

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      assignment,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)[0]?.message || "Validation failed",
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getCourseAssignments = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }
    const user = await User.findById(req.id);
    const isManager =
      user && (user.role === "admin" || course.instructorId.toString() === req.id.toString());

    const filter = isManager ? { courseId } : { courseId, status: "published" };
    const assignments = await Assignment.find(filter).sort({ createdAt: -1 });
    const assignmentIds = assignments.map((a) => a._id);
    let mySubmissionsMap = {};
    let submissionCountsMap = {};

    if (isManager) {
      const counts = await AssignmentSubmission.aggregate([
        { $match: { assignmentId: { $in: assignmentIds } } },
        { $group: { _id: "$assignmentId", count: { $sum: 1 } } },
      ]);
      submissionCountsMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
    } else {
      const subs = await AssignmentSubmission.find({
        assignmentId: { $in: assignmentIds },
        studentId: req.id,
      });
      mySubmissionsMap = Object.fromEntries(subs.map((s) => [s.assignmentId.toString(), s]));
    }

    const enriched = assignments.map((a) => ({
      ...a.toObject(),
      mySubmission: mySubmissionsMap[a._id.toString()] || null,
      submissionCount: submissionCountsMap[a._id.toString()] || 0,
    }));

    return res.status(200).json({ success: true, assignments: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({ success: false, message: "Invalid assignment ID" });
    }
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }
    const auth = await canManageCourse(assignment.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    const allowed = ["title", "description", "dueDate", "totalMarks", "allowedSubmissionTypes", "status"];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) {
        assignment[f] = f === "totalMarks" ? Number(req.body[f]) : req.body[f];
      }
    });
    await assignment.save();
    return res.status(200).json({
      success: true,
      message: "Assignment updated successfully",
      assignment,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({ success: false, message: "Invalid assignment ID" });
    }
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }
    const auth = await canManageCourse(assignment.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    await Promise.all([
      AssignmentSubmission.deleteMany({ assignmentId }),
      Assignment.findByIdAndDelete(assignmentId),
    ]);
    return res.status(200).json({ success: true, message: "Assignment deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { submissionType, content, notes } = req.body;
    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({ success: false, message: "Invalid assignment ID" });
    }
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment || assignment.status !== "published") {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }
    const enrollment = await Enrollment.findOne({
      studentId: req.id,
      courseId: assignment.courseId,
      status: { $ne: "cancelled" },
    });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "Please enroll in this course before submitting",
      });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: "Submission content is required" });
    }
    const type = submissionType || "text";
    if (!assignment.allowedSubmissionTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Submission type "${type}" is not allowed for this assignment`,
      });
    }

    const submission = await AssignmentSubmission.findOneAndUpdate(
      { assignmentId, studentId: req.id },
      {
        $set: {
          courseId: assignment.courseId,
          submissionType: type,
          content: content.trim(),
          notes: (notes || "").trim(),
          status: "submitted",
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    const student = await User.findById(req.id).select("fullName");
    await createNotification({
      recipientId: assignment.instructorId,
      title: "New Assignment Submission",
      message: `${student?.fullName || "A student"} submitted "${assignment.title}".`,
      type: "submission",
      relatedId: assignment.courseId,
    });

    return res.status(200).json({
      success: true,
      message: "Assignment submitted successfully",
      submission,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getSubmissionsByAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({ success: false, message: "Invalid assignment ID" });
    }
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }
    const auth = await canManageCourse(assignment.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    const submissions = await AssignmentSubmission.find({ assignmentId })
      .populate("studentId", "fullName email avatarUrl")
      .sort({ submittedAt: -1 });
    return res.status(200).json({ success: true, assignment, submissions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { marksObtained, feedback } = req.body;
    if (!mongoose.isValidObjectId(submissionId)) {
      return res.status(400).json({ success: false, message: "Invalid submission ID" });
    }
    const submission = await AssignmentSubmission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ success: false, message: "Submission not found" });
    }
    const assignment = await Assignment.findById(submission.assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }
    const auth = await canManageCourse(assignment.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    const marks = Number(marksObtained);
    if (Number.isNaN(marks) || marks < 0 || marks > assignment.totalMarks) {
      return res.status(400).json({
        success: false,
        message: `Marks must be between 0 and ${assignment.totalMarks}`,
      });
    }

    submission.marksObtained = marks;
    submission.feedback = (feedback || "").trim();
    submission.status = "graded";
    submission.gradedAt = new Date();
    submission.gradedBy = req.id;
    await submission.save();

    await createNotification({
      recipientId: submission.studentId,
      title: "Assignment Graded",
      message: `Your submission for "${assignment.title}" was graded: ${marks}/${assignment.totalMarks}.`,
      type: "submission",
      relatedId: assignment.courseId,
    });

    return res.status(200).json({
      success: true,
      message: "Submission graded successfully",
      submission,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
