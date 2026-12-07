const {
    queryBulkConfig,
    postBulkConfig,
    deleteBulkConfig
} = require(
    "#functions/discord/moderation/databaseQueries/queryBulkConfig"
);

const queryBypass = async function (
    interaction,
    category
) {
    const config = await queryBulkConfig(interaction);

    if (!Array.isArray(config.bypass?.[category])) {
        throw new Error(
            `${category} bypass configuration is unavailable.`
        );
    }

    return config.bypass[category];
};

const enableBypass = async function (
    interaction,
    channelId,
    category
) {
    return await postBulkConfig(
        "/moderation/channels",
        {
            guildId: interaction.guildId,
            channelId,
            category: `bypass:${category}:${channelId}`
        }
    );
};

const disableBypass = async function (
    interaction,
    channelId,
    category
) {
    return await deleteBulkConfig(
        "/moderation/channels",
        {
            guildId: interaction.guildId,
            category: `bypass:${category}:${channelId}`
        }
    );
};

module.exports = {
    queryBypass,
    enableBypass,
    disableBypass,
};