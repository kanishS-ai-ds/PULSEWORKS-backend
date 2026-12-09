
const checkRole = (req, res, next) => {
    if (req.user?.role === "faculty") {
        return next();
    }

    return res.status(403).json({ message: "Access denied" });
};

export default checkRole;