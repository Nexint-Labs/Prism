const { getConfig } = require("#functions/core/getConfig");
const { frameName, frameVer, frameID } = require("@nexint/lumina/framework");
const { restart } = getConfig("core/core");
const {
    appName,
    appVer
} = getConfig("cosmetic/config");
const { defaultColor } = require("#config/discord/core/colors");
const { apiServer, apiToken } = require("#config/discord/api/NexAPI");
const { log } = require("#functions/core/log.mjs");
const { gracefulShutdown, refreshCycle, reload } = require("#functions/core/powerCycle");
const WebSocket = require("ws");
const delay = require("#functions/core/delay")
const { spawn } = require("node:child_process");
const {
    getBotStats
} = require("#functions/discord/analytics/botStats");
const {
    syncGuilds
} = require("#functions/discord/analytics/syncGuilds");
const { profile } = require("#config/discord/profiles/index");
const { setShutDownMessage, setShutDownTime, setShutDown, getShutDown, getShutDownTime, getShutDownMessage } = require("#functions/shutdown/store");

let color = null;

if (
    Number.isInteger(defaultColor) &&
    defaultColor >= 0 &&
    defaultColor <= 0xFFFFFF
) {
    color = "#" + defaultColor.toString(16).padStart(6, "0");
}

let botStats = null;
let statsPending = false;
let lastStatsAttempt = 0;

let guildSyncPending = false;
let lastGuildSync = 0;
let lastGuildSyncAttempt = 0;

const guildSyncInterval = 300000;
const guildSyncRetryInterval = 30000;

let socket = null;
let reconnectTimer = null;
let shuttingDown = false;
let retryCount = 0;
let restartExecuting = false;

const updateBotStats = async function () {
    if (statsPending) return;

    if (botStats && Date.now() - lastStatsAttempt < 60000) {
        return;
    }

    statsPending = true;
    lastStatsAttempt = Date.now();

    try {
        const { manager } = require("./discord.js");

        botStats = await getBotStats(manager);
    } catch (error) {
        log.error("Failed to collect Discord statistics.", error);
        botStats = null;
    } finally {
        statsPending = false;
    }
};

const updateGuildDirectory = async function () {
    if (shuttingDown) return;
    if (guildSyncPending) return;

    const now = Date.now();

    if (now - lastGuildSync < guildSyncInterval) {
        return;
    }

    if (
        now - lastGuildSyncAttempt <
        guildSyncRetryInterval
    ) {
        return;
    }

    guildSyncPending = true;
    lastGuildSyncAttempt = now;

    try {
        const { manager } = require("./discord.js");

        const success = await syncGuilds(manager);

        if (success) {
            lastGuildSync = Date.now();
        }
    } catch (error) {
        log.error(
            "Failed to synchronize guild directory.",
            error
        );
    } finally {
        guildSyncPending = false;
    }
};

