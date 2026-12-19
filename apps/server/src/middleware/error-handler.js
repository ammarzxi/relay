const errorHandler = (err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: {
                message: "Invalid JSON",
                status: 400
            }
        });
    }

    res.status(500).json({
        error: {
            message: "Internal server error",
            status: 500
        }
    });
};

export default errorHandler;