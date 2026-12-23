
import sslcommerz from "./sslcommerz.js";

export async function validateGatewayPayment(valId, payment) {
  if (!valId || !payment) {
    throw new Error("Payment validation information is missing.");
  }

  const result = await sslcommerz.validate({
    val_id: valId,
  });

  if (!result || !["VALID", "VALIDATED"].includes(result.status)) {
    throw new Error("SSLCommerz transaction is not valid.");
  }

  // Verify the validation ID.
  if (result.val_id !== valId) {
    throw new Error("Payment validation ID does not match.");
  }

  // Verify this specific payment attempt.
  if (result.tran_id !== payment.tranId) {
    throw new Error("Transaction ID does not match.");
  }

  // Verify the amount against the saved payment attempt.
  const paidAmount = Math.round(Number(result.amount) * 100);
  const expectedAmount = Math.round(Number(payment.amount) * 100);

  if (
    !Number.isFinite(paidAmount) ||
    !Number.isFinite(expectedAmount) ||
    paidAmount !== expectedAmount
  ) {
    throw new Error("Payment amount does not match.");
  }

  if (result.currency !== "BDT") {
    throw new Error("Payment currency does not match.");
  }

  // Transactions not explicitly marked low risk require manual review.
  if (String(result.risk_level) !== "0") {
    return {
      valid: false,
      requiresReview: true,
      result,
    };
  }

  return {
    valid: true,
    requiresReview: false,
    result,
  };
}
