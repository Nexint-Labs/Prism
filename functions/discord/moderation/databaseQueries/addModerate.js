const {
    queryAPI,
    postAPI,
    delAPI
} = require("#functions/discord/api/fetch");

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
    const result = await queryAPI('/moderation/config', {
        guildId: interaction.guildId,
        category,
    });

    if (result.error) {
        throw new Error(result.desc);
    }

    return result.content;
};

module.exports = {
    allowModeration,
    denyModeration,
    queryModeration,
};