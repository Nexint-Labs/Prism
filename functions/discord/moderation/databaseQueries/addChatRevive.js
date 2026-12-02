const { PermissionFlagsBits } = require('discord.js');
const { calcDuration } = require('#functions/discord/helpers/calcDuration');
const {
    queryAPI,
    postAPI,
    delAPI
} = require('#functions/discord/api/fetch');

/**
 *
 * @param {*} interaction
 * @param {*} channelId
 * @param {*} roleId
 * @param {*} reviveTime
 * @returns
 */
const createChatRevive = async function (
    interaction,
    channelId,
    roleId,
    reviveTime
) {
    try {
        const guild = interaction.guild;
        if (!guild) {
            return {
                error: true,
                desc: 'This feature is only available in servers.'
            };
        }

        const channel = await guild.channels.fetch(channelId)
            .catch(() => null);

        if (!channel || !channel.isTextBased() || !('send' in channel)) {
            return {
                error: true,
                desc: 'That channel does not exist or cannot receive messages.'
            };
        }

        const member = await guild.members.fetchMe();
        const permissions = channel.permissionsFor(member);

        if (!permissions?.has([
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages
        ])) {
            return {
                error: true,
                desc: 'I cannot send messages in that channel.'
            };
        }

        const role = await guild.roles.fetch(roleId)
            .catch(() => null);

        if (!role || role.id === guild.id) {
            return {
                error: true,
                desc: 'That is not a valid mentionable role.'
            };
        }

        if (!permissions.has(PermissionFlagsBits.MentionEveryone)) {
            return {
                error: true,
                desc: 'I need the Mention Everyone permission to ping the revive role.'
            };
        }

        const cooldownSeconds = calcDuration(reviveTime);

        if (cooldownSeconds === null) {
            return {
                error: true,
                desc: 'Invalid duration. Use formats like 30s, 15m, 2h, or 1d (maximum 28 days).'
            };
        }

        // Configure chat revival through NexAPI.
        const result = await postAPI('/moderation/revive', {
            guildId: guild.id,
            channelId,
            roleId,
            cooldownSeconds
        });

        if (result.error) {
            return result;
        }

        return {
            error: false,
            desc: `Chat revival configured!
Channel: <#${channelId}>
Role: <@&${roleId}>
Cooldown: ${reviveTime}`
        };
    } catch (error) {
        return {
            error: true,
            reason: error,
            desc: `Failed to configure chat revival: ${error.name}`
        };
    }
};

const deleteChatRevive = async function (interaction) {
    return await delAPI('/moderation/revive', {
        guildId: interaction.guildId
    });
};

const queryChatRevive = async function (interaction) {
    const result = await queryAPI('/moderation/revive', {
        guildId: interaction.guildId
    });

    if (result.error) {
        throw new Error(result.desc);
    }

    return result.content;
};

// Claim a revival through NexAPI.
const claimChatRevive = async function (interaction) {
    const result = await postAPI('/moderation/revive/claim', {
        guildId: interaction.guildId,
        channelId: interaction.channelId
    });

    if (result.error) {
        return result;
    }

    return {
        error: false,
        roleId: result.content.roleId,
        nextAvailable: result.content.nextAvailable
    };
};

module.exports = {
    createChatRevive,
    deleteChatRevive,
    queryChatRevive,
    claimChatRevive
};