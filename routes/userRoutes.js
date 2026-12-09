import express from "express";
import mongoose from "mongoose";
import { Readable } from "node:stream";
import User from "../models/models.js";
import upload from "../middleware/upload.js";
import cloudinary from "../config/cloudinary.js";
import checkRole from "../middleware/checkRole.js";
import authenticate from "../middleware/authenticate.js";

const router = express.Router();

function getErrorMessage(error) {
    if (error.http_code === 401 && /invalid signature/i.test(error.message ?? "")) {
        return "Cloudinary rejected the upload signature. Verify that CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET all belong to the same Cloudinary account.";
    }

    return error.message;
}

function uploadImage(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "students", resource_type: "image" },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(result);
            }
        );
        Readable.from([buffer]).pipe(stream);
    });
}

router.param("id", (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    next();
});

router.use(authenticate);

router.get("/", async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
});

router.get("/:id", async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
});

router.post("/", checkRole, upload.single("image"), async (req, res) => {
    let uploadedPublicId;
    try {
        const userData = {
            fullName: req.body.name ?? req.body.fullName,
            email: req.body.email,
            age: req.body.age,
            role: req.body.role,
        };

        if (req.file) {
            const image = await uploadImage(req.file.buffer);
            userData.imageUrl = image.secure_url;
            userData.imagePublicId = image.public_id;
            uploadedPublicId = image.public_id;
        }

        const user = await User.create(userData);
        res.status(201).json({ message: "Student created successfully", user });
    } catch (error) {
        if (uploadedPublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedPublicId);
            } catch (cleanupError) {
                console.error("Uploaded image cleanup failed:", cleanupError);
            }
        }
        res.status(400).json({ message: getErrorMessage(error) });
    }
});

router.put("/:id", checkRole, upload.single("image"), async (req, res) => {
    let uploadedPublicId;
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const oldPublicId = user.imagePublicId;
        const name = req.body.name ?? req.body.fullName;
        if (name !== undefined) user.fullName = name;
        if (req.body.email !== undefined) user.email = req.body.email;
        if (req.body.age !== undefined) user.age = req.body.age;
        if (req.body.role !== undefined) user.role = req.body.role;

        if (req.file) {
            const image = await uploadImage(req.file.buffer);
            uploadedPublicId = image.public_id;
            user.imageUrl = image.secure_url;
            user.imagePublicId = image.public_id;
        }

        await user.save();

        if (req.file && oldPublicId) {
            try {
                await cloudinary.uploader.destroy(oldPublicId);
            } catch (cleanupError) {
                console.error("Replaced image cleanup failed:", cleanupError);
            }
        }

        res.json({ message: "Student updated successfully", user });
    } catch (error) {
        if (uploadedPublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedPublicId);
            } catch (cleanupError) {
                console.error("Uploaded image cleanup failed:", cleanupError);
            }
        }
        res.status(400).json({ message: getErrorMessage(error) });
    }
});

router.delete("/:id", checkRole, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.imagePublicId) {
            await cloudinary.uploader.destroy(user.imagePublicId);
        }

        await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Student deleted successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

export default router;
