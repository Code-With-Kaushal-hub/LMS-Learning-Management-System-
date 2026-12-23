import User from "../Models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createNotification } from "../utils/notify.js";

function formatUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    status: user.status,
    createdAt: user.createdAt,
  };
}

// 1. REGISTER USER
export async function register(req, res) {
  try {
    const { email, fullName, password, role } = req.body;

    if (!email || !fullName || !password) {
      return res.status(400).json({
        message: "All fields are required",
        success: false,
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
        success: false,
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        message: "User already registered with this email",
        success: false,
      });
    }

    // Only allow student or instructor self-registration (never admin)
    const allowedRoles = ["student", "instructor"];
    const assignedRole = allowedRoles.includes(role) ? role : "student";

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      email: normalizedEmail,
      fullName: fullName.trim(),
      password: hashedPassword,
      role: assignedRole,
    });

    await createNotification({
      recipientId: newUser._id,
      title: "Welcome to LearnHub LMS",
      message: `Hi ${newUser.fullName}, your ${newUser.role} account is ready. Explore courses to get started!`,
      type: "system",
      relatedId: newUser._id,
    });

    const secret_key = process.env.secret_key;
    if (secret_key) {
      const token = jwt.sign({ userId: newUser._id }, secret_key, {
        expiresIn: "1d",
      });

      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
        maxAge: 24 * 60 * 60 * 1000,
      });
    }

    return res.status(201).json({
      message: "User created successfully",
      success: true,
      user: formatUser(newUser),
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

// 2. LOGIN USER
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const secret_key = process.env.secret_key;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
        success: false,
      });
    }

    if (!secret_key) {
      return res.status(500).json({
        message: "JWT secret is not configured",
        success: false,
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!existingUser) {
      return res.status(401).json({
        message: "Invalid email or password",
        success: false,
      });
    }

    if (existingUser.status !== "active") {
      return res.status(403).json({
        message: "Your account is suspended",
        success: false,
      });
    }

    const validPassword = await bcrypt.compare(password, existingUser.password);

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid email or password",
        success: false,
      });
    }

    const token = jwt.sign({ userId: existingUser._id }, secret_key, {
      expiresIn: "1d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Login successful",
      success: true,
      user: formatUser(existingUser),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 3. LOGOUT USER
export async function logout(req, res) {
  try {
    return res
      .clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
      })
      .status(200)
      .json({
        message: "User logged out successfully",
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

// 4. GET CURRENT LOGGED-IN USER
export async function getMe(req, res) {
  try {
    const user = await User.findById(req.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully",
      success: true,
      user: formatUser(user),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}

// 5. GET ALL USERS (ADMIN ONLY)
export async function getAllUser(req, res) {
  try {
    const loggedInUser = await User.findById(req.id);

    if (!loggedInUser) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    if (loggedInUser.role !== "admin") {
      return res.status(403).json({
        message: "Only admin can view all users",
        success: false,
      });
    }

    const allUser = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Users fetched successfully",
      success: true,
      allUser,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
}
