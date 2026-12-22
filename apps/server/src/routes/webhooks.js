import replayQueue from "../queues/queues.js";
import { Router } from "express";
import { randomBytes } from "crypto";
import pool from "../config/db.js";
import { validateDestination } from "../utility/validate-destination.js";
import createAgent from "../utility/agent.js";

const router = Router();

router.post("/", async (req, res, next) => {
    try {
        const token = randomBytes(16).toString("hex");
        const result = await pool.query("INSERT INTO webhooks (token) VALUES($1) RETURNING id, token, created_at", [token]);
        
        res.status(201).json({
            message: "Successfuly inserted webhook!",
            data: result.rows[0],
            url: `${process.env.BASE_URL}/api/webhooks/${token}`
        });
    } catch (error) {
        next(error);
    }
});

router.post("/:token", async (req, res, next) => {
    try {
        const token = req.params.token;
        const result = await pool.query("SELECT * FROM webhooks WHERE token = $1", [token]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Webhook doesn't exist"
            });
        };

        const data = {
            method: req.method,
            headers: req.headers,
            body: req.body,
            query: req.query,
            url: req.originalUrl,
        };
        // console.log(data)

        const id = result.rows[0].id;

        const insert = await pool.query(`INSERT INTO webhook_requests (webhook_id, method, headers, body, query, url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [id, data.method, data.headers, data.body, data.query, data.url])
        
        res.status(200).json({
            message: "Webhook added",
            result: insert.rows[0]
        });

    } catch (err) {
        next(err)
    }
});

router.get("/:token/requests", async (req, res, next) => {
    try {
        const token = req.params.token;
        const result = await pool.query("SELECT * FROM webhooks WHERE token = $1", [token]);
        if (result.rows.length === 0) {
          return res.status(404).json({
                message: "Webhook doesn't exist!"
            });
        };
        
        const id = result.rows[0].id;
        const requests = await pool.query("SELECT * FROM webhook_requests WHERE webhook_id = $1 ORDER BY received_at DESC", [id]);
        
        res.status(200).json({
            result: requests.rows
        });
    } catch (err) {
        next(err);
    };
});

router.patch("/:token/destination", async (req, res, next) => {
    try {

        // reading if webhook exists
        const token = req.params.token;

        const read = await pool.query("SELECT * FROM webhooks WHERE token = $1", [token]);
        if (read.rows.length === 0) {
            return res.status(404).json({
                message: "Webhook doesn't exist!"
            });
        }
        
        // updating destination url
        const destination = req.body.destination_url;
        const validation = await validateDestination(destination);
        if (!validation.valid) {
            return res.status(400).json({
                message: validation.message
            });
        };

        const result = await pool.query("UPDATE webhooks SET destination_url = $1 WHERE token = $2 RETURNING *", [destination, token]);

        res.status(200).json({
            message: "Successfully addded destination!",
            result: result.rows[0]
        });
    } catch (err) {
        next(err);
    };
});

router.post("/:token/requests/:requestId/replay", async (req, res, next) => {
    try {
        const token = req.params.token;
        const requestId = req.params.requestId;

        const webhook = await pool.query("SELECT * FROM webhooks WHERE token = $1", [token]);

        if (webhook.rows.length === 0) {
            return res.status(404).json({
                message: "Webhook doesn't exist!"
            });
        };

        const requests = await pool.query("SELECT * FROM webhook_requests WHERE id = $1 AND webhook_id = $2", [requestId, webhook.rows[0].id]);

        if (requests.rows.length === 0) {
            return res.status(404).json({
                message: "Request doesn't exist!"
            });
        };

        if (!webhook.rows[0].destination_url) {
            return res.status(409).json({
                message: "Destination url doesn't exist!"
            });
        };

        const job = await replayQueue.add("replay", {
            token,
            requestId
        });

        res.status(202).json({
            message: "Replay queued!",
            jobId: job.id
        });

    } catch (err) {
        next(err);
    }
});

export default router;