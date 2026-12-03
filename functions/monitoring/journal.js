const fs = require("node:fs");
const path = require("node:path");

const directory = path.join(process.cwd(), "data", "monitoring");
const journalPath = path.join(directory, "uptime.jsonl");

const states = {};
let initialized = false;

const initialize = function () {
    if (initialized) return;

    fs.mkdirSync(directory, { recursive: true });

    if (fs.existsSync(journalPath)) {
        const lines = fs.readFileSync(journalPath, "utf8").split("\n");

        for (const line of lines) {
            if (!line.trim()) continue;

            const entry = JSON.parse(line);
            states[entry.id] = entry;
        }
    }

    initialized = true;
};

const recordStatus = function (id, name, status) {
    initialize();

    const previous = states[id];

    if (previous?.status === status) {
        return null;
    }

    const timestamp = Date.now();
    let duration = null;

    if (previous) {
        duration = timestamp - previous.timestamp;
    }

    const entry = {
        id,
        name,
        status,
        timestamp,
        duration
    };

    fs.appendFileSync(
        journalPath,
        JSON.stringify(entry) + "\n"
    );

    states[id] = entry;

    return {
        previous,
        current: entry
    };
};

module.exports = {
    initialize,
    recordStatus
};