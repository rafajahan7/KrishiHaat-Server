
import { ObjectId } from "mongodb";
import { randomBytes } from "crypto";
import { getDB } from "../config/db.js";

// Create a new pre-order
export async function createOrder(req, res) {
  try {
    const {
      batchId,
      quantityKg,
      buyerPhone,
      deliveryAddress,
      deliveryDistrict,
    } = req.body;

    if (
      !batchId ||
      quantityKg === undefined ||
      !buyerPhone?.trim() ||
      !deliveryAddress?.trim() ||
      !deliveryDistrict?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required order information.",
      });
    }

    if (!ObjectId.isValid(batchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const quantity = Number(quantityKg);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Order quantity must be a positive whole number.",
      });
    }

    const db = getDB();

    const batch = await db.collection("batches").findOne({
      _id: new ObjectId(batchId),
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Harvest batch not found.",
      });
    }

    const today = new Date().toISOString().split("T")[0];

    if (batch.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "This harvest batch is not available for pre-order.",
      });
    }

    if (batch.harvestDate < today) {
      return res.status(400).json({
        success: false,
        message: "The harvest date has already passed.",
      });
    }

    if (batch.availableKg <= 0) {
      return res.status(400).json({
        success: false,
        message: "This harvest batch is sold out.",
      });
    }

    if (quantity < batch.minOrderKg) {
      return res.status(400).json({
        success: false,
        message: `Minimum order quantity is ${batch.minOrderKg} kg.`,
      });
    }

    if (quantity > batch.availableKg) {
      return res.status(400).json({
        success: false,
        message: `Only ${batch.availableKg} kg is currently available.`,
      });
    }

    const pricePerKg = Number(batch.pricePerKg);
    const deliveryCharge = Number(batch.deliveryCharge ?? 0);
    const totalAmount = quantity * pricePerKg + deliveryCharge;

    if (
      !Number.isFinite(pricePerKg) ||
      !Number.isFinite(deliveryCharge) ||
      pricePerKg <= 0 ||
      deliveryCharge < 0 ||
      !Number.isFinite(totalAmount)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch pricing information.",
      });
    }

    const tranId = `KH-${Date.now()}-${randomBytes(4).toString("hex")}`;

    const order = {
      batchId: batch._id,
      batchTitle: batch.title,
      cropName: batch.cropName,
      image: batch.image || "",
      harvestDate: batch.harvestDate,
      operatorEmail: batch.operatorEmail,
      farmName: batch.farmName || "",

      buyerName: req.user.name,
      buyerEmail: req.user.email,
      buyerPhone: buyerPhone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryDistrict: deliveryDistrict.trim(),

      quantityKg: quantity,
      pricePerKg,
      deliveryCharge,
      totalAmount,

      status: "pending",
      paymentStatus: "unpaid",
      tranId,
      createdAt: new Date(),
    };

    const result = await db.collection("orders").insertOne(order);

    return res.status(201).json({
      success: true,
      message:
        "Pre-order created successfully. Payment is required to confirm your order.",
      order: {
        ...order,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create your pre-order.",
    });
  }
}

// Get orders belonging to the logged-in buyer
export async function getMyOrders(req, res) {
  try {
    const db = getDB();

    const orders = await db
      .collection("orders")
      .find({
        buyerEmail: req.user.email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your orders.",
    });
  }
}

// Get statistics for the logged-in buyer's dashboard
export async function getMyOrderStats(req, res) {
  try {
    const db = getDB();

    const result = await db.collection("orders").aggregate([
      {
        $match: {
          buyerEmail: req.user.email,
        },
      },
      {
        $group: {
          _id: null,

          totalOrders: {
            $sum: 1,
          },

          activeOrders: {
            $sum: {
              $cond: [
                { $in: ["$status", ["confirmed", "dispatched"]] },
                1,
                0,
              ],
            },
          },

          totalKgPurchased: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$quantityKg",
                0,
              ],
            },
          },

          totalSpent: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          activeOrders: 1,
          totalKgPurchased: 1,
          totalSpent: 1,
        },
      },
    ]).toArray();

    const stats = result[0] || {
      totalOrders: 0,
      activeOrders: 0,
      totalKgPurchased: 0,
      totalSpent: 0,
    };

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Get buyer dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics.",
    });
  }
}
