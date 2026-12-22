
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { getProtectedData } from "../controllers/testController.js";

const router = express.Router();

router.get("/protected", verifyToken, getProtectedData);

export default router;
