import mongoose from "mongoose";
import Module from "../Models/module.model.js";
import Lesson from "../Models/lesson.model.js";
import Course from "../Models/course.model.js";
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

export const createModule = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, order } = req.body;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }

    const auth = await canManageCourse(courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }

    let moduleOrder = Number(order);
    if (!moduleOrder || moduleOrder < 1) {
      const lastModule = await Module.findOne({ courseId }).sort({ order: -1 });
      moduleOrder = lastModule ? lastModule.order + 1 : 1;
    }

    const newModule = await Module.create({
      title,
      description: description || "",
      courseId,
      order: moduleOrder,
    });

    return res.status(201).json({
      success: true,
      message: "Module created successfully",
      module: newModule,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "A module with this order number already exists in the course",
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

export const getModulesByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const modules = await Module.find({ courseId }).sort({ order: 1 });
    return res.status(200).json({ success: true, modules });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateModule = async (req, res) => {
  try {
    const { moduleId } = req.params;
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
    if (req.body.title !== undefined) mod.title = req.body.title;
    if (req.body.description !== undefined) mod.description = req.body.description;
    if (req.body.order !== undefined) mod.order = Number(req.body.order);
    await mod.save();
    return res.status(200).json({
      success: true,
      message: "Module updated successfully",
      module: mod,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Module order already exists in this course",
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteModule = async (req, res) => {
  try {
    const { moduleId } = req.params;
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
    const lessons = await Lesson.find({ moduleId }).select("_id");
    await Promise.all([
      LessonProgress.deleteMany({ lessonId: { $in: lessons.map((l) => l._id) } }),
      Lesson.deleteMany({ moduleId }),
      Module.findByIdAndDelete(moduleId),
    ]);
    return res.status(200).json({
      success: true,
      message: "Module deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
