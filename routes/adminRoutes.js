
import express from "express";

import {
  getAdminStats,
  getAllBatches,
  getAllTransactions,
} from "../controllers/adminController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Admin dashboard statistics
router.get(
  "/stats",
  verifyToken,
  authorizeRoles("admin"),
  getAdminStats
);

// Get all harvest batches
router.get(
  "/batches",
  verifyToken,
  authorizeRoles("admin"),
  getAllBatches
);

// Get all payment transactions
router.get(
  "/transactions",
  verifyToken,
  authorizeRoles("admin"),
  getAllTransactions
);

export default router;
