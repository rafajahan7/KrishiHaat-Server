
import { getDB } from "../config/db.js";

// Buyer: authenticated users with the user role
export const verifyUser = async (req, res, next) => {
  try {
    if (!req.user?.email) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const db = getDB();

    const user = await db.collection("user").findOne({
      email: req.user.email,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if ((user.role || "user") !== "user") {
      return res.status(403).json({
        success: false,
        message: "Access restricted to buyer accounts.",
      });
    }

    req.user = {
      ...req.user,
      role: user.role || "user",
      isVerified: user.isVerified ?? false,
    };

    next();
  } catch (error) {
    console.error("User role verification failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify user permissions.",
    });
  }
};

// Operator: authenticated operators with admin verification
export const verifyOperator = async (req, res, next) => {
  try {
    if (!req.user?.email) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const db = getDB();

    const user = await db.collection("user").findOne({
      email: req.user.email,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if (user.role !== "operator") {
      return res.status(403).json({
        success: false,
        message: "Only operators can access this resource.",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Your operator account must be verified by an admin first.",
      });
    }

    req.user = {
      ...req.user,
      role: user.role,
      isVerified: user.isVerified,
    };

    next();
  } catch (error) {
    console.error("Operator role verification failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify operator permissions.",
    });
  }
};

// Admin: authenticated administrators only
export const verifyAdmin = async (req, res, next) => {
  try {
    if (!req.user?.email) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const db = getDB();

    const user = await db.collection("user").findOne({
      email: req.user.email,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator access required.",
      });
    }

    req.user = {
      ...req.user,
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Admin role verification failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify administrator permissions.",
    });
  }
};

// Backward compatibility for existing routes
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};

// Backward compatibility for existing routes
export const requireVerifiedOperator = verifyOperator;
