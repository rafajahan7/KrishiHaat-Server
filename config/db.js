
import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

if (!uri) {
  throw new Error("MONGODB_URI is missing from the .env file");
}

if (!dbName) {
  throw new Error("DB_NAME is missing from the .env file");
}

const client = new MongoClient(uri);

let database;

export async function connectDB() {
  try {
    await client.connect();

    database = client.db(dbName);

    await database.command({ ping: 1 });

    console.log("MongoDB connected successfully!");
    console.log(`Database: ${dbName}`);

    return database;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
}

export function getDB() {
  if (!database) {
    throw new Error("Database is not connected yet.");
  }

  return database;
}

// Get MongoDB client for transaction sessions
export function getClient() {
  if (!database) {
    throw new Error("Database is not connected yet.");
  }

  return client;
}
