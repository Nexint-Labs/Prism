const {
    queryBulkConfig,
    postBulkConfig,
    deleteBulkConfig
} = require(
    "#functions/discord/moderation/databaseQueries/queryBulkConfig"
);

const queryWordFilter = async function (interaction) {
    const config = await queryBulkConfig(interaction);

    return config.wordFilters ?? [];
};

const enableWordFilter = async function (
    interaction,
    word,
    strict,
    channelId = null
) {
    return await postBulkConfig(
        "/moderation/wordfilter",
        {
            guildId: interaction.guildId,
            word,
            strict,
            channelId
        }
    );
};

const disableWordFilter = async function (
    interaction,
    word,
    channelId = null
) {
    return await deleteBulkConfig(
        "/moderation/wordfilter",
        {
            guildId: interaction.guildId,
            word,
            channelId
        }
    );
};

module.exports = {
    queryWordFilter,
    enableWordFilter,
    disableWordFilter
};