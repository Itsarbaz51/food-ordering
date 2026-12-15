import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db.js";

const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!MONGO_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD before creating an admin.");
  process.exit(1);
}

if (ADMIN_PASSWORD.length < 8) {
  console.error("ADMIN_PASSWORD must be at least 8 characters long.");
  process.exit(1);
}

try {
  await connectDB();
  const users = mongoose.connection.collection("users");
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingUser = await users.findOne({ email });

  if (existingUser) {
    if (existingUser.role === "super_admin") {
      const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await users.updateOne(
        { _id: existingUser._id },
        { $set: { name: ADMIN_NAME.trim(), password, isActive: true, updatedAt: new Date() } }
      );
      console.log(`Existing super admin credentials refreshed for ${email}. Sign in at /admin/login.`);
    } else {
      console.error("That email already belongs to a non-admin account. Set a different ADMIN_EMAIL.");
      process.exitCode = 1;
    }
  } else {
    const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await users.insertOne({
      name: ADMIN_NAME.trim(),
      email,
      phone: "",
      password,
      role: "super_admin",
      restaurantId: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log(`Super admin created for ${email}. Sign in at /admin/login.`);
  }
} catch (error) {
  console.error("Unable to create admin account:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
