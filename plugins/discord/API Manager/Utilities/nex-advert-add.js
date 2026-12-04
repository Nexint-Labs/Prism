const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { postAPI } = require('#functions/discord/api/fetch');
const { replyContainer } = require('#functions/discord/container/replyContainer');

const opts = { advert: false, checkNotif: false, ephemeral: true };

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-advert-add: Creates advertisements!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-advert-add')
        .setDescription('Create an advertisement in NexAPI.')
        .addStringOption(option => option
            .setName('text')
            .setDescription('Advertisement text to publish')
            .setMinLength(1)
            .setMaxLength(1000)
            .setRequired(true))
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true, flags: 64 });
        if (!devId || interaction.user.id !== devId) {
            return replyContainer(interaction, 'Add Advertisement', ['Not authorized.'], 'warn', null, opts);
        }
        const text = interaction.options.getString('text', true).trim();
        if (!text) return replyContainer(interaction, 'Add Advertisement', ['Advertisement text cannot be blank.'], 'warn', null, opts);

        try {
            const result = await postAPI('/advert', { text });
            const failed = !result || result.error !== false;
            return replyContainer(interaction, 'Add Advertisement', [
                failed ? (result?.desc ?? 'NexAPI did not confirm advertisement creation.') : (result.desc ?? 'Advertisement created.'),
            ], failed ? 'warn' : 'default', null, opts);
        } catch (error) {
            return replyContainer(interaction, 'Add Advertisement', ['Could not contact NexAPI.'], 'warn', null, opts);
        }
    },
};
