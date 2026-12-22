
import { connectDB, getDB } from "./db.js";

const collectionNames = [
  "users",
  "crops",
  "batches",
  "orders",
  "payments",
];

async function setupCollections() {
  try {
    await connectDB();

    const db = getDB();

    const existingCollections = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const existingNames = existingCollections.map(
      (collection) => collection.name
    );

    for (const name of collectionNames) {
      if (!existingNames.includes(name)) {
        await db.createCollection(name);
        console.log(`Created collection: ${name}`);
      } else {
        console.log(`Collection already exists: ${name}`);
      }
    }

    // Users: unique email for each account
    await db.collection("users").createIndex(
      { email: 1 },
      { unique: true }
    );

    // Crops: prevent duplicate crop names
    await db.collection("crops").createIndex(
      { name: 1 },
      { unique: true }
    );

    // Batches: support public harvest browsing
    await db.collection("batches").createIndex({
      status: 1,
      createdAt: -1,
    });

    await db.collection("batches").createIndex({
      operatorEmail: 1,
      status: 1,
    });

    await db.collection("batches").createIndex({
      cropId: 1,
    });

    // Orders: support buyer and operator dashboards
    await db.collection("orders").createIndex({
      buyerEmail: 1,
      createdAt: -1,
    });

    await db.collection("orders").createIndex({
      batchId: 1,
      status: 1,
    });

    await db.collection("orders").createIndex({
      operatorEmail: 1,
      status: 1,
    });

    // Payments: each transaction ID must be unique
    await db.collection("payments").createIndex(
      { tranId: 1 },
      { unique: true }
    );

    await db.collection("payments").createIndex({
      orderId: 1,
      createdAt: -1,
    });

    console.log("\nAll five collections and indexes are ready!");

    process.exit(0);
  } catch (error) {
    console.error("Database setup failed:", error.message);
    process.exit(1);
  }
}

setupCollections();
