
import { getDB } from "../config/db.js";
import { ObjectId } from "mongodb";

// Get all users for Admin User Management
export const getAllUsers = async (req, res) => {
  try {
    const db = getDB();

    const { role, search } = req.query;

    const filter = {};

    // Allow only supported roles
    if (role && ["user", "operator", "admin"].includes(role)) {
      filter.role = role;
    }

    // Search by name, email, or farm name
    if (search && typeof search === "string") {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { farmName: searchRegex },
      ];
    }

    const users = await db
      .collection("user")
      .find(filter, {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          phone: 1,
          district: 1,
          address: 1,
          farmName: 1,
          isVerified: 1,
          createdAt: 1,
          image: 1,
        },
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get all users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve users.",
    });
  }
};

// Get pending operators
export const getPendingOperators = async (req, res) => {
  try {
    const db = getDB();

    const operators = await db
      .collection("user")
      .find(
        { role: "operator", isVerified: { $ne: true } },
        {
          projection: {
            name: 1,
            email: 1,
            phone: 1,
            district: 1,
            farmName: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: operators.length,
      data: operators,
    });
  } catch (error) {
    console.error("Get pending operators error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve pending operators.",
    });
  }
};

// Verify or unverify an operator
export const updateOperatorVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid operator ID.",
      });
    }

    if (typeof isVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isVerified must be true or false.",
      });
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      {
        _id: new ObjectId(id),
        role: "operator",
      },
      {
        $set: {
          isVerified,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Operator not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Operator verified successfully!"
        : "Operator verification revoked successfully.",
    });
  } catch (error) {
    console.error("Update operator verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update operator verification.",
    });
  }
};

// Keep the existing verification handler for compatibility
export const verifyOperator = async (req, res) => {
  req.body = { ...req.body, isVerified: true };
  return updateOperatorVerification(req, res);
};
