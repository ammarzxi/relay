import replayWorker from "./workers/workers.js";
import "dotenv/config";
import pool from "./config/db.js";
import express from "express";
import health from "./routes/health.js";
import logger from "./middleware/logger.js";
import notFound from "./middleware/not-found.js";
import errorHandler from "./middleware/error-handler.js";
import webhooks from "./routes/webhooks.js";

const app = express();
const port = 3000;

app.use(logger);
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Hey there buddy hhehe"
    })
});

app.use("/api/health", health);
app.use("/api/webhooks", webhooks);

app.use(notFound);
app.use(errorHandler);

try {
    const result = await pool.query("SELECT NOW()");
    console.log("Database connected", result.rows[0])
} catch (error) {
    console.log(error.message)
}

app.listen(port, () => {
    console.log("Server running");
});