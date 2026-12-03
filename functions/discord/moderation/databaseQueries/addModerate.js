const {
    queryAPI,
    postAPI,
    delAPI
} = require("#functions/discord/api/fetch");
const {
    queryBulkConfig,
    invalidateBulkConfig
} = require("#functions/discord/moderation/databaseQueries/queryBulkConfig");

const allowModeration = async function (interaction, category) {
    return await delAPI('/moderation/config', {
        guildId: interaction.guildId,
        category,
    });
};

const denyModeration = async function (interaction, category) {
    return await postAPI('/moderation/config', {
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