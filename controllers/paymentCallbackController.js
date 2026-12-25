
import { getDB, getClient } from "../config/db.js";
import { validateGatewayPayment } from "../services/paymentVerification.js";

// Process a successful payment.
async function processSuccessfulPayment(data) {
  const { val_id, tran_id } = data;

  if (!val_id || !tran_id) {
    throw new Error("Payment callback information is missing.");
  }

  const db = getDB();

  // Find the exact payment attempt.
  const payment = await db.collection("payments").findOne({
    tranId: tran_id,
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  const order = await db.collection("orders").findOne({
    _id: payment.orderId,
  });

  if (!order) {
    throw new Error("Related order not found.");
  }

  // Validate payment directly with SSLCommerz.
  const verification = await validateGatewayPayment(val_id, payment);

  const session = getClient().startSession();

  try {
    let outcome = "confirmed";

    await session.withTransaction(async () => {
      const payments = db.collection("payments");
      const orders = db.collection("orders");
      const batches = db.collection("batches");

      const currentPayment = await payments.findOne(
        { _id: payment._id },
        { session }
      );

      const currentOrder = await orders.findOne(
        { _id: order._id },
        { session }
      );

      if (!currentPayment || !currentOrder) {
        throw new Error("Payment or order record is missing.");
      }

      // Prevent duplicate processing.
      if (currentPayment.status === "VALID") {
        outcome =
          currentOrder.paymentStatus === "refund_pending"
            ? "sold_out_refund_pending"
            : "already_confirmed";

        return;
      }

      // Another payment attempt has already paid this order.
      if (currentOrder.paymentStatus === "paid") {
        await payments.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "REVIEW",
              reviewReason:
                "Order was already paid through another attempt.",
              valId: val_id,
              updatedAt: new Date(),
            },
          },
          { session }
        );

        outcome = "review";
        return;
      }

      if (currentOrder.paymentStatus === "review") {
        outcome = "review";
        return;
      }

      // Handle gateway payments requiring manual review.
      if (verification.requiresReview) {
        await payments.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "REVIEW",
              reviewReason:
                "SSLCommerz risk level requires manual review.",
              valId: val_id,
              riskLevel: verification.result.risk_level,
              updatedAt: new Date(),
            },
          },
          { session }
        );

        await orders.updateOne(
          { _id: currentOrder._id },
          {
            $set: {
              paymentStatus: "review",
              updatedAt: new Date(),
            },
          },
          { session }
        );

        outcome = "review";
        return;
      }

      // Atomically decrease stock only when sufficient quantity exists.
      const batchUpdate = await batches.updateOne(
        {
          _id: currentOrder.batchId,
          status: "open",
          availableKg: {
            $gte: currentOrder.quantityKg,
          },
        },
        {
          $inc: {
            availableKg: -currentOrder.quantityKg,
          },
          $set: {
            updatedAt: new Date(),
          },
        },
        { session }
      );

      // Payment is valid, but the batch is sold out or unavailable.
      if (batchUpdate.modifiedCount !== 1) {
        await payments.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "VALID",
              valId: val_id,
              bankTranId: verification.result.bank_tran_id,
              riskLevel: verification.result.risk_level,
              operatorEmail: currentOrder.operatorEmail,
              validatedAt: new Date(),
              reviewReason:
                "Payment validated, but insufficient batch stock. Refund required.",
              updatedAt: new Date(),
            },
          },
          { session }
        );

        await orders.updateOne(
          { _id: currentOrder._id },
          {
            $set: {
              status: "cancelled",
              paymentStatus: "refund_pending",
              updatedAt: new Date(),
            },
          },
          { session }
        );

        outcome = "sold_out_refund_pending";
        return;
      }

      // Stock was successfully reserved. Mark payment as valid.
      await payments.updateOne(
        { _id: currentPayment._id },
        {
          $set: {
            status: "VALID",
            valId: val_id,
            bankTranId: verification.result.bank_tran_id,
            riskLevel: verification.result.risk_level,
            operatorEmail: currentOrder.operatorEmail,
            validatedAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { session }
      );

      // Confirm the order.
      await orders.updateOne(
        { _id: currentOrder._id },
        {
          $set: {
            status: "confirmed",
            paymentStatus: "paid",
            paidAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { session }
      );
    });

    return {
      outcome,
      orderId: order._id.toString(),
    };
  } finally {
    await session.endSession();
  }
}

// Browser success callback.
export async function paymentSuccess(req, res) {
  try {
    const result = await processSuccessfulPayment(req.body);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/success?orderId=${encodeURIComponent(
        result.orderId
      )}&status=${encodeURIComponent(result.outcome)}`
    );
  } catch (error) {
    console.error("Payment success callback error:", error);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/failed`
    );
  }
}

// Server-to-server IPN callback.
export async function paymentIPN(req, res) {
  try {
    const gatewayStatus = String(
      req.body.status || ""
    ).toUpperCase();

    // Only successful notifications proceed to server-side validation.
    if (["VALID", "VALIDATED"].includes(gatewayStatus)) {
      const result = await processSuccessfulPayment(req.body);

      return res.status(200).json({
        success: true,
        message:
          result.outcome === "sold_out_refund_pending"
            ? "Payment validated. Order cancelled because stock is unavailable; refund is pending."
            : "Successful payment notification processed.",
        status: result.outcome,
      });
    }

    // Do not change payment records based only on an unverified
    // unsuccessful notification.
    const unsuccessfulStatuses = [
      "FAILED",
      "CANCELLED",
      "UNATTEMPTED",
      "EXPIRED",
    ];

    if (unsuccessfulStatuses.includes(gatewayStatus)) {
      return res.status(200).json({
        success: true,
        message: "Unsuccessful payment notification received.",
      });
    }

    return res.status(400).json({
      success: false,
      message: "Unknown payment notification status.",
    });
  } catch (error) {
    console.error("Payment IPN error:", error);

    return res.status(400).json({
      success: false,
      message: "Payment notification could not be processed.",
    });
  }
}

// Find the order associated with a browser redirect.
async function findCallbackOrder(tranId) {
  if (!tranId) {
    throw new Error("Transaction ID is missing.");
  }

  const db = getDB();

  const payment = await db.collection("payments").findOne({
    tranId,
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  return payment.orderId.toString();
}

// Browser failure callback.
export async function paymentFail(req, res) {
  try {
    const orderId = await findCallbackOrder(req.body.tran_id);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/failed?orderId=${encodeURIComponent(
        orderId
      )}`
    );
  } catch (error) {
    console.error("Payment failure callback error:", error);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/failed`
    );
  }
}

// Browser cancellation callback.
export async function paymentCancel(req, res) {
  try {
    const orderId = await findCallbackOrder(req.body.tran_id);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/cancelled?orderId=${encodeURIComponent(
        orderId
      )}`
    );
  } catch (error) {
    console.error("Payment cancellation callback error:", error);

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/cancelled`
    );
  }
}
