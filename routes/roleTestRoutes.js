
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
  getUserDashboard,
  getOperatorDashboard,
  getAdminDashboard,
} from "../controllers/roleTestController.js";

const router = express.Router();

router.get(
  "/user",
  verifyToken,
  authorizeRoles("user"),
  getUserDashboard
);

router.get(
  "/operator",
  verifyToken,
  authorizeRoles("operator"),
  getOperatorDashboard
);

router.get(
  "/admin",
  verifyToken,
  authorizeRoles("admin"),
  getAdminDashboard
);

export default router;
