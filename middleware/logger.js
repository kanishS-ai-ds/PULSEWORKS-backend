const middleware = (req, res, next) => {
    console.log("URL METHOD:", req.method);
    console.log("URL:", req.originalUrl);
    next();
};

export default middleware;