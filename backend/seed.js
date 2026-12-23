import "./config/env.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDb from "./config/db.js";
import User from "./Models/user.model.js";
import Course from "./Models/course.model.js";
import Module from "./Models/module.model.js";
import Lesson from "./Models/lesson.model.js";
import Quiz from "./Models/quiz.model.js";
import Assignment from "./Models/assignment.model.js";
import Enrollment from "./Models/enrolment.model.js";
import Notification from "./Models/notification.model.js";

async function ensureUser({ fullName, email, password, role }) {
  let user = await User.findOne({ email });
  if (!user) {
    const hashedPassword = await bcrypt.hash(password, 10);
    user = await User.create({ fullName, email, password: hashedPassword, role });
    console.log(`Created ${role}: ${email}`);
  } else {
    console.log(`Already exists (${role}): ${email}`);
  }
  return user;
}

async function seed() {
  const connected = await connectDb();
  if (!connected) {
    console.error("Cannot seed without MongoDB connection.");
    process.exit(1);
  }

  await ensureUser({
    fullName: "Admin User",
    email: "admin@learnhub.com",
    password: "Password123!",
    role: "admin",
  });

  const instructor = await ensureUser({
    fullName: "Alex Rivera",
    email: "instructor@learnhub.com",
    password: "Password123!",
    role: "instructor",
  });

  const student = await ensureUser({
    fullName: "Priya Sharma",
    email: "student@learnhub.com",
    password: "Password123!",
    role: "student",
  });

  const existingCourse = await Course.findOne({
    title: "Full-Stack JavaScript & Node.js Mastery",
  });

  if (!existingCourse) {
    const course = await Course.create({
      title: "Full-Stack JavaScript & Node.js Mastery",
      description:
        "Learn modern JavaScript, Express.js REST APIs, MongoDB schema design, authentication with JWT cookies, and building clean responsive web interfaces from scratch.",
      instructorId: instructor._id,
      category: "Web Development",
      level: "intermediate",
      price: 49,
      status: "published",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
    });

    const mod1 = await Module.create({
      title: "Foundations of Node.js & Express",
      description: "Understand the runtime, routing, middleware, and RESTful API design.",
      courseId: course._id,
      order: 1,
    });

    const mod2 = await Module.create({
      title: "MongoDB, Mongoose & Authentication",
      description: "Design relational-style schemas, hash passwords, and secure routes with JWT.",
      courseId: course._id,
      order: 2,
    });

    await Lesson.insertMany([
      {
        title: "Welcome & Project Architecture",
        description: "Overview of how a production Express + MongoDB LMS is structured.",
        courseId: course._id,
        moduleId: mod1._id,
        order: 1,
        type: "article",
        duration: 12,
        isPreview: true,
        content:
          "A clean backend separates concerns into Models (database schemas), Controllers (business logic), Routes (HTTP endpoints), Middleware (auth & validation), and Config (database connections).\n\nIn this course you will trace every request from the browser through Express middleware, into Mongoose, and back to a responsive dashboard.",
      },
      {
        title: "REST API Design & Middleware",
        description: "Learn HTTP methods, status codes, and Express error handling.",
        courseId: course._id,
        moduleId: mod1._id,
        order: 2,
        type: "article",
        duration: 18,
        isPreview: false,
        content:
          "REST APIs map CRUD operations to HTTP verbs:\n• GET retrieves resources\n• POST creates new records\n• PUT/PATCH updates records\n• DELETE removes records\n\nAlways return consistent JSON envelopes like { success, message, data } and appropriate status codes (200, 201, 400, 401, 403, 404, 500).",
      },
      {
        title: "Mongoose Schemas & Indexes",
        description: "Modeling Users, Courses, Modules, Lessons, and Enrollments.",
        courseId: course._id,
        moduleId: mod2._id,
        order: 1,
        type: "article",
        duration: 22,
        isPreview: false,
        content:
          "Compound unique indexes prevent duplicate enrollments ({ studentId: 1, courseId: 1 }) and enforce unique lesson ordering within each module ({ moduleId: 1, order: 1 }).\n\nUse select: false on password fields so sensitive hashes are never leaked accidentally.",
      },
      {
        title: "JWT Authentication with HTTP-Only Cookies",
        description: "Secure user sessions without exposing tokens to XSS.",
        courseId: course._id,
        moduleId: mod2._id,
        order: 2,
        type: "article",
        duration: 20,
        isPreview: false,
        content:
          "When a user logs in, verify their bcrypt password hash, sign a JWT containing the userId, and attach it as an httpOnly, sameSite cookie.\n\nProtected routes run isAuthenticated middleware to verify the cookie and attach req.id and req.user.",
      },
    ]);

    await Assignment.create({
      title: "Design Your Own LMS Endpoint",
      description:
        "Write a brief specification (or link to a GitHub gist) describing a new REST endpoint you would add to this LMS, including HTTP method, path, request body, auth rules, and response payload.",
      courseId: course._id,
      moduleId: mod1._id,
      instructorId: instructor._id,
      totalMarks: 25,
      allowedSubmissionTypes: ["text", "link"],
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: "published",
    });

    await Quiz.create({
      title: "Backend Architecture Checkpoint",
      description: "Test your understanding of Express, Mongoose, and JWT authentication.",
      courseId: course._id,
      moduleId: mod2._id,
      duration: 10,
      passingMarks: 2,
      status: "published",
      questions: [
        {
          questionText: "Which HTTP status code indicates a resource was successfully created?",
          options: ["200 OK", "201 Created", "204 No Content", "401 Unauthorized"],
          correctOptionIndex: 1,
          marks: 1,
        },
        {
          questionText: "Why do we set `select: false` on the User password field in Mongoose?",
          options: [
            "To skip saving the password",
            "To encrypt the password automatically",
            "To prevent accidentally returning password hashes in queries",
            "To allow empty passwords",
          ],
          correctOptionIndex: 2,
          marks: 1,
        },
        {
          questionText: "Which cookie flag stops client-side JavaScript from reading the JWT cookie?",
          options: ["httpOnly", "maxAge", "path", "domain"],
          correctOptionIndex: 0,
          marks: 1,
        },
      ],
    });

    await Enrollment.create({
      studentId: student._id,
      courseId: course._id,
      status: "active",
    });

    await Notification.create({
      recipientId: student._id,
      title: "Welcome to LearnHub LMS",
      message: `You are enrolled in "${course.title}". Jump into Module 1 whenever you are ready!`,
      type: "enrollment",
      relatedId: course._id,
    });

    console.log(`Created sample course: ${course.title}`);
  }

  const existingCourse2 = await Course.findOne({
    title: "UI/UX Design Essentials for Developers",
  });

  if (!existingCourse2) {
    const c2 = await Course.create({
      title: "UI/UX Design Essentials for Developers",
      description:
        "Master layout hierarchy, accessible color systems, spacing rhythm, typography scales, and practical component design that makes your full-stack apps feel effortless.",
      instructorId: instructor._id,
      category: "Design",
      level: "beginner",
      price: 0,
      status: "published",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=80",
    });

    const m = await Module.create({
      title: "Visual Hierarchy & Spacing",
      description: "Give every screen breathing room and a clear focal point.",
      courseId: c2._id,
      order: 1,
    });

    await Lesson.create({
      title: "The 8px Spacing Grid",
      description: "Why consistent spacing instantly elevates interface polish.",
      courseId: c2._id,
      moduleId: m._id,
      order: 1,
      type: "article",
      duration: 10,
      isPreview: true,
      content:
        "Using multiples of 4px and 8px for padding, margins, and gaps creates visual harmony without guesswork. Group related elements tightly and separate distinct sections generously.",
    });

    console.log(`Created sample course: ${c2.title}`);
  }

  console.log("\nSeed complete! Demo accounts (password: Password123!):");
  console.log("  Admin:      admin@learnhub.com");
  console.log("  Instructor: instructor@learnhub.com");
  console.log("  Student:    student@learnhub.com");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
