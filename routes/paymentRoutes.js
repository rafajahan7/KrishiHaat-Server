import express from "express";

import {
  getMyPayments,
  initiatePayment,
} from "../controllers/paymentController.js";

import {
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIPN,
} from "../controllers/paymentCallbackController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { verifyUser } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public SSLCommerz callbacks.
// Payment validity must be verified server-side.
router.post("/success", paymentSuccess);
router.post("/fail", paymentFail);
router.post("/cancel", paymentCancel);
router.post("/ipn", paymentIPN);

// Authenticated buyer: Initiate payment
router.post(
  "/initiate/:orderId",
  verifyToken,
  verifyUser,
  initiatePayment
);

// Authenticated buyer: Get own payments (required API path)
router.get(
  "/my",
  verifyToken,
  verifyUser,
  getMyPayments
);

// Backward compatibility with existing frontend requests
router.get(
  "/my-payments",
  verifyToken,
  verifyUser,
  getMyPayments
);

export default router;