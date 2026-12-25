import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";
import { verifyAdmin } from "../middleware/roleMiddleware.js";

import {
  getAllUsers,
  getPendingOperators,
  verifyOperator as verifyOperatorController,
  updateOperatorVerification,
} from "../controllers/operatorController.js";

const router = express.Router();

// Admin: Get all users
router.get(
  "/users",
  verifyToken,
  verifyAdmin,
  getAllUsers
);

// Admin: Get operators waiting for verification
router.get(
  "/pending",
  verifyToken,
  verifyAdmin,
  getPendingOperators
);

// Admin: Verify an operator
router.patch(
  "/verify/:id",
  verifyToken,
  verifyAdmin,
  verifyOperatorController
);

// Admin: Verify or revoke operator verification
router.patch(
  "/verification/:id",
  verifyToken,
  verifyAdmin,
  updateOperatorVerification
);

export default router;