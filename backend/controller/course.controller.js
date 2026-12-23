import mongoose from "mongoose";
import Course from "../Models/course.model.js";
import User from "../Models/user.model.js";
import Module from "../Models/module.model.js";
import Lesson from "../Models/lesson.model.js";
import Enrollment from "../Models/enrolment.model.js";
import LessonProgress from "../Models/lessonProgress.model.js";
import Assignment from "../Models/assignment.model.js";
import AssignmentSubmission from "../Models/assignmentSubmission.model.js";
import Quiz from "../Models/quiz.model.js";
import QuizAttempt from "../Models/quizAttempt.model.js";
import { createNotification, createBulkNotifications } from "../utils/notify.js";

// 1. Create Course
export const createCourse = async (req, res) => {
  try {
    const user = await User.findById(req.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (user.role !== "instructor" && user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only instructors can create courses",
      });
    }

    const { title, description, thumbnailUrl, category, level, price, status } = req.body;

    let initialStatus = "draft";
    if (status === "published" && user.role === "admin") {
      initialStatus = "published";
    } else if (status === "pending") {
      initialStatus = "pending";
    }

    const course = await Course.create({
      title,
      description,
      instructorId: req.id,
      thumbnailUrl,
      category,
      level,
      price: Number(price) || 0,
      status: initialStatus,
    });

    if (initialStatus === "pending") {
      const admins = await User.find({ role: "admin" }).select("_id");
      await createBulkNotifications(
        admins.map((a) => a._id),
        {
          title: "New Course Pending Review",
          message: `"${course.title}" by ${user.fullName} is awaiting approval.`,
          type: "course",
          relatedId: course._id,
        }
      );
    }

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstMessage =
        Object.values(error.errors)[0]?.message || "Validation failed";
      return res.status(400).json({ success: false, message: firstMessage });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Get All Published Courses
export const getAllCourses = async (req, res) => {
  try {
    const { search, category, level } = req.query;
    const filter = { status: "published" };

    if (category && category !== "all") {
      filter.category = { $regex: new RegExp(`^${category.trim()}$`, "i") };
    }
    if (level && level !== "all") filter.level = level;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const courses = await Course.find(filter)
      .populate("instructorId", "fullName email avatarUrl")
      .sort({ createdAt: -1 });

    const courseIds = courses.map((c) => c._id);
    const [moduleCounts, lessonCounts, enrollmentCounts] = await Promise.all([
      Module.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds }, status: { $ne: "cancelled" } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
    ]);

    const modMap = Object.fromEntries(moduleCounts.map((m) => [m._id.toString(), m.count]));
    const lesMap = Object.fromEntries(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const enrMap = Object.fromEntries(enrollmentCounts.map((e) => [e._id.toString(), e.count]));

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      moduleCount: modMap[c._id.toString()] || 0,
      lessonCount: lesMap[c._id.toString()] || 0,
      enrollmentCount: enrMap[c._id.toString()] || 0,
    }));

    return res.status(200).json({
      success: true,
      message: "Courses fetched successfully",
      courses: enriched,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Get Instructor's Own Courses
export const getMyCourses = async (req, res) => {
  try {
    const user = await User.findById(req.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const query = user.role === "admin" ? {} : { instructorId: req.id };
    const courses = await Course.find(query)
      .populate("instructorId", "fullName email avatarUrl")
      .sort({ createdAt: -1 });

    const courseIds = courses.map((c) => c._id);
    const [lessonCounts, enrollmentCounts] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds }, status: { $ne: "cancelled" } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
    ]);

    const lesMap = Object.fromEntries(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const enrMap = Object.fromEntries(enrollmentCounts.map((e) => [e._id.toString(), e.count]));

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      lessonCount: lesMap[c._id.toString()] || 0,
      enrollmentCount: enrMap[c._id.toString()] || 0,
    }));

    return res.status(200).json({ success: true, courses: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Get All Courses for Admin Review
export const getAdminAllCourses = async (req, res) => {
  try {
    const user = await User.findById(req.id);
    if (!user || user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can view all courses",
      });
    }

    const courses = await Course.find()
      .populate("instructorId", "fullName email avatarUrl")
      .sort({ createdAt: -1 });

    const courseIds = courses.map((c) => c._id);
    const [lessonCounts, enrollmentCounts] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds }, status: { $ne: "cancelled" } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
    ]);

    const lesMap = Object.fromEntries(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const enrMap = Object.fromEntries(enrollmentCounts.map((e) => [e._id.toString(), e.count]));

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      lessonCount: lesMap[c._id.toString()] || 0,
      enrollmentCount: enrMap[c._id.toString()] || 0,
    }));

    return res.status(200).json({ success: true, courses: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Get Course By ID
export const getCourseById = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }

    const course = await Course.findById(courseId).populate(
      "instructorId",
      "fullName email avatarUrl"
    );
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    const user = req.id ? await User.findById(req.id) : null;
    const isAdmin = user?.role === "admin";
    const isOwner = user && course.instructorId._id.toString() === user._id.toString();

    if (course.status !== "published" && !isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view this course",
      });
    }

    const [modules, lessons, enrollmentCount, assignmentCount, quizCount] = await Promise.all([
      Module.find({ courseId }).sort({ order: 1 }),
      Lesson.find({ courseId }).sort({ order: 1 }),
      Enrollment.countDocuments({ courseId, status: { $ne: "cancelled" } }),
      Assignment.countDocuments(isAdmin || isOwner ? { courseId } : { courseId, status: "published" }),
      Quiz.countDocuments(isAdmin || isOwner ? { courseId } : { courseId, status: "published" }),
    ]);

    let enrollment = null;
    let completedLessonIds = [];
    if (user) {
      enrollment = await Enrollment.findOne({
        studentId: user._id,
        courseId,
        status: { $ne: "cancelled" },
      });
      if (enrollment) {
        const progress = await LessonProgress.find({
          studentId: user._id,
          courseId,
          isCompleted: true,
        }).select("lessonId");
        completedLessonIds = progress.map((p) => p.lessonId.toString());
      }
    }

    const canAccessFullContent = isAdmin || isOwner || Boolean(enrollment);
    const modulesWithLessons = modules.map((mod) => {
      const modLessons = lessons
        .filter((l) => l.moduleId.toString() === mod._id.toString())
        .map((l) => {
          const obj = l.toObject();
          obj.isCompleted = completedLessonIds.includes(l._id.toString());
          if (!canAccessFullContent && !obj.isPreview) {
            obj.content = "";
            obj.videoUrl = "";
            obj.resourceUrl = "";
            obj.locked = true;
          } else {
            obj.locked = false;
          }
          return obj;
        });
      return { ...mod.toObject(), lessons: modLessons };
    });

    const totalLessons = lessons.length;
    const progressPercent =
      totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0;

    return res.status(200).json({
      success: true,
      message: "Course fetched successfully",
      course: {
        ...course.toObject(),
        modules: modulesWithLessons,
        enrollmentCount,
        totalLessons,
        assignmentCount,
        quizCount,
        isEnrolled: Boolean(enrollment),
        enrollment,
        progressPercent,
        completedLessonIds,
        canManage: Boolean(isAdmin || isOwner),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Update Course
export const updateCourse = async (req, res) => {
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
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.role !== "admin" && course.instructorId.toString() !== req.id.toString()) {
      return res.status(403).json({ success: false, message: "You cannot update this course" });
    }

    const allowedFields = [
      "title",
      "description",
      "thumbnailUrl",
      "category",
      "level",
      "price",
    ];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        course[field] = field === "price" ? Number(req.body[field]) : req.body[field];
      }
    });

    await course.save();

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstMessage =
        Object.values(error.errors)[0]?.message || "Validation failed";
      return res.status(400).json({ success: false, message: firstMessage });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Update Course Status
