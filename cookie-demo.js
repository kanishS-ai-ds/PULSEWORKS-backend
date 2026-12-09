import express from "express";
import cookieParser from "cookie-parser";

const app = express();

// Middleware
app.use(cookieParser());

// 1. Create a Cookie
app.get("/set-cookie", (req, res) => {

    res.cookie("username", "Karthik", {
        httpOnly: true,
        maxAge: 60 * 60 * 1000
    });

    res.send("Cookie stored successfully!");
});

// 2. Read a Cookie
app.get("/get-cookie", (req, res) => {

    const username = req.cookies.username;

    if (!username) {
        return res.status(404).send("Username cookie not found.");
    }

    res.send(`Welcome ${username}`);
});

// 3. Delete a Cookie
app.get("/delete-cookie", (req, res) => {

    res.clearCookie("username");

    res.send("Cookie deleted successfully!");
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});