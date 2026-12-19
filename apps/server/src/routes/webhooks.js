import { Router } from "express";
import { randomBytes } from "crypto";
import pool from "../config/db.js";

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
        console.log(data)

        res.status(200).json({
            message: "Webhook exists"
        });
    } catch (err) {
        next(err)
    }
});

export default router;