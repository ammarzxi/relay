
import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";

// Check whether an IP is publicly avialable
function isPublic(address) {
    if (!ipaddr.isValid(address)) {
        return false;
    }

    const parsed = ipaddr.process(address);
    return parsed.range() === "unicast";
}

// Resolve all IP addresses 
async function getIps(hostname) {
    return await dns.lookup(hostname, {
        all: true,
        verbatim: true
    });
}

// Validate destination URL and its resolved IPs
async function validateDestination(destination) {
    if (!destination || typeof destination !== "string") {
        return {
            valid: false,
            message: "Destination URL is required!"
        };
    }

    let url;

    try {
        url = new URL(destination);
    } catch {
        return {
            valid: false,
            message: "Invalid destination URL!"
        };
    }

    if (!["http:", "https:"].includes(url.protocol)) {
        return {
            valid: false,
            message: "Only HTTP and HTTPS URLs are allowed!"
        };
    }

    if (url.username || url.password) {
        return {
            valid: false,
            message: "URLs containing credentials are not allowed!"
        };
    }

    try {
        const ips = await getIps(url.hostname);
        console.log("Hostname:", url.hostname);
console.log("Resolved IPs:", ips);
console.log("Public checks:", ips.map(ip => isPublic(ip.address)));

        if (ips.length === 0 || ips.some(item => !isPublic(item.address))) {
            return {
                valid: false,
                message: "Destination contains non-public IP addresses!"
            };
        }

        return {
            valid: true,
            url,
            ips
        };
    } catch {
        return {
            valid: false,
            message: "Could not resolve destination hostname!"
        };
    }
}

export { isPublic, getIps, validateDestination };
