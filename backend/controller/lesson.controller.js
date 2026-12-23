import mongoose from "mongoose";
import Lesson from "../Models/lesson.model.js";
import Module from "../Models/module.model.js";
import Course from "../Models/course.model.js";
import Enrollment from "../Models/enrolment.model.js";
import LessonProgress from "../Models/lessonProgress.model.js";
import User from "../Models/user.model.js";

async function canManageCourse(courseId, userId) {
  const course = await Course.findById(courseId);
  if (!course) return { error: "Course not found", status: 404 };
  const user = await User.findById(userId);
  if (!user) return { error: "User not found", status: 404 };
  if (user.role !== "admin" && course.instructorId.toString() !== userId.toString()) {
    return { error: "You do not have permission to manage this course", status: 403 };
  }
  return { course, user };
}

export const createLesson = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { title, description, type, content, videoUrl, resourceUrl, duration, order, isPreview } = req.body;

    if (!mongoose.isValidObjectId(moduleId)) {
      return res.status(400).json({ success: false, message: "Invalid module ID" });
    }
    const mod = await Module.findById(moduleId);
    if (!mod) {
      return res.status(404).json({ success: false, message: "Module not found" });
    }
    const auth = await canManageCourse(mod.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }

    let lessonOrder = Number(order);
    if (!lessonOrder || lessonOrder < 1) {
      const lastLesson = await Lesson.findOne({ moduleId }).sort({ order: -1 });
      lessonOrder = lastLesson ? lastLesson.order + 1 : 1;
    }

    const lesson = await Lesson.create({
      title,
      description: description || "",
      courseId: mod.courseId,
      moduleId,
      order: lessonOrder,
      type: type || "article",
      content: content || "",
      videoUrl: videoUrl || "",
      resourceUrl: resourceUrl || "",
      duration: Number(duration) || 0,
      isPreview: Boolean(isPreview),
    });

    return res.status(201).json({
      success: true,
      message: "Lesson created successfully",
      lesson,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "A lesson with this order already exists in the module",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)[0]?.message || "Validation failed",
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getLessonById = async (req, res) => {
  try {
    const { lessonId } = req.params;
    if (!mongoose.isValidObjectId(lessonId)) {
      return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    const course = await Course.findById(lesson.courseId);
    const user = req.id ? await User.findById(req.id) : null;
    const isAdmin = user?.role === "admin";
    const isOwner = user && course?.instructorId.toString() === user._id.toString();

    let enrolled = false;
    let progress = null;
    if (user) {
      enrolled = Boolean(
        await Enrollment.findOne({
          studentId: user._id,
          courseId: lesson.courseId,
          status: { $ne: "cancelled" },
        })
      );
      progress = await LessonProgress.findOne({ studentId: user._id, lessonId });
    }

    if (!isAdmin && !isOwner && !enrolled && !lesson.isPreview) {
      return res.status(403).json({
        success: false,
        message: "Please enroll in this course to access this lesson",
      });
    }

    return res.status(200).json({
      success: true,
      lesson: {
        ...lesson.toObject(),
        isCompleted: Boolean(progress?.isCompleted),
        watchedDuration: progress?.watchedDuration || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;
    if (!mongoose.isValidObjectId(lessonId)) {
      return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    const auth = await canManageCourse(lesson.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    const allowed = [
      "title",
      "description",
      "type",
      "content",
      "videoUrl",
      "resourceUrl",
      "duration",
      "order",
      "isPreview",
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        lesson[field] =
          field === "duration" || field === "order"
            ? Number(req.body[field])
            : field === "isPreview"
              ? Boolean(req.body[field])
              : req.body[field];
      }
    });
    await lesson.save();
    return res.status(200).json({
      success: true,
      message: "Lesson updated successfully",
      lesson,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Lesson order already exists in this module",
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;
    if (!mongoose.isValidObjectId(lessonId)) {
      return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    const auth = await canManageCourse(lesson.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    await Promise.all([
      LessonProgress.deleteMany({ lessonId }),
      Lesson.findByIdAndDelete(lessonId),
    ]);
    return res.status(200).json({
      success: true,
      message: "Lesson deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
