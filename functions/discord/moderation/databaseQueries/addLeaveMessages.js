const { PermissionFlagsBits } = require("discord.js");
const {
    queryAPI,
    postAPI,
    delAPI
} = require("#functions/discord/api/fetch");
const {
    queryBulkConfig,
    invalidateBulkConfig
} = require("#functions/discord/moderation/databaseQueries/queryBulkConfig");

const createLeaveMessage = async function (interaction, channelId, message) {
    try {

        // Query if the Discord channel exists.
        const channel = await interaction.guild.channels.fetch(channelId)
            .catch(() => null);

        if (!channel) {
            return {
                error: true,
                desc: "That channel does not exist in this server."
            };
        }

        if (
            !channel.isTextBased() ||
            !channel.permissionsFor(interaction.guild.members.me)
                ?.has([
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages
                ])
        ) {
            return {
                error: true,
                desc: "I cannot send messages in that channel."
            };
        }

        // Create / update the channel through NexAPI.
        return await postAPI('/moderation/leave', {
            guildId: interaction.guildId,
            channelId: channelId,
            message: message,
        });

    } catch (error) {
        return {
            error: true,
            reason: error,
            desc: "An unspecified error has occurred. " + error.name
        }
    }
}

const deleteLeaveMessage = async function (interaction) {
    return await delAPI('/moderation/leave', {
        guildId: interaction.guildId
    });
}

const queryLeaveMessage = async function (interaction) {
    const config = await queryBulkConfig(interaction);

    return config.leave;
};

module.exports = {
    createLeaveMessage,
    deleteLeaveMessage,
    queryLeaveMessage,
}