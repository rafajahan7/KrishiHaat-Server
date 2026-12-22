
import express from "express";

import {
  getActiveCrops,
  getAllCrops,
  createCrop,
  updateCrop,
} from "../controllers/cropController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public: Get active crops
router.get("/", getActiveCrops);

// Admin: Get all crops, including inactive ones
router.get(
  "/admin/all",
  verifyToken,
  authorizeRoles("admin"),
  getAllCrops
);

// Admin: Create a crop
router.post(
  "/",
  verifyToken,
  authorizeRoles("admin"),
  createCrop
);

// Admin: Update crop details or activation status
router.patch(
  "/:id",
  verifyToken,
  authorizeRoles("admin"),
  updateCrop
);

export default router;
