import { Agent } from "undici";

function createAgent(validation) {
   return new Agent({
        connect: {
        lookup(hostname, options, callback) {
            if (hostname !== validation.url.hostname) {
                return callback(new Error("Unexpected hostname"));
            }

            const addresses = validation.ips.map(({ address, family }) => ({
                address,
                family
            }));

            if (options.all) {
                return callback(null, addresses);
            }

            const selected = addresses[0];

            if (!selected) {
                return callback(new Error("No validated IP available"));
            }

            callback(null, selected.address, selected.family);
        }
    }
});
};

export default createAgent;