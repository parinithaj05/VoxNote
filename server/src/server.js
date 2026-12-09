import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./config/db.js";
import transcriptionRoutes from "./routes/transcriptionRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "VoxNote backend is running successfully!"
    });
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT NOW() AS currentTime");

        res.json({
            success: true,
            message: "MySQL connected successfully!",
            databaseTime: rows[0].currentTime
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Transcription CRUD routes
app.use("/api/transcriptions", transcriptionRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`VoxNote server running on port ${PORT}`);
});