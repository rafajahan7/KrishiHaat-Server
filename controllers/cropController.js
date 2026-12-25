
import { getDB } from "../config/db.js";
import { ObjectId } from "mongodb";

// Get all active crops (public API)
export const getActiveCrops = async (req, res) => {
  try {
    const db = getDB();

    const crops = await db
      .collection("crops")
      .find({ isActive: true })
      .sort({ name: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: crops.length,
      data: crops,
    });
  } catch (error) {
    console.error("Get active crops error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve crops.",
    });
  }
};

// Admin: Get all crops, including inactive ones
export const getAllCrops = async (req, res) => {
  try {
    const db = getDB();

    const crops = await db
      .collection("crops")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: crops.length,
      data: crops,
    });
  } catch (error) {
    console.error("Get all crops error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve crops.",
    });
  }
};

// Admin: Create a new crop
export const createCrop = async (req, res) => {
  try {
    const { name, category, image, season, description } = req.body;

    if (
      !name?.trim() ||
      !category?.trim() ||
      !season?.trim() ||
      !description?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, category, season, and description are required.",
      });
    }

    const db = getDB();

    const crop = {
      name: name.trim(),
      category: category.trim(),
      image: image?.trim() || "",
      season: season.trim(),
      description: description.trim(),
      isActive: true,
      createdAt: new Date(),
    };

    const result = await db.collection("crops").insertOne(crop);

    res.status(201).json({
      success: true,
      message: "Crop created successfully!",
      data: {
        _id: result.insertedId,
        ...crop,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This crop already exists.",
      });
    }

    console.error("Create crop error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create crop.",
    });
  }
};

// Admin: Update crop information or activation status
export const updateCrop = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, image, season, description, isActive } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Crop name cannot be empty.",
        });
      }
      updates.name = name.trim();
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category cannot be empty.",
        });
      }
      updates.category = category.trim();
    }

    if (image !== undefined) {
      if (typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid image URL.",
        });
      }
      updates.image = image.trim();
    }

    if (season !== undefined) {
      if (typeof season !== "string" || !season.trim()) {
        return res.status(400).json({
          success: false,
          message: "Season cannot be empty.",
        });
      }
      updates.season = season.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Description cannot be empty.",
        });
      }
      updates.description = description.trim();
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
        });
      }
      updates.isActive = isActive;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    updates.updatedAt = new Date();

    const db = getDB();

    const result = await db.collection("crops").updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Crop updated successfully!",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A crop with this name already exists.",
      });
    }

    console.error("Update crop error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update crop.",
    });
  }
};

// Admin: Delete (deactivate) a crop
export const deleteCrop = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const db = getDB();

    const result = await db.collection("crops").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isActive: false,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Crop deleted successfully.",
    });
  } catch (error) {
    console.error("Delete crop error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete crop.",
    });
  }
};

