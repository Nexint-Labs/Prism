const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const opts = { advert: false, checkNotif: false, ephemeral: true };
const { delAPI } = require('#functions/discord/api/fetch');
module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-advert-remove: Removes advertisements!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder().setName('nex-advert-remove').setDescription('Remove an advertisement from NexAPI.')
        .addStringOption(option => option.setName('text').setDescription('Exact advertisement text').setRequired(true))
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) return replyContainer(interaction, 'Remove Advertisement', ['Not authorized.'], 'warn', null, opts);
        const text = interaction.options.getString('text', true);
        const result = await delAPI('/advert', { text });
        return replyContainer(interaction, 'Remove Advertisement', [result.error ? (result.desc ?? 'Request failed.') : 'Advertisement removed.'], result.error ? 'warn' : 'default', null, opts);
    }
};
