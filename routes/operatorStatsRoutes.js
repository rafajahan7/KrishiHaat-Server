import express from "express";

import { getMyBatchStats } from "../controllers/batchController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyOperator } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/stats", verifyToken, verifyOperator, getMyBatchStats);

export default router;