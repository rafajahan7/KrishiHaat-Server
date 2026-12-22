
import { jwtVerify, createRemoteJWKSet } from "jose";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

const authURL = process.env.BETTER_AUTH_URL;

if (!authURL) {
  throw new Error("BETTER_AUTH_URL is missing from backend .env");
}

const JWKS = createRemoteJWKSet(
  new URL("/api/auth/jwks", authURL)
);

export async function verifyToken(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please provide a valid token.",
      });
    }

    const token = authorization.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is missing.",
      });
    }

    const { payload } = await jwtVerify(token, JWKS, {
      issuer: authURL,
      audience: authURL,
    });

    if (!payload.sub || !payload.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    if (!ObjectId.isValid(payload.sub)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const db = getDB();

    // Better Auth user collection uses ObjectId in this setup
    const user = await db.collection("user").findOne({
      _id: new ObjectId(payload.sub),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

   req.user = {
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role || "user",
  isVerified: user.isVerified ?? false,
  district: user.district || "",
  farmName: user.farmName || "",
};

    next();
  } catch (error) {
    console.error("JWT verification failed:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
}
