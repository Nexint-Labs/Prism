const {
    queryAPI,
    postAPI,
    delAPI
} = require("#functions/discord/api/fetch");

// Moderation configuration cache.
const configCache = Object.create(null);
const pendingRequests = Object.create(null);
const failedRequests = Object.create(null);

const cacheDuration = 30000;
const retryDuration = 5000;

const queryBulkConfig = async function (interaction) {
    const guildId = interaction.guildId;
    const existing = configCache[guildId];
    const failure = failedRequests[guildId];
    const now = Date.now();

    // Return fresh cached configuration.
    if (existing && now < existing.expiresAt) {
        return existing.content;
    }

    // Reuse an existing request.
    if (pendingRequests[guildId]) {
        return await pendingRequests[guildId];
    }

    // Avoid repeatedly querying an unavailable API.
    if (failure && now < failure.retryAt) {
        if (existing) {
            return existing.content;
        }

        throw failure.error;
    }

    const request = (async function () {
        try {
            const result = await queryAPI(
                "/moderation/config/bulk",
                { guildId }
            );

            if (result.error) {
                throw new Error(result.desc);
            }

            // Do not restore invalidated configuration.
            if (pendingRequests[guildId] !== request) {
                return await queryBulkConfig(interaction);
            }

            configCache[guildId] = {
                content: result.content,
                expiresAt: Date.now() + cacheDuration
            };

            delete failedRequests[guildId];

            return result.content;

        } catch (error) {
            // Do not return stale data after invalidation.
            if (pendingRequests[guildId] !== request) {
                return await queryBulkConfig(interaction);
            }

            failedRequests[guildId] = {
                error,
                retryAt: Date.now() + retryDuration
            };

            // NexAPI unavailable: use last-known configuration.
            if (existing) {
                return existing.content;
            }

            // No configuration has ever been retrieved.
            throw error;
        }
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
    delete failedRequests[guildId];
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