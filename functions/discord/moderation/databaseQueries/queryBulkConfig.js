const {
    queryAPI,
    postAPI,
    delAPI
} = require("#functions/discord/api/fetch");

// Moderation configuration cache.
const configCache = {};
const pendingRequests = {};
const cacheDuration = 30000;

const queryBulkConfig = async function (interaction) {

    const guildId = interaction.guildId;
    const existing = configCache[guildId];

    // Return cached configuration.
    if (existing && Date.now() < existing.expiresAt) {
        return existing.content;
    }

    // Reuse an existing request for this guild.
    if (pendingRequests[guildId]) {
        return await pendingRequests[guildId];
    }

    const request = (async function () {

        const result = await queryAPI('/moderation/config/bulk', {
            guildId
        });

        if (result.error) {
            throw new Error(result.desc);
        }

        // Only cache if the request has not been invalidated.
        if (pendingRequests[guildId] === request) {
            configCache[guildId] = {
                content: result.content,
                expiresAt: Date.now() + cacheDuration
            };
        }

        return result.content;
    })();

    pendingRequests[guildId] = request;

    try {
        return await request;
    } finally {
        if (pendingRequests[guildId] === request) {
            delete pendingRequests[guildId];
        }
    }
};

const invalidateBulkConfig = function (guildId) {
    delete configCache[guildId];
    delete pendingRequests[guildId];
};

const postBulkConfig = async function (endpoint, data) {
    const result = await postAPI(endpoint, data);

    if (!result.error) {
        invalidateBulkConfig(data.guildId);
    }

    return result;
};

const deleteBulkConfig = async function (endpoint, data) {
    const result = await delAPI(endpoint, data);

    if (!result.error) {
        invalidateBulkConfig(data.guildId);
    }

    return result;
};

module.exports = {
    queryBulkConfig,
    invalidateBulkConfig,
    postBulkConfig,
    deleteBulkConfig
};