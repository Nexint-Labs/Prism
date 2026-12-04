const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { postAPI } = require('#functions/discord/api/fetch');
const { replyContainer } = require('#functions/discord/container/replyContainer');

const opts = { advert: false, checkNotif: false, ephemeral: true };

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-notif-add: Add notifications!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-notif-add')
        .setDescription('Create a developer notification in NexAPI.')
        .addStringOption(option => option
            .setName('type')
            .setDescription('Notification type')
            .setMinLength(1)
            .setMaxLength(100)
            .setRequired(true))
        .addStringOption(option => option
            .setName('title')
            .setDescription('Notification title')
            .setMinLength(1)
            .setMaxLength(100)
            .setRequired(true))
        .addStringOption(option => option
            .setName('content')
            .setDescription('Notification content to publish')
            .setMinLength(1)
            .setMaxLength(1000)
            .setRequired(true))
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true, flags: 64 });
        if (!devId || interaction.user.id !== devId) {
            return replyContainer(interaction, 'Add Developer Notification', ['Not authorized.'], 'warn', null, opts);
        }

        const type = interaction.options.getString('type', true).trim();
        const title = interaction.options.getString('title', true).trim();
        const content = interaction.options.getString('content', true).trim();

        if (!type || !title || !content) return replyContainer(interaction, 'Add Developer Notification', ['Notification fields cannot be blank.'], 'warn', null, opts);

        try {
            const result = await postAPI('/notifs/dev', { type, title, content });
            const failed = !result || result.error !== false;
            return replyContainer(interaction, 'Add Developer Notification', [
                failed ? (result?.desc ?? 'NexAPI did not confirm notification creation.') : (result.desc ?? 'Developer notification created.'),
            ], failed ? 'warn' : 'default', null, opts);
        } catch (error) {
            return replyContainer(interaction, 'Add Developer Notification', ['Could not contact NexAPI.'], 'warn', null, opts);
        }
    },
};