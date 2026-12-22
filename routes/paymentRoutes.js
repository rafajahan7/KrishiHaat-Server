
import express from "express";

import { getMyPayments } from "../controllers/paymentController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Get payment history (buyer only)
router.get(
  "/my-payments",
  verifyToken,
  authorizeRoles("user"),
  getMyPayments
);

export default router;
