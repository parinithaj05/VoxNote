import express from "express";
import db from "../config/db.js";

const router = express.Router();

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