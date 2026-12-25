
import express from "express";

import { verifyToken } from "../../middleware/verifyToken.js";
import { requireVerifiedOperator } from "../../middleware/roleMiddleware.js";

import { generateDescription } from "./ai.controller.js";

const router = express.Router();

// Generate harvest descriptions (verified operators only)
router.post(
  "/generate-description",
  verifyToken,
  requireVerifiedOperator,
  generateDescription
);

export default router;
