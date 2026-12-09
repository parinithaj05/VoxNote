import express from "express";
import db from "../config/db.js";
import Groq from "groq-sdk";
import multer from "multer";

const router = express.Router();

// Initialize Groq
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// Configure audio upload
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 25 * 1024 * 1024
    }
});

// POST: Automatically transcribe multilingual audio
router.post("/transcribe", upload.single("audio"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Audio file is required"
            });
        }

        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                success: false,
                message: "Groq API key is not configured"
            });
        }

        const audioFile = new File(
            [req.file.buffer],
            req.file.originalname || "recording.webm",
            {
                type: req.file.mimetype || "audio/webm"
            }
        );

        // Configure transcription
        const options = {
            file: audioFile,
            model: "whisper-large-v3",
            response_format: "json"
        };

        // Apply language only when manually selected
        if (req.body.language === "English") {
            options.language = "en";
        } else if (req.body.language === "Hindi") {
            options.language = "hi";
        }

        const result = await groq.audio.transcriptions.create(options);

        res.status(200).json({
            success: true,
            transcription: result.text,
            language: req.body.language || "Auto Detect"
        });

    } catch (error) {
        console.error("Audio transcription error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to transcribe audio",
            error: error.message
        });
    }
});


// GET: Retrieve all transcriptions
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM transcriptions ORDER BY created_at DESC"
        );

        res.status(200).json({
            success: true,
            data: rows
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch transcriptions"
        });
    }
});


// POST: Save a new transcription
router.post("/", async (req, res) => {
    try {
        const { title, content, language } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Transcription content is required"
            });
        }

        const [result] = await db.query(
            `INSERT INTO transcriptions (title, content, language)
             VALUES (?, ?, ?)`,
            [
                title || "Untitled Transcription",
                content,
                language || "Auto Detect"
            ]
        );

        res.status(201).json({
            success: true,
            message: "Transcription saved successfully",
            id: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to save transcription"
        });
    }
});


// PUT: Update an existing transcription
router.put("/:id", async (req, res) => {
    try {
        const { title, content } = req.body;
        const { id } = req.params;

        if (!content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Content cannot be empty"
            });
        }

        const [result] = await db.query(
            `UPDATE transcriptions
             SET title = ?, content = ?
             WHERE id = ?`,
            [title || "Untitled Transcription", content, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Transcription not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Transcription updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to update transcription"
        });
    }
});


// DELETE: Delete a transcription
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "DELETE FROM transcriptions WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Transcription not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Transcription deleted successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to delete transcription"
        });
    }
});

export default router;