
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
  getAllUsers,
  getPendingOperators,
  verifyOperator,
  updateOperatorVerification,
} from "../controllers/operatorController.js";

const router = express.Router();

// Get all users (Admin only)
router.get(
  "/users",
  verifyToken,
  authorizeRoles("admin"),
  getAllUsers
);

// Get operators waiting for verification
router.get(
  "/pending",
  verifyToken,
  authorizeRoles("admin"),
  getPendingOperators
);

// Verify an operator (existing route)
router.patch(
  "/verify/:id",
  verifyToken,
  authorizeRoles("admin"),
  verifyOperator
);

// Verify or revoke operator verification
router.patch(
  "/verification/:id",
  verifyToken,
  authorizeRoles("admin"),
  updateOperatorVerification
);

export default router;
