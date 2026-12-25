
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

// Get open harvest batches with server-side search, filters,
// sorting and pagination.
export async function getOpenBatches(req, res) {
  try {
    const db = getDB();

    const {
      search = "",
      category = "",
      district = "",
      sort = "newest",
    } = req.query;

    // Pagination.
    const requestedPage = Number(req.query.page) || 1;
    const requestedLimit = Number(req.query.limit) || 9;

    const page = Math.max(1, Math.floor(requestedPage));
    const limit = Math.min(
      100,
      Math.max(1, Math.floor(requestedLimit))
    );

    const skip = (page - 1) * limit;

    const escapeRegex = (value) =>
      value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const query = {
      status: "open",
    };

    // Search by batch title or crop name.
    if (typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(search.trim()),
        "i"
      );

      query.$or = [
        { title: searchRegex },
        { cropName: searchRegex },
      ];
    }

    // Filter by crop category.
    if (typeof category === "string" && category.trim()) {
      query.category = {
        $regex: `^${escapeRegex(category.trim())}$`,
        $options: "i",
      };
    }

    // Filter by district.
    if (typeof district === "string" && district.trim()) {
      query.district = {
        $regex: `^${escapeRegex(district.trim())}$`,
        $options: "i",
      };
    }

    // Server-side sorting.
    const sortOptions = {
      newest: { createdAt: -1 },
      "price-asc": { pricePerKg: 1 },
      "price-desc": { pricePerKg: -1 },
      "harvest-asc": { harvestDate: 1 },
    };

    const selectedSort =
      typeof sort === "string" ? sort : "newest";

    const sortQuery =
      sortOptions[selectedSort] || sortOptions.newest;

    // Fetch current page and total matching records together.
    const [batches, total] = await Promise.all([
      db
        .collection("batches")
        .find(query)
        .sort(sortQuery)
        .skip(skip)
        .limit(limit)
        .toArray(),

      db.collection("batches").countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,

      // New pagination response fields.
      batches,
      total,
      page,
      totalPages,

      // Backward compatibility with existing frontend.
      count: total,
      data: batches,
    });
  } catch (error) {
    console.error("Get open batches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve harvest batches.",
    });
  }
}

// Get one batch by ID.
export async function getBatchById(req, res) {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const db = getDB();

    const batch = await db.collection("batches").findOne({
      _id: new ObjectId(id),
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Harvest batch not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: batch,
    });
  } catch (error) {
    console.error("Get batch details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve batch details.",
    });
  }
}

// Get batches belonging to the logged-in operator.
export async function getMyBatches(req, res) {
  try {
    const db = getDB();

    const batches = await db
      .collection("batches")
      .find({
        operatorEmail: req.user.email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    console.error("Get operator batches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your harvest batches.",
    });
  }
}

// Create a new harvest batch.
export async function createBatch(req, res) {
  try {
    const {
      cropId,
      title,
      description,
      image,
      harvestDate,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    } = req.body;

    if (
      !cropId ||
      !title?.trim() ||
      !description?.trim() ||
      !harvestDate ||
      totalKg === undefined ||
      pricePerKg === undefined ||
      minOrderKg === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required batch information.",
      });
    }

    if (!ObjectId.isValid(cropId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const numericTotalKg = Number(totalKg);
    const numericPrice = Number(pricePerKg);
    const numericMinOrder = Number(minOrderKg);
    const numericDelivery = Number(deliveryCharge ?? 0);

    if (
      !Number.isInteger(numericTotalKg) ||
      !Number.isInteger(numericMinOrder) ||
      numericTotalKg <= 0 ||
      numericMinOrder <= 0 ||
      numericMinOrder > numericTotalKg ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isFinite(numericDelivery) ||
      numericDelivery < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid quantity and pricing information.",
      });
    }

    const parsedHarvestDate = new Date(
      `${harvestDate}T00:00:00.000Z`
    );

    if (
      Number.isNaN(parsedHarvestDate.getTime()) ||
      parsedHarvestDate.toISOString().slice(0, 10) !== harvestDate ||
      harvestDate < new Date().toISOString().slice(0, 10)
    ) {
      return res.status(400).json({
        success: false,
        message: "Harvest date must be today or a future date.",
      });
    }

    const db = getDB();

    const crop = await db.collection("crops").findOne({
      _id: new ObjectId(cropId),
      isActive: true,
    });

    if (!crop) {
      return res.status(400).json({
        success: false,
        message: "Please select an active crop.",
      });
    }

    const batch = {
      cropId: crop._id,
      cropName: crop.name,
      category: crop.category,
      title: title.trim(),
      description: description.trim(),
      image: image?.trim() || crop.image || "",
      district: req.user.district,
      harvestDate,
      totalKg: numericTotalKg,
      availableKg: numericTotalKg,
      pricePerKg: numericPrice,
      minOrderKg: numericMinOrder,
      deliveryCharge: numericDelivery,
      status: "open",
      operatorName: req.user.name,
      operatorEmail: req.user.email,
      farmName: req.user.farmName,
      createdAt: new Date(),
    };

    const result = await db.collection("batches").insertOne(batch);

    return res.status(201).json({
      success: true,
      message: "Harvest batch created successfully.",
      data: {
        ...batch,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create batch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create harvest batch.",
    });
  }
}

