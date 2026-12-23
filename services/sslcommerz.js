
import SSLCommerzPayment from "sslcommerz-lts";

const storeId = process.env.SSLCOMMERZ_STORE_ID;
const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

const sslcommerz = new SSLCommerzPayment(
  storeId,
  storePassword,
  isLive
);

export default sslcommerz;
