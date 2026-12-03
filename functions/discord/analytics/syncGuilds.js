const {
    syncGuildDirectory
} = require("#functions/discord/analytics/guilds");

const { log } = require("#functions/core/log.mjs");

const syncGuilds = async function (manager) {
    if (!manager) return false;
    if (!manager.clusters.size) return false;

    const clusterCount = manager.clusters.size;

    const observedAt = Date.now();

    const results = await manager.broadcastEval(client => ({
        ready: client.isReady(),
        botId: client.user?.id,

        guilds: client.guilds.cache.map(guild => ({
            guildId: guild.id,
            name: guild.name,
            icon: guild.icon ?? null,
            memberCount: guild.memberCount ?? 0,
            joinedAt: guild.joinedTimestamp ?? null
        }))
    }));

    if (!Array.isArray(results)) return false;
    if (!results.length) return false;
    if (results.length !== clusterCount) return false;
    if (manager.clusters.size !== clusterCount) return false;

    const botId = results[0].botId;

    if (!botId) return false;

    const guilds = [];
    const seen = new Set();

    for (const result of results) {
        if (!result.ready) return false;
        if (result.botId !== botId) return false;
        if (!Array.isArray(result.guilds)) return false;

        for (const guild of result.guilds) {
            if (seen.has(guild.guildId)) {
                return false;
            }

            seen.add(guild.guildId);
            guilds.push(guild);
        }
    }

    const result = await syncGuildDirectory(
        botId,
        guilds,
        observedAt
    );

    if (result?.error !== false) {
        log.warn("Could not synchronize guild directory.");
        return false;
    }

    log.success(
        `Synchronized ${guilds.length} guilds with NexAPI.`
    );

    return true;
};

module.exports = {
    syncGuilds
};