import jwt from "jsonwebtoken";
import User from "../Models/user.model.js";

export async function isAuthenticated(req, res, next) {
  try {
    const cookieToken = req.cookies?.token;
    const authHeader = req.headers?.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      return res.status(401).json({
        message: "Please login first",
        success: false,
      });
    }

    const secretKey = process.env.secret_key;
    if (!secretKey) {
      return res.status(500).json({
        message: "JWT secret is not configured",
        success: false,
      });
    }

    const decoded = jwt.verify(token, secretKey);

    const user = await User.findById(decoded.userId).select("-password");
    if (!user) {
      return res.status(401).json({
        message: "User account no longer exists",
        success: false,
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        message: "Your account is suspended",
        success: false,
      });
    }

    req.id = decoded.userId;
    req.user = user;

    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
      success: false,
    });
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const cookieToken = req.cookies?.token;
    const authHeader = req.headers?.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const token = cookieToken || bearerToken;

    if (!token || !process.env.secret_key) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.secret_key);
    const user = await User.findById(decoded.userId).select("-password");
    if (user && user.status === "active") {
      req.id = decoded.userId;
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to perform this action",
        success: false,
      });
    }
    next();
  };
}

export default isAuthenticated;
