import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/models.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();
const COOKIE_NAME = "auth_token";
const COOKIE_MAX_AGE = 60 * 60 * 1000;
const PASSWORD_SALT_ROUNDS = 12;

function getCookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE
    };
}

function toSafeUser(user) {
    return {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        age: user.age,
        role: user.role
    };
}

function getFacultyEmails() {
    return (process.env.FACULTY_EMAILS ?? "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
}

function validateCredentials({ fullName, email, password, age }) {
    if (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return "Enter a valid email address";
    }

    if (typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72) {
        return "Password must be at least 8 characters and no more than 72 bytes";
    }

    if (fullName !== undefined &&
        (typeof fullName !== "string" || fullName.trim().length < 3)) {
        return "Full name must be at least 3 characters";
    }

    if (age !== undefined) {
        const numericAge = Number(age);
        if (!Number.isInteger(numericAge) || numericAge < 1 || numericAge > 120) {
            return "Age must be a whole number between 1 and 120";
        }
    }

    return null;
}

router.post("/register", async (req, res) => {
    const { fullName, email, password, age } = req.body ?? {};
    const validationError = validateCredentials({ fullName, email, password, age });

    if (validationError) {
        return res.status(400).json({ message: validationError });
    }
    if (typeof fullName !== "string" || fullName.trim().length < 3) {
        return res.status(400).json({ message: "Full name must be at least 3 characters" });
    }
    if (age === undefined || age === null || age === "") {
        return res.status(400).json({ message: "Age is required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
        return res.status(409).json({ message: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
    const role = getFacultyEmails().includes(normalizedEmail) ? "faculty" : "student";
    const user = await User.create({
        fullName: fullName.trim(),
        email: normalizedEmail,
        age: Number(age),
        passwordHash,
        role
    });

    const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET_KEY,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    res.cookie(COOKIE_NAME, token, getCookieOptions());
    return res.status(201).json({
        message: "Account created successfully",
        user: toSafeUser(user)
    });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body ?? {};
    const validationError = validateCredentials({ email, password });

    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
        .select("+passwordHash");
    const passwordMatches = user?.passwordHash
        ? await bcrypt.compare(password, user.passwordHash)
        : false;

    if (!passwordMatches) {
        return res.status(401).json({ message: "Email or password is incorrect" });
    }

    const token = jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET_KEY,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    res.cookie(COOKIE_NAME, token, getCookieOptions());
    return res.json({
        message: "Signed in successfully",
        user: toSafeUser(user)
    });
});

router.get("/me", authenticate, (req, res) => {
    res.json({ user: toSafeUser(req.user) });
});

router.post("/logout", (_req, res) => {
    const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
    res.clearCookie(COOKIE_NAME, clearOptions);
    res.json({ message: "Signed out successfully" });
});

export default router;
