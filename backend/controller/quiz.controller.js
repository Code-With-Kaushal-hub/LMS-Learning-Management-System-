import mongoose from "mongoose";
import Quiz from "../Models/quiz.model.js";
import QuizAttempt from "../Models/quizAttempt.model.js";
import Course from "../Models/course.model.js";
import Enrollment from "../Models/enrolment.model.js";
import User from "../Models/user.model.js";
import { createBulkNotifications, createNotification } from "../utils/notify.js";

async function canManageCourse(courseId, userId) {
  const course = await Course.findById(courseId);
  if (!course) return { error: "Course not found", status: 404 };
  const user = await User.findById(userId);
  if (!user) return { error: "User not found", status: 404 };
  if (user.role !== "admin" && course.instructorId.toString() !== userId.toString()) {
    return { error: "Not authorized to manage quizzes for this course", status: 403 };
  }
  return { course, user };
}

export const createQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, moduleId, duration, passingMarks, questions, status } = req.body;
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    const auth = await canManageCourse(courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    const quiz = await Quiz.create({
      title,
      description: description || "",
      courseId,
      moduleId: moduleId || null,
      duration: Number(duration) || 15,
      passingMarks: Number(passingMarks) || 0,
      questions,
      status: status === "published" ? "published" : "draft",
    });

    if (quiz.status === "published") {
      const enrolled = await Enrollment.find({ courseId, status: { $ne: "cancelled" } }).select("studentId");
      await createBulkNotifications(
        enrolled.map((e) => e.studentId),
        {
          title: "New Quiz Available",
          message: `Quiz "${quiz.title}" is now available in "${auth.course.title}".`,
          type: "quiz",
          relatedId: courseId,
        }
      );
    }

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      quiz,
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

export const getCourseQuizzes = async (req, res) => {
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
    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });
    const quizIds = quizzes.map((q) => q._id);
    const myAttempts = await QuizAttempt.find({
      quizId: { $in: quizIds },
      studentId: req.id,
    }).sort({ createdAt: -1 });

    const latestAttemptMap = {};
    for (const att of myAttempts) {
      const k = att.quizId.toString();
      if (!latestAttemptMap[k]) latestAttemptMap[k] = att;
    }

    const enriched = quizzes.map((q) => {
      const obj = q.toObject();
      const totalMarks = obj.questions.reduce((sum, item) => sum + (item.marks || 1), 0);
      if (!isManager) {
        obj.questions = obj.questions.map(({ correctOptionIndex, ...rest }) => rest);
      }
      return {
        ...obj,
        totalMarks,
        questionCount: obj.questions.length,
        latestAttempt: latestAttemptMap[q._id.toString()] || null,
      };
    });

    return res.status(200).json({ success: true, quizzes: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitQuizAttempt = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers } = req.body;
    if (!mongoose.isValidObjectId(quizId)) {
      return res.status(400).json({ success: false, message: "Invalid quiz ID" });
    }
    const quiz = await Quiz.findById(quizId);
    if (!quiz || quiz.status !== "published") {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    const enrollment = await Enrollment.findOne({
      studentId: req.id,
      courseId: quiz.courseId,
      status: { $ne: "cancelled" },
    });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "Please enroll in this course before taking this quiz",
      });
    }

    const answerList = Array.isArray(answers) ? answers : [];
    const answerMap = new Map(
      answerList.map((a) => [String(a.questionId), Number(a.selectedOptionIndex)])
    );

    let score = 0;
    let totalMarks = 0;
    const cleanAnswers = [];
    const breakdown = [];

    for (const q of quiz.questions) {
      const qMarks = q.marks || 1;
      totalMarks += qMarks;
      const selected = answerMap.has(q._id.toString())
        ? answerMap.get(q._id.toString())
        : null;
      const isCorrect = selected !== null && selected === q.correctOptionIndex;
      if (isCorrect) score += qMarks;
      if (selected !== null && selected >= 0) {
        cleanAnswers.push({ questionId: q._id, selectedOptionIndex: selected });
      }
      breakdown.push({
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        marksAwarded: isCorrect ? qMarks : 0,
        marks: qMarks,
      });
    }

    const isPassed = score >= quiz.passingMarks;
    const attempt = await QuizAttempt.create({
      studentId: req.id,
      quizId,
      answers: cleanAnswers,
      score,
      totalMarks,
      isPassed,
      startedAt: new Date(),
      submittedAt: new Date(),
      status: "evaluated",
    });

    await createNotification({
      recipientId: req.id,
      title: isPassed ? "Quiz Passed!" : "Quiz Completed",
      message: `You scored ${score}/${totalMarks} on "${quiz.title}".`,
      type: "quiz",
      relatedId: quiz.courseId,
    });

    return res.status(201).json({
      success: true,
      message: isPassed
        ? `Congratulations! You passed with ${score}/${totalMarks}`
        : `You scored ${score}/${totalMarks}. Passing marks: ${quiz.passingMarks}`,
      attempt,
      breakdown,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateQuizStatus = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { status } = req.body;
    if (!["draft", "published"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    const auth = await canManageCourse(quiz.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    quiz.status = status;
    await quiz.save();
    return res.status(200).json({ success: true, message: `Quiz ${status}`, quiz });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: "Quiz not found" });
    }
    const auth = await canManageCourse(quiz.courseId, req.id);
    if (auth.error) {
      return res.status(auth.status).json({ success: false, message: auth.error });
    }
    await Promise.all([
      QuizAttempt.deleteMany({ quizId }),
      Quiz.findByIdAndDelete(quizId),
    ]);
    return res.status(200).json({ success: true, message: "Quiz deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