// Get statistics for the logged-in operator's dashboard.
export async function getMyBatchStats(req, res) {
  try {
    const db = getDB();
    const operatorEmail = req.user.email;

    const batchStats = await db
      .collection("batches")
      .aggregate([
        {
          $match: { operatorEmail },
        },
        {
          $group: {
            _id: null,
            totalBatches: { $sum: 1 },
            openBatches: {
              $sum: {
                $cond: [{ $eq: ["$status", "open"] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray();

    const orderStats = await db
      .collection("orders")
      .aggregate([
        {
          $match: {
            operatorEmail,
            paymentStatus: "paid",
            status: {
              $in: ["confirmed", "dispatched", "delivered"],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalKgSold: { $sum: "$quantityKg" },
          },
        },
      ])
      .toArray();

    const paymentStats = await db
      .collection("payments")
      .aggregate([
        {
          $match: {
            operatorEmail,
            status: "VALID",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
          },
        },
      ])
      .toArray();

    const stats = {
      totalBatches: batchStats[0]?.totalBatches || 0,
      openBatches: batchStats[0]?.openBatches || 0,
      totalKgSold: orderStats[0]?.totalKgSold || 0,
      totalRevenue: paymentStats[0]?.totalRevenue || 0,
    };

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Get operator dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve operator dashboard statistics.",
    });
  }
}

// Update a harvest batch owned by the logged-in operator.
export async function updateMyBatch(req, res) {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const db = getDB();

    const batch = await db.collection("batches").findOne({
      _id: new ObjectId(id),
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or you do not own this batch.",
      });
    }

    if (batch.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "Only open batches can be edited.",
      });
    }

    const {
      title,
      description,
      image,
      harvestDate,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Batch title cannot be empty.",
        });
      }

      updates.title = title.trim();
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

    if (image !== undefined) {
      if (typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid image URL.",
        });
      }

      updates.image = image.trim();
    }

    if (harvestDate !== undefined) {
      const parsedDate = new Date(
        `${harvestDate}T00:00:00.000Z`
      );

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== harvestDate ||
        harvestDate < new Date().toISOString().slice(0, 10)
      ) {
        return res.status(400).json({
          success: false,
          message: "Harvest date must be today or a future date.",
        });
      }

      updates.harvestDate = harvestDate;
    }

    const newTotalKg =
      totalKg !== undefined ? Number(totalKg) : batch.totalKg;

    const newMinOrderKg =
      minOrderKg !== undefined
        ? Number(minOrderKg)
        : batch.minOrderKg;

    const newPrice =
      pricePerKg !== undefined
        ? Number(pricePerKg)
        : batch.pricePerKg;

    const newDeliveryCharge =
      deliveryCharge !== undefined
        ? Number(deliveryCharge)
        : batch.deliveryCharge;

    if (!Number.isInteger(newTotalKg) || newTotalKg <= 0) {
      return res.status(400).json({
        success: false,
        message: "Total quantity must be a positive whole number.",
      });
    }

    if (
      !Number.isInteger(newMinOrderKg) ||
      newMinOrderKg <= 0 ||
      newMinOrderKg > newTotalKg
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid minimum order quantity.",
      });
    }

    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Price per kg must be greater than zero.",
      });
    }

    if (
      !Number.isFinite(newDeliveryCharge) ||
      newDeliveryCharge < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Delivery charge cannot be negative.",
      });
    }

    const soldKg = batch.totalKg - batch.availableKg;

    if (newTotalKg < soldKg) {
      return res.status(400).json({
        success: false,
        message: `Total quantity cannot be less than ${soldKg} kg already sold.`,
      });
    }

    updates.totalKg = newTotalKg;
    updates.availableKg = newTotalKg - soldKg;
    updates.minOrderKg = newMinOrderKg;
    updates.pricePerKg = newPrice;
    updates.deliveryCharge = newDeliveryCharge;
    updates.updatedAt = new Date();

    const result = await db.collection("batches").updateOne(
      {
        _id: new ObjectId(id),
        operatorEmail: req.user.email,
        status: "open",
        availableKg: batch.availableKg,
      },
      {
        $set: updates,
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Batch changed during editing. Please refresh and try again.",
      });
    }

    const updatedBatch = await db.collection("batches").findOne({
      _id: new ObjectId(id),
    });

    return res.status(200).json({
      success: true,
      message: "Harvest batch updated successfully.",
      data: updatedBatch,
    });
  } catch (error) {
    console.error("Update operator batch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update harvest batch.",
    });
  }
}

