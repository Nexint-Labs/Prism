const {
    queryBulkConfig,
    postBulkConfig,
    deleteBulkConfig
} = require("#functions/discord/moderation/databaseQueries/queryBulkConfig");

const allowModeration = async function (interaction, category) {
    return await deleteBulkConfig('/moderation/config', {
        guildId: interaction.guildId,
        category,
    });
};

const denyModeration = async function (interaction, category) {
    return await postBulkConfig('/moderation/config', {
        guildId: interaction.guildId,
        category,
    });
};

const queryModeration = async function (interaction, category) {
    const config = await queryBulkConfig(interaction);

    return config.moderation[category] === true;
};

module.exports = {
    allowModeration,
    denyModeration,
    queryModeration,
};