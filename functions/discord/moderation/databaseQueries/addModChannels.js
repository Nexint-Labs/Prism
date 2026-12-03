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

const createModChannels = async function (interaction, channelId, category) {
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
        return await postAPI('/moderation/channels', {
            guildId: interaction.guildId,
            channelId: channelId,
            category
        });

    } catch (error) {
        return {
            error: true,
            reason: error,
            desc: "An unspecified error has occurred. " + error.name
        }
    }
}

const deleteModChannels = async function (interaction, category) {
    return await delAPI('/moderation/channels', {
        guildId: interaction.guildId,
        category
    });
}

const queryModChannels = async function (interaction, category) {
    const config = await queryBulkConfig(interaction);

    return config.channels[category] ?? null;
};

module.exports = {
    createModChannels,
    deleteModChannels,
    queryModChannels,
}