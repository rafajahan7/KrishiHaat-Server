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
  getBatchOrders,
} from "../controllers/batchController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { verifyOperator } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public: Get all open harvest batches
router.get("/", getOpenBatches);

// Operator: Get own batch statistics
router.get(
  "/my-stats",
  verifyToken,
  verifyOperator,
  getMyBatchStats
);

// Operator: Get own batches
router.get(
  "/my-batches",
  verifyToken,
  verifyOperator,
  getMyBatches
);

// Operator: Create a batch (verified operators only)
router.post(
  "/",
  verifyToken,
  verifyOperator,
  createBatch
);

// Operator: Delete own batch
router.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  deleteMyBatch
);

// Operator: Update own batch
router.patch(
  "/:id",
  verifyToken,
  verifyOperator,
  updateMyBatch
);

// Operator: Update batch status
router.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  updateBatchStatus
);

// Operator: Get orders for an owned batch
router.get(
  "/:id/orders",
  verifyToken,
  verifyOperator,
  getBatchOrders
);

// Public: Get a single batch by ID
router.get("/:id", getBatchById);

export default router;