// Update batch status and its associated paid orders.
export async function updateBatchStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const allowedStatuses = ["dispatched", "delivered", "cancelled"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch status.",
      });
    }

    const db = getDB();
    const batchId = new ObjectId(id);

    const batch = await db.collection("batches").findOne({
      _id: batchId,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or you do not own this batch.",
      });
    }

    const validTransition =
      (batch.status === "open" &&
        ["dispatched", "cancelled"].includes(status)) ||
      (batch.status === "dispatched" && status === "delivered");

    if (!validTransition) {
      return res.status(400).json({
        success: false,
        message: `Cannot change batch status from ${batch.status} to ${status}.`,
      });
    }

    const result = await db.collection("batches").updateOne(
      {
        _id: batchId,
        operatorEmail: req.user.email,
        status: batch.status,
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Batch status changed. Please refresh and try again.",
      });
    }

    const ordersCollection = db.collection("orders");

    const orderFilter = {
      batchId,
      operatorEmail: req.user.email,
      paymentStatus: "paid",
    };

    if (status === "dispatched") {
      await ordersCollection.updateMany(
        {
          ...orderFilter,
          status: "confirmed",
        },
        {
          $set: {
            status: "dispatched",
            updatedAt: new Date(),
          },
        }
      );
    }

    if (status === "delivered") {
      await ordersCollection.updateMany(
        {
          ...orderFilter,
          status: "dispatched",
        },
        {
          $set: {
            status: "delivered",
            updatedAt: new Date(),
          },
        }
      );
    }

    if (status === "cancelled") {
      await ordersCollection.updateMany(
        {
          ...orderFilter,
          status: "confirmed",
        },
        {
          $set: {
            status: "cancelled",
            paymentStatus: "refund_pending",
            updatedAt: new Date(),
          },
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: `Batch marked as ${status} successfully.`,
    });
  } catch (error) {
    console.error("Update batch status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update batch status.",
    });
  }
}

// Delete a harvest batch owned by the logged-in operator.
export const deleteMyBatch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const db = getDB();
    const batchId = new ObjectId(id);

    const batch = await db.collection("batches").findOne({
      _id: batchId,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or you do not have permission to delete it.",
      });
    }

    // Protect order history and paid orders from being orphaned.
    const protectedOrder = await db.collection("orders").findOne({
      batchId,
      operatorEmail: req.user.email,
      $or: [
        {
          status: {
            $in: ["confirmed", "dispatched", "delivered"],
          },
        },
        {
          paymentStatus: "refund_pending",
        },
      ],
    });

    if (protectedOrder) {
      return res.status(400).json({
        success: false,
        message:
          "This batch cannot be deleted because it has confirmed, dispatched, delivered, or refund-pending orders. Cancel the batch or resolve its orders instead.",
      });
    }

    const result = await db.collection("batches").deleteOne({
      _id: batchId,
      operatorEmail: req.user.email,
    });

    if (result.deletedCount !== 1) {
      return res.status(409).json({
        success: false,
        message: "The batch could not be deleted. Please refresh and try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Batch deleted successfully.",
    });
  } catch (error) {
    console.error("Delete batch error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting batch.",
    });
  }
};

// Get orders belonging to a batch owned by the logged-in operator.
export async function getBatchOrders(req, res) {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const db = getDB();
    const batchId = new ObjectId(id);

    const batch = await db.collection("batches").findOne({
      _id: batchId,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or you do not have permission to access it.",
      });
    }

    const orders = await db
      .collection("orders")
      .find({
        batchId,
        operatorEmail: req.user.email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    console.error("Get batch orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve batch orders.",
    });
  }
}
