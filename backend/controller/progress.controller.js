import mongoose from "mongoose";
import Lesson from "../Models/lesson.model.js";
import LessonProgress from "../Models/lessonProgress.model.js";
import Enrollment from "../Models/enrolment.model.js";
import Course from "../Models/course.model.js";
import { createNotification } from "../utils/notify.js";

export const toggleLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { isCompleted = true, watchedDuration } = req.body;

    if (!mongoose.isValidObjectId(lessonId)) {
      return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    const enrollment = await Enrollment.findOne({
      studentId: req.id,
      courseId: lesson.courseId,
      status: { $ne: "cancelled" },
    });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You must be enrolled in this course to track progress",
      });
    }

    const update = {
      courseId: lesson.courseId,
      isCompleted: Boolean(isCompleted),
      completedAt: isCompleted ? new Date() : null,
    };
    if (watchedDuration !== undefined) {
      update.watchedDuration = Math.max(0, Number(watchedDuration) || 0);
    }

    const progress = await LessonProgress.findOneAndUpdate(
      { studentId: req.id, lessonId },
      { $set: update },
      { upsert: true, new: true }
    );

    const [totalLessons, completedCount] = await Promise.all([
      Lesson.countDocuments({ courseId: lesson.courseId }),
      LessonProgress.countDocuments({
        studentId: req.id,
        courseId: lesson.courseId,
        isCompleted: true,
      }),
    ]);

    const progressPercent =
      totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

    if (totalLessons > 0 && completedCount >= totalLessons && enrollment.status !== "completed") {
      enrollment.status = "completed";
      enrollment.completedAt = new Date();
      await enrollment.save();

      const course = await Course.findById(lesson.courseId).select("title");
      await createNotification({
        recipientId: req.id,
        title: "Course Completed!",
        message: `Congratulations! You completed all lessons in "${course?.title || "the course"}".`,
        type: "course",
        relatedId: lesson.courseId,
      });
    } else if (completedCount < totalLessons && enrollment.status === "completed") {
      enrollment.status = "active";
      enrollment.completedAt = null;
      await enrollment.save();
    }

    return res.status(200).json({
      success: true,
      message: isCompleted ? "Lesson marked as completed" : "Lesson marked as incomplete",
      progress,
      courseProgress: {
        totalLessons,
        completedLessons: completedCount,
        progressPercent,
        enrollmentStatus: enrollment.status,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const [totalLessons, progressDocs] = await Promise.all([
      Lesson.countDocuments({ courseId }),
      LessonProgress.find({ studentId: req.id, courseId }),
    ]);
    const completedLessonIds = progressDocs
      .filter((p) => p.isCompleted)
      .map((p) => p.lessonId.toString());
    const progressPercent =
      totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0;

    return res.status(200).json({
      success: true,
      totalLessons,
      completedLessons: completedLessonIds.length,
      progressPercent,
      completedLessonIds,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
