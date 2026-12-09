import jwt from "jsonwebtoken";
import User from "../models/models.js";

const COOKIE_NAME = "auth_token";

const authenticate = async (req, res, next) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
        return res.status(401).json({ message: "Please sign in to continue" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET_KEY, {
            algorithms: ["HS256"]
        });
        const user = await User.findById(payload.sub)
            .select("_id fullName email age role");

        if (!user) {
            return res.status(401).json({ message: "Your session is no longer valid" });
        }

        req.user = user;
        return next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({ message: "Please sign in to continue" });
        }

        return next(error);
    }
};

export default authenticate;
