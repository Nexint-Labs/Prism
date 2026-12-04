const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const opts = { advert: false, checkNotif: false, ephemeral: true };
const { queryAPI } = require('#functions/discord/api/fetch');
const { simpleMenu } = require('#functions/discord/container/menus/pageHandler');

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-notif-list: List notifications!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder().setName('nex-notif-list').setDescription('List NexAPI developer notifications.')
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        const response = await interaction.deferReply({ withResponse: true, flags: 64 });
        if (!devId || interaction.user.id !== devId) return replyContainer(interaction, 'Developer Notifications', ['Not authorized.'], 'warn', null, opts);

        try {
            const result = await queryAPI('/notifs/dev', {});
            if (!result || result.error || !Array.isArray(result.content)) return replyContainer(interaction, 'Developer Notifications', [result?.desc ?? 'Could not load notifications.'], 'warn', null, opts);

            return simpleMenu(interaction, response, 'NexAPI Developer Notifications', result.content.map(notif => `**#${notif.id} — ${notif.title}**\nType: ${notif.type}\n${notif.content}\n<t:${Math.floor(notif.date / 1000)}:F>`), ['No developer notifications.'], { advert: false, checkNotif: false, compressed: true });
        } catch (error) {
            return replyContainer(interaction, 'Developer Notifications', ['Could not contact NexAPI.'], 'warn', null, opts);
        }
    }
};