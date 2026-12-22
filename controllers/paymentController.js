
import { getDB } from "../config/db.js";

// Get payment history belonging to the logged-in buyer
export async function getMyPayments(req, res) {
  try {
    const db = getDB();

    const payments = await db
      .collection("payments")
      .find({
        buyerEmail: req.user.email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    const totalValidPayments = payments
      .filter((payment) => payment.status === "VALID")
      .reduce((total, payment) => total + Number(payment.amount || 0), 0);

    return res.status(200).json({
      success: true,
      count: payments.length,
      totalValidPayments,
      payments,
    });
  } catch (error) {
    console.error("Get buyer payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve payment history.",
    });
  }
}
