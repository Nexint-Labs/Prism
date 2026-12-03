const {
    queryAPI,
    postAPI,
    requestAPI
} = require("#functions/discord/api/fetch");

const createModerationCase = async function (interaction, type, targetId, reason = null) {

    const result = await postAPI('/moderation/cases', {
        guildId: interaction.guildId,
        moderatorId: interaction.user.id,
        type,
        targetId,
        reason
    });

    if (result.error) {
        return result;
    }

    return {
        error: false,
        desc: result.desc,
        case: result.content
    };
};

const queryModerationCases = async function (interaction, targetId = null, type = null) {

    const result = await queryAPI('/moderation/cases', {
        guildId: interaction.guildId,
        targetId,
        type
    });

    if (result.error) {
        return result;
    }

    return {
        error: false,
        desc: result.desc,
        cases: result.content
    };
};

const liftModerationCase = async function (interaction, caseId) {

    return await requestAPI('/moderation/cases/lift', {
        userId: interaction.user.id,
        guildId: interaction.guildId,
        caseId
    }, "PATCH");
};

module.exports = {
    createModerationCase,
    queryModerationCases,
    liftModerationCase
};