function connect() {
    if (shuttingDown) return;

    socket = new WebSocket(apiServer, {
        headers: {
            Authorization: `Bearer ${apiToken}`
        },
        handshakeTimeout: 10000
    });
    const ws = socket;

    const sendResponse = async function (type, value, requestId) {
        try {
            await new Promise((resolve, reject) => {
                ws.send(JSON.stringify({ type, value, requestId }), error => {
                    if (error) return reject(error);
                    resolve();
                });
            });
        } catch (error) {
            log.error("Failed to send lifecycle response.", error);
        }
    };

    const sendHeartbeat = function () {
        if (ws.readyState !== WebSocket.OPEN) return;

        void updateBotStats();
        void updateGuildDirectory();

        const memory = process.memoryUsage();

        ws.send(JSON.stringify({
            type: "heartbeat",
            value: {
                name: appName,
                version: appVer,
                color,

                framework: frameName,
                frameworkVersion: frameVer,
                frameworkID: frameID,

                pid: process.pid,
                uptime: process.uptime(),

                discord: botStats,
                maintenance: {
                    active: getShutDown(),
                    time: getShutDownTime(),
                    message: getShutDownMessage()
                },

                memory: {
                    rss: memory.rss,
                    heapUsed: memory.heapUsed,
                    heapTotal: memory.heapTotal,
                    external: memory.external
                }
            }
        }));
    };

    ws.on("ping", sendHeartbeat);

    ws.on("open", () => {
        retryCount = 0;
        log.event(`Connected to ${frameName} API.`);

        sendHeartbeat();
    });

    ws.on("message", async (raw) => {
        let data;

        try {
            data = JSON.parse(raw.toString());
        } catch {
            return;
        }

        if (data.type === "getName") {
            ws.send(JSON.stringify({
                type: "name",
                value: `${frameName} v${frameVer} (${appName} v${appVer}) / Version ID: ${frameID}`
            }));
        }
        if (data.type === "restart") {
            const { manager } = require("./discord.js");

            const time = data.time ?? 60;
            const message = data.message ?? ["Server Restart is happening!"];
            message.push("-# Maintenance generally takes less than 60 seconds.")

            if (!Number.isInteger(time) || time < 0 || time > 86400 ||
                !Array.isArray(message) || !message.every(value => typeof value === "string")) {
                await sendResponse("restart-invalid", "Invalid maintenance parameters.", data.requestId);
                return;
            }

            if (!getShutDown()) {
                try {
                    setShutDownMessage(message);
                    setShutDownTime(time);
                    setShutDown(true);

                    await manager.broadcast({
                        type: "maintenance",
                        message,
                        time
                    });
                } catch (error) {
                    await sendResponse("restart-fail", "Restart forced.", data.requestId);
                    await log.fatal("Failed to broadcast server maintenance", error, 0x0004, true);
                    return;
                }

                await sendResponse("restart-schedule", {
                    active: true,
                    time: getShutDownTime(),
                    message
                }, data.requestId);

                await delay(time * 1000);
            }

            if (restartExecuting) return;
            restartExecuting = true;

            await sendResponse("restart", "Restart happening.", data.requestId);
            await gracefulShutdown("Remote Restart", false);
            const child = spawn(restart, {
                detached: true,
                shell: true,
                stdio: 'ignore'
            })
            child.unref()
            await delay(1000)
            process.exit(0);
        }
        if (data.type === "refresh") {
            await sendResponse("refresh", "Refresh acknowledged.", data.requestId);
            await refreshCycle("Remote Refresh")
        }
        if (data.type === "reload") {
            await sendResponse("reload", "Reload acknowledged.", data.requestId);
            await reload("Remote Reload")
        }
        if (data.type === "getMemory") {
            const memory = process.memoryUsage();

            ws.send(JSON.stringify({
                type: "memory",
                value: {
                    pid: process.pid,
                    rss: memory.rss,
                    heapUsed: memory.heapUsed,
                    heapTotal: memory.heapTotal,
                    external: memory.external,
                    uptime: process.uptime()
                }
            }));
        }
    });

    ws.on("error", (error) => {
        if (retryCount < 3) log.warn(`WebSocket error: ${error.message}`);
    });

    ws.on("close", () => {
        if (shuttingDown || socket !== ws) return;

        if (retryCount < 3) log.warn("WebSocket disconnected. Retrying in 5 seconds...");

        if (retryCount == 3) log.warn("WebSocket disconnected.");

        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
        }, 5000);
        retryCount += 1;
    });
}

module.exports = {
    get socket() {
        return socket;
    },

    async execute() {
        if (profile.api === false) return;

        shuttingDown = false;
        connect();
    },

    async refresh() {
        await this.close();
        await this.execute();
    },

    async close() {
        shuttingDown = true;

        clearTimeout(reconnectTimer);
        reconnectTimer = null;

        if (!socket) return;

        const oldSocket = socket;
        socket = null;
        oldSocket.terminate();
    }
};