import mongoose from "mongoose";
import User from "../Models/user.model.js";
import Course from "../Models/course.model.js";
import Enrollment from "../Models/enrolment.model.js";
import LessonProgress from "../Models/lessonProgress.model.js";
import QuizAttempt from "../Models/quizAttempt.model.js";
import AssignmentSubmission from "../Models/assignmentSubmission.model.js";
import Notification from "../Models/notification.model.js";
import bcrypt from "bcryptjs";

// 1. CHANGE PASSWORD
export async function changePassword(req, res) {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        message: "Old password and new password are required",
        success: false,
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters",
        success: false,
      });
    }

    const user = await User.findById(req.id).select("+password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Old password is incorrect",
        success: false,
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
      success: true,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 2. UPDATE PROFILE
export async function updateProfile(req, res) {
  try {
    const { fullName, email, avatarUrl } = req.body;

    const user = await User.findById(req.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    if (fullName !== undefined) user.fullName = fullName.trim();

    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase().trim();
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: req.id },
      });

      if (existingUser) {
        return res.status(400).json({
          message: "Email already exists",
          success: false,
        });
      }

      user.email = normalizedEmail;
    }

    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl.trim();

    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully",
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstMessage =
        Object.values(error.errors)[0]?.message || "Validation failed";
      return res.status(400).json({
        message: firstMessage,
        success: false,
      });
    }

    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 3. DELETE USER (ADMIN ONLY)
export async function deleteUser(req, res) {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
        success: false,
      });
    }

    const loggedInUser = await User.findById(req.id);
    if (!loggedInUser) {
      return res.status(404).json({
        message: "Logged-in user not found",
        success: false,
      });
    }

    if (loggedInUser.role !== "admin") {
      return res.status(403).json({
        message: "Only admin can delete users",
        success: false,
      });
    }

    if (loggedInUser._id.toString() === userId) {
      return res.status(400).json({
        message: "Admin cannot delete their own account",
        success: false,
      });
    }

    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    await Promise.all([
      Enrollment.deleteMany({ studentId: userId }),
      LessonProgress.deleteMany({ studentId: userId }),
      QuizAttempt.deleteMany({ studentId: userId }),
      AssignmentSubmission.deleteMany({ studentId: userId }),
      Notification.deleteMany({ recipientId: userId }),
    ]);

    return res.status(200).json({
      message: "User deleted successfully",
      success: true,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 4. UPDATE USER STATUS (ADMIN ONLY)
export async function updateUserStatus(req, res) {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
        success: false,
      });
    }

    if (!["active", "suspended"].includes(status)) {
      return res.status(400).json({
        message: "Status must be active or suspended",
        success: false,
      });
    }

    const loggedInUser = await User.findById(req.id);
    if (!loggedInUser || loggedInUser.role !== "admin") {
      return res.status(403).json({
        message: "Only admin can update user status",
        success: false,
      });
    }

    if (loggedInUser._id.toString() === userId && status === "suspended") {
      return res.status(400).json({
        message: "Admin cannot suspend their own account",
        success: false,
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: `User ${status === "active" ? "activated" : "suspended"} successfully`,
      success: true,
      user,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 5. UPDATE USER ROLE (ADMIN ONLY)
export async function updateUserRole(req, res) {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
        success: false,
      });
    }

    if (!["student", "instructor", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
        success: false,
      });
    }

    const loggedInUser = await User.findById(req.id);
    if (!loggedInUser || loggedInUser.role !== "admin") {
      return res.status(403).json({
        message: "Only admin can change user roles",
        success: false,
      });
    }

    if (loggedInUser._id.toString() === userId && role !== "admin") {
      return res.status(400).json({
        message: "Admin cannot remove their own admin role",
        success: false,
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "User role updated successfully",
      success: true,
      user,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 6. ADMIN DASHBOARD STATS
export async function getAdminStats(req, res) {
  try {
    const loggedInUser = await User.findById(req.id);
    if (!loggedInUser || loggedInUser.role !== "admin") {
      return res.status(403).json({
        message: "Only admin can access platform stats",
        success: false,
      });
    }

    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      pendingCourses,
      totalEnrollments,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "instructor" }),
      Course.countDocuments(),
      Course.countDocuments({ status: "published" }),
      Course.countDocuments({ status: "pending" }),
      Enrollment.countDocuments({ status: { $ne: "cancelled" } }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalStudents,
        totalInstructors,
        totalCourses,
        publishedCourses,
        pendingCourses,
        totalEnrollments,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}
