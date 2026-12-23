import mongoose from "mongoose";
import Enrollment from "../Models/enrolment.model.js";
import Course from "../Models/course.model.js";
import Lesson from "../Models/lesson.model.js";
import LessonProgress from "../Models/lessonProgress.model.js";
import User from "../Models/user.model.js";
import { createNotification } from "../utils/notify.js";

export const enrollInCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }
    if (course.status !== "published") {
      return res.status(400).json({
        success: false,
        message: "Cannot enroll in an unpublished course",
      });
    }

    const existing = await Enrollment.findOne({ studentId: req.id, courseId });
    if (existing && existing.status !== "cancelled") {
      return res.status(400).json({
        success: false,
        message: "You are already enrolled in this course",
      });
    }

    let enrollment;
    if (existing && existing.status === "cancelled") {
      existing.status = "active";
      existing.enrolledAt = new Date();
      existing.completedAt = null;
      enrollment = await existing.save();
    } else {
      enrollment = await Enrollment.create({
        studentId: req.id,
        courseId,
        status: "active",
      });
    }

    const student = await User.findById(req.id).select("fullName");
    await Promise.all([
      createNotification({
        recipientId: req.id,
        title: "Enrollment Confirmed",
        message: `You have successfully enrolled in "${course.title}". Start learning now!`,
        type: "enrollment",
        relatedId: course._id,
      }),
      createNotification({
        recipientId: course.instructorId,
        title: "New Student Enrolled",
        message: `${student?.fullName || "A student"} enrolled in your course "${course.title}".`,
        type: "enrollment",
        relatedId: course._id,
      }),
    ]);

    return res.status(201).json({
      success: true,
      message: "Enrolled successfully",
      enrollment,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      studentId: req.id,
      status: { $ne: "cancelled" },
    })
      .populate({
        path: "courseId",
        populate: { path: "instructorId", select: "fullName email avatarUrl" },
      })
      .sort({ enrolledAt: -1 });

    const valid = enrollments.filter((e) => e.courseId);
    const courseIds = valid.map((e) => e.courseId._id);

    const [lessonCounts, completedCounts] = await Promise.all([
      Lesson.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      LessonProgress.aggregate([
        {
          $match: {
            studentId: new mongoose.Types.ObjectId(req.id),
            courseId: { $in: courseIds },
            isCompleted: true,
          },
        },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
    ]);

    const totalMap = Object.fromEntries(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const doneMap = Object.fromEntries(completedCounts.map((c) => [c._id.toString(), c.count]));

    const enriched = valid.map((e) => {
      const cid = e.courseId._id.toString();
      const totalLessons = totalMap[cid] || 0;
      const completedLessons = doneMap[cid] || 0;
      const progressPercent =
        totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      return { ...e.toObject(), totalLessons, completedLessons, progressPercent };
    });

    return res.status(200).json({ success: true, enrollments: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const unenrollFromCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const enrollment = await Enrollment.findOne({
      studentId: req.id,
      courseId,
      status: { $ne: "cancelled" },
    });
    if (!enrollment) {
      return res.status(404).json({ success: false, message: "Enrollment not found" });
    }
    enrollment.status = "cancelled";
    await enrollment.save();
    return res.status(200).json({ success: true, message: "Unenrolled from course" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getCourseStudents = async (req, res) => {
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
    if (!user || (user.role !== "admin" && course.instructorId.toString() !== req.id.toString())) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view enrolled students",
      });
    }

    const enrollments = await Enrollment.find({
      courseId,
      status: { $ne: "cancelled" },
    })
      .populate("studentId", "fullName email avatarUrl status")
      .sort({ enrolledAt: -1 });

    const totalLessons = await Lesson.countDocuments({ courseId });
    const progressAgg = await LessonProgress.aggregate([
      {
        $match: {
          courseId: new mongoose.Types.ObjectId(courseId),
          isCompleted: true,
        },
      },
      { $group: { _id: "$studentId", count: { $sum: 1 } } },
    ]);
    const doneMap = Object.fromEntries(progressAgg.map((p) => [p._id.toString(), p.count]));

    const students = enrollments
      .filter((e) => e.studentId)
      .map((e) => {
        const completedLessons = doneMap[e.studentId._id.toString()] || 0;
        const progressPercent =
          totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
        return { ...e.toObject(), completedLessons, totalLessons, progressPercent };
      });

    return res.status(200).json({ success: true, students });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
