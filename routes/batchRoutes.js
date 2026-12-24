
import express from "express";

import {
  getOpenBatches,
  getBatchById,
  getMyBatches,
  createBatch,
  getMyBatchStats,
  updateMyBatch,
  updateBatchStatus,
  deleteMyBatch,
} from "../controllers/batchController.js";

import { verifyToken } from "../middleware/verifyToken.js";

import {
  authorizeRoles,
  requireVerifiedOperator,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public: Get all available harvest batches
router.get("/", getOpenBatches);

// Operator: Get batch statistics
router.get(
  "/my-stats",
  verifyToken,
  authorizeRoles("operator"),
  getMyBatchStats
);

// Operator: Get own batches
router.get(
  "/my-batches",
  verifyToken,
  authorizeRoles("operator"),
  getMyBatches
);

// Operator: Create a batch (verified operators only)
router.post(
  "/",
  verifyToken,
  requireVerifiedOperator,
  createBatch
);

// Operator: Delete own batch when no protected orders exist
router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("operator"),
  deleteMyBatch
);

// Operator: Edit own open batch
router.patch(
  "/:id",
  verifyToken,
  authorizeRoles("operator"),
  updateMyBatch
);

// Operator: Update batch status
router.patch(
  "/:id/status",
  verifyToken,
  authorizeRoles("operator"),
  updateBatchStatus
);

// Public: Get a single batch by ID
router.get("/:id", getBatchById);

export default router;
