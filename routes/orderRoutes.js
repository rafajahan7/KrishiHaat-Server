
import express from "express";

import {
  createOrder,
  getMyOrders,
  getMyOrderStats,
  getOperatorBatchOrders,
} from "../controllers/orderController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import {
  verifyUser,
  verifyOperator,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// Buyer dashboard statistics
router.get(
  "/my-stats",
  verifyToken,
  verifyUser,
  getMyOrderStats
);

// Operator: Get orders for a specific batch
router.get(
  "/operator/batch/:id",
  verifyToken,
  verifyOperator,
  getOperatorBatchOrders
);

// Create a pre-order (buyer only)
router.post(
  "/",
  verifyToken,
  verifyUser,
  createOrder
);

// Assignment-required: Get logged-in buyer's orders
router.get(
  "/my",
  verifyToken,
  verifyUser,
  getMyOrders
);

// Backward compatibility with existing frontend
router.get(
  "/my-orders",
  verifyToken,
  verifyUser,
  getMyOrders
);

export default router;
