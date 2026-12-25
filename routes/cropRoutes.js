
import express from "express";

import {
  getActiveCrops,
  getAllCrops,
  createCrop,
  updateCrop,
  deleteCrop,
} from "../controllers/cropController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { verifyAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public: Get active crops
router.get("/", getActiveCrops);

// Admin: Get all crops
router.get("/admin/all", verifyToken, verifyAdmin, getAllCrops);

// Admin: Create a crop
router.post("/", verifyToken, verifyAdmin, createCrop);

// Admin: Update a crop
router.patch("/:id", verifyToken, verifyAdmin, updateCrop);

// Admin: Delete (deactivate) a crop
router.delete("/:id", verifyToken, verifyAdmin, deleteCrop);

export default router;
