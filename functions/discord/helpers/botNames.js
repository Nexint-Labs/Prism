const { log } = require("#functions/core/log.mjs");

const botNames = {};
const cacheTTL = 86400000; // 24 hours
const retryTTL = 300000; // 5 minutes

/**
 * Resolves and caches a Discord bot's username.
 * @param {import("discord.js").Client} client
 * @param {String} botId
 * @returns {Promise<String>}
 */
const getBotName = async function (client, botId) {
    if (botId === client.user.id) {
        return client.user.username;
    }

    const now = Date.now();
    const cached = botNames[botId];

    if (cached && cached.expires > now) {
        return cached.name;
    }

    try {
        const bot = await client.users.fetch(botId, {
            force: true,
            cache: false
        });

        botNames[botId] = {
            name: bot.username,
            expires: Date.now() + cacheTTL
        };

        return bot.username;
    } catch (error) {
        log.error(`Failed to resolve bot ${botId}.`, error);

        const name = cached?.name ?? botId;

        botNames[botId] = {
            name,
            expires: Date.now() + retryTTL
        };

        return name;
    }
};

module.exports = {
    getBotName
};