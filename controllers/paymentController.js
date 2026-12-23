
import { ObjectId } from "mongodb";
import { randomBytes } from "crypto";
import { getDB } from "../config/db.js";
import sslcommerz from "../services/sslcommerz.js";

// Initialize SSLCommerz payment for an existing buyer order.
export async function initiatePayment(req, res) {
  let paymentId;

  try {
    const { orderId } = req.params;

    if (!ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const db = getDB();
    const payments = db.collection("payments");

    const order = await db.collection("orders").findOne({
      _id: new ObjectId(orderId),
      buyerEmail: req.user.email,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (
      order.status !== "pending" ||
      !["unpaid", "failed"].includes(order.paymentStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "This order is not eligible for payment.",
      });
    }

    const amount = Number(order.totalAmount);

    if (
      !Number.isFinite(amount) ||
      amount < 10 ||
      amount > 500000
    ) {
      return res.status(400).json({
        success: false,
        message: "Order amount must be between BDT 10 and BDT 500,000.",
      });
    }

    if (!process.env.BACKEND_URL) {
      throw new Error("BACKEND_URL is missing.");
    }

    // Prevent another active payment session for this order.
    const existingPayment = await payments.findOne({
      orderId: order._id,
      status: "PENDING",
    });

    if (existingPayment) {
      return res.status(409).json({
        success: false,
        message: "A payment session already exists for this order.",
      });
    }

    // Generate a unique transaction ID for this payment attempt.
    const tranId = `KH-${Date.now()}-${randomBytes(4).toString("hex")}`;

    const backendUrl = process.env.BACKEND_URL.replace(/\/$/, "");

    const paymentData = {
      total_amount: amount.toFixed(2),
      currency: "BDT",
      tran_id: tranId,

      success_url: `${backendUrl}/api/payments/success`,
      fail_url: `${backendUrl}/api/payments/fail`,
      cancel_url: `${backendUrl}/api/payments/cancel`,
      ipn_url: `${backendUrl}/api/payments/ipn`,

      shipping_method: "NO",
      product_name: `${order.cropName || "Harvest"} pre-order`,
      product_category: "Agricultural Produce",
      product_profile: "general",

      cus_name: order.buyerName,
      cus_email: order.buyerEmail,
      cus_add1: order.deliveryAddress,
      cus_add2: order.deliveryDistrict,
      cus_city: order.deliveryDistrict,
      cus_state: order.deliveryDistrict,
      cus_postcode: "0000",
      cus_country: "Bangladesh",
      cus_phone: order.buyerPhone,

      ship_name: order.buyerName,
      ship_add1: order.deliveryAddress,
      ship_city: order.deliveryDistrict,
      ship_state: order.deliveryDistrict,
      ship_postcode: "0000",
      ship_country: "Bangladesh",
    };

    const response = await sslcommerz.init(paymentData);

    if (!response?.GatewayPageURL) {
      console.error("SSLCommerz initialization response:", response);

      return res.status(502).json({
        success: false,
        message: "Unable to create SSLCommerz payment session.",
      });
    }

    // Save this individual payment attempt.
    const paymentResult = await payments.insertOne({
      orderId: order._id,
      tranId,
      buyerEmail: order.buyerEmail,
      buyerName: order.buyerName,
      amount,
      currency: "BDT",
      status: "PENDING",
      gateway: "SSLCommerz",
      createdAt: new Date(),
    });

    paymentId = paymentResult.insertedId;

    return res.status(200).json({
      success: true,
      message: "Payment session created successfully.",
      gatewayUrl: response.GatewayPageURL,
    });
  } catch (error) {
    console.error("SSLCommerz initiation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to initialize payment.",
    });
  }
}

// Get payment history belonging to the logged-in buyer.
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
      .reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
      );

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
