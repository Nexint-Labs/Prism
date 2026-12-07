const {
    queryBulkConfig,
    postBulkConfig,
    deleteBulkConfig
} = require(
    "#functions/discord/moderation/databaseQueries/queryBulkConfig"
);

/**
 * Retrieve channels excluded from message logging.
 */
const queryLoggingBypass = async function (interaction) {
    const config = await queryBulkConfig(interaction);

    if (!Array.isArray(config.bypass?.logging)) {
        throw new Error(
            "Logging bypass configuration is unavailable."
        );
    }

    return config.bypass.logging;
};

/**
 * Enable logging bypass for a channel.
 */
const enableLoggingBypass = async function (
    interaction,
    channelId
) {
    return await postBulkConfig(
        "/moderation/channels",
        {
            guildId: interaction.guildId,
            channelId,
            category: `bypass:logging:${channelId}`
        }
    );
};

/**
 * Disable logging bypass for a channel.
 */
const disableLoggingBypass = async function (
    interaction,
    channelId
) {
    return await deleteBulkConfig(
        "/moderation/channels",
        {
            guildId: interaction.guildId,
            category: `bypass:logging:${channelId}`
        }
    );
};

module.exports = {
    queryLoggingBypass,
    enableLoggingBypass,
    disableLoggingBypass
};