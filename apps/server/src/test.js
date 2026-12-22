
import express from "express";

const app = express();

app.use(express.json());

app.post("/events", (req, res) => {
    console.log("Received replay!");
    console.log("Headers:", req.headers);
    console.log("Body:", req.body);

    res.status(200).json({
        message: "Replay received successfully",
        received: req.body
    });
});
app.get("/events", (req, res) => {
    res.send("Test destination is running!");
});
app.listen(4000, () => {
    console.log("Test destination running on port 4000");
});
