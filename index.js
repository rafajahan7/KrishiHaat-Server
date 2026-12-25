
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";

import cropRoutes from "./routes/cropRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import roleTestRoutes from "./routes/roleTestRoutes.js";
import operatorRoutes from "./routes/operatorRoutes.js";
import batchRoutes from "./routes/batchRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import operatorStatsRoutes from "./routes/operatorStatsRoutes.js";

dotenv.config();

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:3000",
  "https://krishi-haat-green.vercel.app",
].filter(Boolean);

console.log("Allowed CORS origins:", allowedOrigins);

app.use(
  cors({
    origin: (origin, callback) => {
      console.log("Incoming request origin:", origin);

      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked CORS origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/api/crops", cropRoutes);
app.use("/api/test", testRoutes);
app.use("/api/role-test", roleTestRoutes);
app.use("/api/operators", operatorRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/operator", operatorStatsRoutes);

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.send("KrishiHaat API is running!");
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat backend is healthy!",
  });
});

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`KrishiHaat server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
