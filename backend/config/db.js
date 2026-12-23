import mongoose from "mongoose";

async function connectDb() {
  try {
    if (!process.env.Mongo_URL) {
      throw new Error("Mongo_URL is not defined in .env");
    }

    console.log("Connecting to MongoDB...");

    const options = process.env.Mongo_DB_NAME
      ? { dbName: process.env.Mongo_DB_NAME }
      : {};

    await mongoose.connect(process.env.Mongo_URL, options);

    console.log("MongoDB connected successfully");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
}

export default connectDb;
