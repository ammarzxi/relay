
import pool from "../config/db.js";
import { validateDestination } from "../utility/validate-destination.js";
import createAgent from "../utility/agent.js";

async function replayWebhook(token, requestId) {
    const webhook = await pool.query(
    "SELECT * FROM webhooks WHERE token = $1",
    [token]
    );

    const requests = await pool.query(
        "SELECT * FROM webhook_requests WHERE id = $1 AND webhook_id = $2",
        [requestId, webhook.rows[0].id]
    );
    if (webhook.rows.length === 0) {
        throw new Error("Webhook doesn't exist!");
    };

    if (requests.rows.length === 0) {
        throw new Error("Request doesn't exist!");
    };

    if (!webhook.rows[0].destination_url) {
        throw new Error("Destination url doesn't exist!");
    };  
    const desUrl = webhook.rows[0].destination_url;
    const validate = await validateDestination(desUrl);
    if (!validate.valid) {
       throw new Error(validate.message);
    };

    const savedRequest = requests.rows[0];
    const headers = savedRequest.headers;
    const blockedHeaders = [
        "host",
        "content-length",
        "connection",
        "transfer-encoding"
    ];
    const sendHeaders = Object.entries(headers).filter(([key, value]) => !blockedHeaders.includes(key));
    const filteredHeaders = Object.fromEntries(sendHeaders);
    const body = JSON.stringify(savedRequest.body);
    const hasBody = !["GET", "HEAD"].includes(savedRequest.method);
    const agent = createAgent(validate);
    console.log(agent);
    try {
        const response = await fetch(validate.url, {
            method: savedRequest.method,
            headers: filteredHeaders,
            body: hasBody ? body : undefined,
            dispatcher: agent,
            redirect: "manual",
            signal: AbortSignal.timeout(10000)
        });
        const status = response.status;
        const responseBody = await response.text();

        const insertResponse = await pool.query("INSERT INTO webhook_replays (request_id, status_code, response_body) VALUES($1, $2, $3) RETURNING *", [savedRequest.id, status, responseBody]);

        return insertResponse.rows[0];
    } finally {
        await agent.close();
    }
}

export default replayWebhook;
