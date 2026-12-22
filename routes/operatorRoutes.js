
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
  getPendingOperators,
  verifyOperator,
} from "../controllers/operatorController.js";

const router = express.Router();

// Get all operators waiting for verification
router.get(
  "/pending",
  verifyToken,
  authorizeRoles("admin"),
  getPendingOperators
);

// Verify an operator
router.patch(
  "/verify/:id",
  verifyToken,
  authorizeRoles("admin"),
  verifyOperator
);

export default router;
