
import express from "express";

import {
  getAdminStats,
  getAllBatches,
  getAllTransactions,
} from "../controllers/adminController.js";

import {
  getAllUsers,
  verifyOperator as verifyOperatorController,
} from "../controllers/operatorController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { verifyAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Admin dashboard statistics
router.get("/stats", verifyToken, verifyAdmin, getAdminStats);

// Get all users
router.get("/users", verifyToken, verifyAdmin, getAllUsers);

// Verify an operator
router.patch(
  "/users/:id/verify",
  verifyToken,
  verifyAdmin,
  verifyOperatorController
);

// Get all harvest batches
router.get("/batches", verifyToken, verifyAdmin, getAllBatches);

// Get all payments
router.get("/payments", verifyToken, verifyAdmin, getAllTransactions);

// Keep the existing endpoint for compatibility
router.get("/transactions", verifyToken, verifyAdmin, getAllTransactions);

export default router;
