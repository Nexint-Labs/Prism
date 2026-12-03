const { postAPI, queryAPI } = require("#functions/discord/api/fetch");
const { log } = require("#functions/core/log.mjs");

/**
 * Add commands used.
 * @param {import("discord.js").Interaction} interaction
 * @param {String} module
 */
const addCommandsUsed = async function (interaction, module) {
    try {
        const result = await postAPI("/analytics/usage", {
            botId: interaction.client.user.id,
            userId: interaction.user.id,
            name: interaction.user.username,
            module
        });

        if (result.error) {
            log.error("Failed to record analytics.", result.desc);
        }

        return result;
    } catch (error) {
        log.error("A serious bug happened while tracking analytics.", error);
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

module.exports = {
    addCommandsUsed,
    queryUsage,
    queryUser
};