
import sslcommerz from "./sslcommerz.js";

export async function validateGatewayPayment(valId, payment) {
  if (!valId || !payment || !payment.tranId) {
    throw new Error("Payment validation information is missing.");
  }

  const result = await sslcommerz.validate({
    val_id: valId,
  });

  if (
    !result ||
    !["VALID", "VALIDATED"].includes(
      String(result.status).toUpperCase()
    )
  ) {
    throw new Error("SSLCommerz transaction is not valid.");
  }

  // Verify validation ID.
  if (String(result.val_id) !== String(valId)) {
    throw new Error("Payment validation ID does not match.");
  }

  // Verify transaction ID.
  if (String(result.tran_id) !== String(payment.tranId)) {
    throw new Error("Transaction ID does not match.");
  }

  // Verify payment amount.
  const paidAmount = Math.round(Number(result.amount) * 100);
  const expectedAmount = Math.round(Number(payment.amount) * 100);

  if (
    !Number.isFinite(paidAmount) ||
    !Number.isFinite(expectedAmount) ||
    expectedAmount <= 0 ||
    paidAmount !== expectedAmount
  ) {
    throw new Error("Payment amount does not match.");
  }

  // Verify currency.
  const gatewayCurrency = String(result.currency || "").toUpperCase();
  const expectedCurrency = String(
    payment.currency || "BDT"
  ).toUpperCase();

  if (gatewayCurrency !== expectedCurrency) {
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
