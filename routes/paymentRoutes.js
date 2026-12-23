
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
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public SSLCommerz callbacks.
// These verify successful payments with the gateway server-side.
router.post("/success", paymentSuccess);
router.post("/fail", paymentFail);
router.post("/cancel", paymentCancel);
router.post("/ipn", paymentIPN);

// Authenticated buyer routes.
router.post(
  "/initiate/:orderId",
  verifyToken,
  authorizeRoles("user"),
  initiatePayment
);

router.get(
  "/my-payments",
  verifyToken,
  authorizeRoles("user"),
  getMyPayments
);

export default router;
