const {
    queryBulkConfig,
    postBulkConfig,
    deleteBulkConfig
} = require(
    "#functions/discord/moderation/databaseQueries/queryBulkConfig"
);

const querySpam = async function (interaction) {
    const config = await queryBulkConfig(interaction);

    return config.spam ?? null;
};

const createSpam = async function (interaction, settings) {
    return await postBulkConfig("/moderation/spam", {
        guildId: interaction.guildId,
        ...settings
    });
};

const deleteSpam = async function (interaction) {
    return await deleteBulkConfig("/moderation/spam", {
        guildId: interaction.guildId
    });
};

module.exports = {
    querySpam,
    createSpam,
    deleteSpam
};