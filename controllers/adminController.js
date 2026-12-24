
import { getDB } from "../config/db.js";

// Get statistics for the Admin Dashboard
export async function getAdminStats(req, res) {
  try {
    const db = getDB();

    const usersCollection = db.collection("user");
    const batchesCollection = db.collection("batches");
    const ordersCollection = db.collection("orders");
    const paymentsCollection = db.collection("payments");

    // User statistics
    const userStats = await usersCollection
      .aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            totalOperators: {
              $sum: {
                $cond: [{ $eq: ["$role", "operator"] }, 1, 0],
              },
            },
            pendingOperators: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$role", "operator"] },
                      { $ne: ["$isVerified", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            verifiedOperators: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$role", "operator"] },
                      { $eq: ["$isVerified", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            totalBuyers: {
              $sum: {
                $cond: [{ $eq: ["$role", "user"] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray();

    // Batch statistics
    const batchStats = await batchesCollection
      .aggregate([
        {
          $group: {
            _id: null,
            totalBatches: { $sum: 1 },
            openBatches: {
              $sum: {
                $cond: [{ $eq: ["$status", "open"] }, 1, 0],
              },
            },
            dispatchedBatches: {
              $sum: {
                $cond: [{ $eq: ["$status", "dispatched"] }, 1, 0],
              },
            },
            deliveredBatches: {
              $sum: {
                $cond: [{ $eq: ["$status", "delivered"] }, 1, 0],
              },
            },
            cancelledBatches: {
              $sum: {
                $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray();

    // Order statistics
    const orderStats = await ordersCollection
      .aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            paidOrders: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0],
              },
            },
            pendingOrders: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "unpaid"] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray();

    // Successful payment revenue
    const paymentStats = await paymentsCollection
      .aggregate([
        {
          $match: {
            status: "VALID",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
            successfulPayments: { $sum: 1 },
          },
        },
      ])
      .toArray();

    // Monthly revenue chart data
    const monthlyRevenue = await paymentsCollection
      .aggregate([
        {
          $match: {
            status: "VALID",
            validatedAt: { $type: "date" },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$validatedAt" },
              month: { $month: "$validatedAt" },
            },
            revenue: { $sum: "$amount" },
            payments: { $sum: 1 },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
        {
          $project: {
            _id: 0,
            year: "$_id.year",
            month: "$_id.month",
            revenue: 1,
            payments: 1,
          },
        },
      ])
      .toArray();

    const stats = {
      totalUsers: userStats[0]?.totalUsers || 0,
      totalBuyers: userStats[0]?.totalBuyers || 0,
      totalOperators: userStats[0]?.totalOperators || 0,
      pendingOperators: userStats[0]?.pendingOperators || 0,
      verifiedOperators: userStats[0]?.verifiedOperators || 0,

      totalBatches: batchStats[0]?.totalBatches || 0,
      openBatches: batchStats[0]?.openBatches || 0,
      dispatchedBatches: batchStats[0]?.dispatchedBatches || 0,
      deliveredBatches: batchStats[0]?.deliveredBatches || 0,
      cancelledBatches: batchStats[0]?.cancelledBatches || 0,

      totalOrders: orderStats[0]?.totalOrders || 0,
      paidOrders: orderStats[0]?.paidOrders || 0,
      pendingOrders: orderStats[0]?.pendingOrders || 0,

      totalRevenue: paymentStats[0]?.totalRevenue || 0,
      successfulPayments: paymentStats[0]?.successfulPayments || 0,

      monthlyRevenue,
    };

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Get admin dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve admin dashboard statistics.",
    });
  }
}

// Get all batches for Admin
export const getAllBatches = async (req, res) => {
  try {
    const db = getDB();

    const { status, search } = req.query;

    const filter = {};

    const allowedStatuses = [
      "open",
      "dispatched",
      "delivered",
      "cancelled",
    ];

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid batch status.",
        });
      }

      filter.status = status;
    }

    if (search?.trim()) {
      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { title: searchRegex },
        { cropName: searchRegex },
        { operatorName: searchRegex },
        { operatorEmail: searchRegex },
        { farmName: searchRegex },
        { district: searchRegex },
      ];
    }

    const batches = await db
      .collection("batches")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    console.error("Get all batches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch batches.",
    });
  }
};

// Get all transactions for Admin
export const getAllTransactions = async (req, res) => {
  try {
    const db = getDB();

    const { status, search } = req.query;

    const filter = {};

    const allowedStatuses = ["VALID", "FAILED", "CANCELLED"];

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction status.",
        });
      }

      filter.status = status;
    }

    if (search?.trim()) {
      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { tranId: searchRegex },
        { buyerEmail: searchRegex },
        { operatorEmail: searchRegex },
        { cropName: searchRegex },
        { cardType: searchRegex },
      ];
    }

    const transactions = await db
      .collection("payments")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const summary = await db
      .collection("payments")
      .aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$amount" },
          },
        },
      ])
      .toArray();

    const totals = {
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      cancelledTransactions: 0,
      totalRevenue: 0,
    };

    for (const item of summary) {
      totals.totalTransactions += item.count;

      if (item._id === "VALID") {
        totals.successfulTransactions = item.count;
        totals.totalRevenue = item.amount;
      }

      if (item._id === "FAILED") {
        totals.failedTransactions = item.count;
      }

      if (item._id === "CANCELLED") {
        totals.cancelledTransactions = item.count;
      }
    }

    return res.status(200).json({
      success: true,
      count: transactions.length,
      totals,
      data: transactions,
    });
  } catch (error) {
    console.error("Get all transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions.",
    });
  }
};
