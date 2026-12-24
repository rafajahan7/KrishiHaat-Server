
import express from "express";
import { uploadProfileImage } from "../controllers/uploadController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.post(
  "/profile-image",
  verifyToken,
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  uploadProfileImage
);

export default router;
