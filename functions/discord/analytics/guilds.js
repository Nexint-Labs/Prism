const { postAPI } = require("#functions/discord/api/fetch");
const { log } = require("#functions/core/log.mjs");

const formatGuild = function (guild) {
    return {
        guildId: guild.id,
        name: guild.name,
        icon: guild.icon ?? null,
        memberCount: guild.memberCount ?? 0,
        joinedAt: guild.joinedTimestamp ?? null
    };
};

const recordGuildJoin = async function (client, guild) {
    const result = await postAPI("/guilds/join", {
        botId: client.user.id,
        ...formatGuild(guild)
    });

    if (result?.error !== false) {
        log.warn(`Could not record guild join: ${guild.id}`);
    }

    return result;
};

const recordGuildLeave = async function (client, guild) {
    const result = await postAPI("/guilds/leave", {
        botId: client.user.id,
        ...formatGuild(guild)
    });

    if (result?.error !== false) {
        log.warn(`Could not record guild leave: ${guild.id}`);
    }

    return result;
};

const syncGuildDirectory = async function (botId, guilds) {
    return await postAPI("/guilds/sync", {
        botId,
        guilds
    });
};

module.exports = {
    formatGuild,
    recordGuildJoin,
    recordGuildLeave,
    syncGuildDirectory
};