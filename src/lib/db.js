import mongoose from "mongoose";
import dns from "node:dns";

const cached = globalThis.mongoose || { connection: null, promise: null };
globalThis.mongoose = cached;

export async function connectDB() {
  if (cached.connection) return cached.connection;

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not configured");

  // This environment's default resolver refuses MongoDB SRV lookups.
  dns.setServers(["8.8.8.8", "8.8.4.4"]);

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).then((instance) => instance);
  }

  try {
    cached.connection = await cached.promise;
    return cached.connection;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}