export const updateCourseStatus = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    if (!["draft", "pending", "published", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    const user = await User.findById(req.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const isAdmin = user.role === "admin";
    const isOwner = course.instructorId.toString() === req.id.toString();

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You cannot change the status of this course",
      });
    }
    if (!isAdmin && status === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Only admin can reject courses",
      });
    }

    course.status = status;
    course.rejectionReason = status === "rejected" ? (rejectionReason || "").trim() : "";
    await course.save();

    if (status === "pending" && !isAdmin) {
      const admins = await User.find({ role: "admin" }).select("_id");
      await createBulkNotifications(
        admins.map((a) => a._id),
        {
          title: "Course Submitted for Review",
          message: `"${course.title}" by ${user.fullName} is ready for review.`,
          type: "course",
          relatedId: course._id,
        }
      );
    } else if (isAdmin && (status === "published" || status === "rejected") && !isOwner) {
      await createNotification({
        recipientId: course.instructorId,
        title: status === "published" ? "Course Approved & Published" : "Course Needs Changes",
        message:
          status === "published"
            ? `Your course "${course.title}" has been approved and is now live.`
            : `Your course "${course.title}" was rejected. ${course.rejectionReason ? `Reason: ${course.rejectionReason}` : ""}`,
        type: "course",
        relatedId: course._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Course status updated to ${status}`,
      course,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 8. Delete Course
export const deleteCourse = async (req, res) => {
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
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.role !== "admin" && course.instructorId.toString() !== req.id.toString()) {
      return res.status(403).json({ success: false, message: "You cannot delete this course" });
    }

    const [quizzes, assignments] = await Promise.all([
      Quiz.find({ courseId }).select("_id"),
      Assignment.find({ courseId }).select("_id"),
    ]);

    await Promise.all([
      Module.deleteMany({ courseId }),
      Lesson.deleteMany({ courseId }),
      Enrollment.deleteMany({ courseId }),
      LessonProgress.deleteMany({ courseId }),
      QuizAttempt.deleteMany({ quizId: { $in: quizzes.map((q) => q._id) } }),
      Quiz.deleteMany({ courseId }),
      AssignmentSubmission.deleteMany({
        assignmentId: { $in: assignments.map((a) => a._id) },
      }),
      Assignment.deleteMany({ courseId }),
      Course.findByIdAndDelete(courseId),
    ]);

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
