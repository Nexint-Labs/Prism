
const { postAPI, queryAPI } = require("#functions/discord/api/fetch");
const { log } = require("#functions/core/log.mjs");
const { profile } = require("#config/discord/profiles/index");

/**
 * Add commands used.
 * @param {import("discord.js").Interaction} interaction
 * @param {String} module
 */
const addCommandsUsed = async function (
    interaction,
    module,
    duration = null,
    failed = false,
    acknowledgementDuration = null,
    responseDuration = null
) {
    if (profile.api === false) return;

    try {
        const result = await postAPI("/analytics/usage", {
            botId: interaction.client.user.id,
            userId: interaction.user.id,
            name: interaction.user.username,
            module,
            duration,
            failed,
            acknowledgementDuration,
            responseDuration
        });

        if (result.error) {
            log.error(
                "Failed to record analytics.",
                result.desc
            );
        }

        return result;

    } catch (error) {
        log.error(
            "A serious bug happened while tracking analytics.",
            error
        );
    }
};

/**
 * Query aggregate analytics.
 * @param {String} botId
 * @param {String} module
 */
const queryUsage = async function (botId = null, module = null) {
    return await queryAPI("/analytics/usage", {
        botId,
        module
    });
};

/**
 * Query individual user analytics.
 * @param {String} userId
 * @param {String} botId
 * @param {String} module
 */
const queryUser = async function (userId, botId = null, module = null) {
    return await queryAPI("/analytics/user", {
        userId,
        botId,
        module
    });
};

/**
 * Query historical analytics.
 * @param {String} botId
 * @param {String} module
 * @param {String} period
 * @param {String} groupBy 
 */
const queryUsageHistory = async function (
    botId = null,
    module = null,
    period = "24h",
    groupBy = "total"
) {
    return await queryAPI("/analytics/history", {
        botId,
        module,
        period,
        groupBy
    });
};

/**
 * Query module analytics.
 * @param {String} botId
 */
const queryModuleUsage = async function (botId = null) {
    return await queryAPI("/analytics/modules", {
        botId
    });
};

module.exports = {
    addCommandsUsed,
    queryUsage,
    queryUser,
    queryUsageHistory,
    queryModuleUsage
};
