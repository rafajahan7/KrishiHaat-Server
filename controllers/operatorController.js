
import { getDB } from "../config/db.js";
import { ObjectId } from "mongodb";

export const getPendingOperators = async (req, res) => {
  try {
    const db = getDB();

    const operators = await db
      .collection("user")
      .find(
        { role: "operator", isVerified: false },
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

    res.status(200).json({
      success: true,
      count: operators.length,
      data: operators,
    });
  } catch (error) {
    console.error("Get pending operators error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve pending operators.",
    });
  }
};

// Admin verifies an operator
export const verifyOperator = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid operator ID.",
      });
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      {
        _id: new ObjectId(id),
        role: "operator",
        isVerified: false,
      },
      {
        $set: {
          isVerified: true,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending operator not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Operator verified successfully!",
    });
  } catch (error) {
    console.error("Verify operator error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to verify operator.",
    });
  }
};
