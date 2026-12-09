import express from "express";
import ai from "../config/gemini.js";

const router = express.Router();
const MAX_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_LENGTH = 20;

router.get("/generate", async (req, res) => {
    res.send("Hello from Gemini API");
});

router.post("/chat", async (req, res) => {
    const message = req.body?.message;
    const history = req.body?.history ?? [];

    if (typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ message: "A non-empty message is required" });
    }
    if (message.trim().length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({ message: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer` });
    }
    if (!Array.isArray(history) || history.length > MAX_HISTORY_LENGTH) {
        return res.status(400).json({ message: "Conversation history must contain 20 messages or fewer" });
    }

    const contents = [];
    for (const item of history) {
        if (
            !item ||
            !["user", "assistant"].includes(item.role) ||
            typeof item.content !== "string" ||
            !item.content.trim() ||
            item.content.length > MAX_MESSAGE_LENGTH
        ) {
            return res.status(400).json({ message: "Conversation history contains an invalid message" });
        }
        contents.push({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text: item.content.trim() }],
        });
    }
    contents.push({ role: "user", parts: [{ text: message.trim() }] });

    if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ message: "AI chat is not configured. Set GEMINI_API_KEY on the server." });
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents,
        });
        const reply = response.text?.trim();
        if (!reply) {
            throw new Error("Gemini returned an empty response");
        }
        return res.json({ reply });
    } catch (error) {
        const status = Number(error?.status ?? error?.code);
        console.error(
            "Gemini chat request failed:",
            status || "unknown status",
            error instanceof Error ? error.message : error
        );

        if (status === 403) {
            return res.status(503).json({
                message: "Gemini access is unavailable for this project. Enable billing for its Google AI Studio project, then try again.",
            });
        }
        if (status === 401) {
            return res.status(503).json({
                message: "Gemini rejected the server API key. Check GEMINI_API_KEY in the backend environment.",
            });
        }
        if (status === 429) {
            return res.status(503).json({
                message: "The Gemini project has reached its quota. Check its quota or billing, then try again.",
            });
        }

        return res.status(502).json({ message: "Gemini is temporarily unavailable. Please try again." });
    }
});

router.post("/generate-text", async (req, res) => {
    const prompt = req.body?.prompt;
    if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ message: "A non-empty prompt is required" });
    }

    try {
        const response = await ai.interactions.create({
            model: "gemini-4-hydrogen",
            input: `Summarize the task in 2 sentences: ${prompt.trim()}`,
        });
        const summary = response.output_text?.trim().slice(0, 250).trimEnd();
        if (typeof summary !== "string" || !summary) {
            throw new Error("Gemini returned an empty summary");
        }

        return res.json({ summary });
    } catch (error) {
        console.error("GEMINI ERROR:", error);
        return res.status(502).json({ message: "AI summarization failed" });
    }
});

export default router;
