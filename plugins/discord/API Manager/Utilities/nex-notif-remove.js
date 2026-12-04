const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const opts = { advert: false, checkNotif: false, ephemeral: true };
const { delAPI } = require('#functions/discord/api/fetch');

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-notif-remove: Remove notifications!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder().setName('nex-notif-remove').setDescription('Remove a developer notification from NexAPI.')
        .addIntegerOption(option => option.setName('id').setDescription('Developer notification ID').setMinValue(1).setRequired(true))
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true, flags: 64 });
        if (!devId || interaction.user.id !== devId) return replyContainer(interaction, 'Remove Developer Notification', ['Not authorized.'], 'warn', null, opts);

        const id = interaction.options.getInteger('id', true);

        try {
            const result = await delAPI('/notifs/dev', { id });
            const failed = !result || result.error !== false;
            return replyContainer(interaction, 'Remove Developer Notification', [
                failed ? (result?.desc ?? 'Request failed.') : (result.desc ?? 'Developer notification removed.'),
            ], failed ? 'warn' : 'default', null, opts);
        } catch (error) {
            return replyContainer(interaction, 'Remove Developer Notification', ['Could not contact NexAPI.'], 'warn', null, opts);
        }
    }
};