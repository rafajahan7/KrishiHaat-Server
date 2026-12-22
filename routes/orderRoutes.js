
import express from "express";

import {
  createOrder,
  getMyOrders,
  getMyOrderStats,
} from "../controllers/orderController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Buyer dashboard statistics
router.get(
  "/my-stats",
  verifyToken,
  authorizeRoles("user"),
  getMyOrderStats
);

// Create a pre-order (buyer only)
router.post(
  "/",
  verifyToken,
  authorizeRoles("user"),
  createOrder
);

// Get orders belonging to the logged-in buyer
router.get(
  "/my-orders",
  verifyToken,
  authorizeRoles("user"),
  getMyOrders
);

export default router;
