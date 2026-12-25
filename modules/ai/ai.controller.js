
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { generateBatchDescription } from "./ai.service.js";

export async function generateDescription(req, res) {
  try {
    const { cropId, district, quality, keywords } = req.body;

    if (
      typeof cropId !== "string" ||
      !ObjectId.isValid(cropId) ||
      typeof district !== "string" ||
      !district.trim() ||
      typeof quality !== "string" ||
      !quality.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid crop, district, and quality details.",
      });
    }

    if (
      district.length > 100 ||
      quality.length > 500 ||
      (keywords !== undefined &&
        (typeof keywords !== "string" || keywords.length > 300))
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Some input fields are invalid or exceed the allowed length.",
      });
    }

    const db = getDB();

    const crop = await db.collection("crops").findOne({
      _id: new ObjectId(cropId),
      isActive: true,
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message:
          "Selected crop was not found or is currently inactive.",
      });
    }

    const description = await generateBatchDescription({
      cropName: crop.name,
      category: crop.category,
      season: crop.season,
      cropInformation: crop.description,
      district: district.trim(),
      quality: quality.trim(),
      keywords: keywords?.trim() || "",
    });

    return res.status(200).json({
      success: true,
      message: "Harvest description generated successfully!",
      data: { description },
    });
  } catch (error) {
    console.error("AI description generation error:", {
      name: error?.name,
      message: error?.message,
      status: error?.status || error?.statusCode,
    });

    const message = (error?.message || "").toLowerCase();
    const status = error?.status || error?.statusCode;

    if (
      status === 429 ||
      message.includes("quota") ||
      message.includes("rate limit")
    ) {
      return res.status(429).json({
        success: false,
        message:
          "The AI service has reached its usage limit. Please try again later.",
      });
    }

    if (
      status === 503 ||
      message.includes("503") ||
      message.includes("high demand") ||
      message.includes("unavailable")
    ) {
      return res.status(503).json({
        success: false,
        message:
          "The AI service is temporarily busy. Please try again in a moment.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "We couldn't generate your description right now. Please try again.",
    });
  }
}
