const getBotStats = async function (manager) {
    if (!manager) return null;
    if (!manager.clusters.size) return null;

    const results = await manager.broadcastEval(client => ({
        ready: client.isReady(),
        botId: client.user?.id,
        guilds: client.guilds.cache.size,
        members: client.guilds.cache.reduce(
            (total, guild) => total + guild.memberCount,
            0
        )
    }));

    if (!results.length) return null;
    if (results.length !== manager.clusters.size) return null;

    let guilds = 0;
    let members = 0;

    for (const result of results) {
        if (!result.ready) return null;

        guilds += result.guilds;
        members += result.members;
    }

    return {
        botId: results[0].botId,
        guilds,
        members,
        clusters: results.length,
        updatedAt: Date.now()
    };
};

module.exports = {
    getBotStats
};