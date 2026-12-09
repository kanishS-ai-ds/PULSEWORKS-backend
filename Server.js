import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import "dotenv/config";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import middleware from "./middleware/logger.js";
import aiRoutes from "./routes/temp.js";
import aiLimiter from "./middleware/aiLimiter.js";

const app = express();
const PORT = process.env.PORT || 5000;
const clientOrigin = (process.env.CLIENT_ORIGIN || "https://pulsee-frontend-queq0vr12-justinnov.vercel.app")
    .replace(/\/+$/, "");

app.use(middleware);
app.use(helmet());
app.use(cors({
    origin: clientOrigin,
    credentials: true
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/ai/chat", (_req, res) => {
    res.json({
        status: "ok",
        message: "AI route is working"
    }); 
});


app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ai", aiLimiter, aiRoutes);

app.use((error, _req, res, _next) => {
    if (error instanceof mongoose.Error.ValidationError ||
        error instanceof mongoose.Error.CastError) {
        return res.status(400).json({ message: error.message });
    }

    if (error.code === 11000) {
        return res.status(409).json({ message: "An account with this email already exists" });
    }

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({ message: "Invalid JSON request body" });
    }

    if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "The image must be 5 MB or smaller" });
    }

    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
});

const startServer = async () => {
    const mongoUri = process.env.URL;

    if (!mongoUri) {
        throw new Error("URL is not set in the environment");
    }
    if (!process.env.JWT_SECRET_KEY) {
        throw new Error("JWT_SECRET_KEY is not set in the environment");
    }

    await mongoose.connect(mongoUri, {
        ...(process.env.MONGO_DB_NAME ? { dbName: process.env.MONGO_DB_NAME } : {})
    });
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
        console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
    });
};

startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exitCode = 1;
});