import mongoose from "mongoose";

export async function connectToMongo() {
  const mongoUri = String(process.env.MONGODB_URI || "").trim();

  if (!mongoUri) {
    throw new Error("MONGODB_URI is required. Backend is configured for MongoDB-only storage.");
  }

  await mongoose.connect(mongoUri, {
    autoIndex: process.env.NODE_ENV !== "production",
  });

  return mongoUri;
}
