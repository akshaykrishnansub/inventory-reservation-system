import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "../models/User.js";

const seedAdmin = async () => {
    try {
        const email = process.env.TEST_ADMIN_EMAIL;
        const password = process.env.TEST_ADMIN_PASSWORD;

        if (!email || !password) {
            throw new Error("TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set");
        }

        await mongoose.connect(process.env.MONGODB_URI as string);
        console.log("MongoDB connected successfully");

        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            if (existingAdmin.role === "ADMIN") {
                console.log("Admin account already exists");
                return;
            }

            throw new Error("This email already belongs to a non-admin user. Use a different admin email.");
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await User.create({
            name: "Admin",
            email,
            passwordHash,
            role: "ADMIN"
        });

        console.log("Admin account created successfully");
    } catch (err) {
        console.error("Admin seeding failed:", err);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedAdmin();