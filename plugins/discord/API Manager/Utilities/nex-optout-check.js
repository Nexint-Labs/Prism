const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const opts = { advert: false, checkNotif: false, ephemeral: true };
const { queryAPI } = require('#functions/discord/api/fetch');
module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-optout-check: Check opt out status of others!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder().setName('nex-optout-check').setDescription('Inspect NexAPI opt-out state for a user pair.')
        .addStringOption(option => option.setName('first-id').setDescription('First user ID').setRequired(true))
        .addStringOption(option => option.setName('second-id').setDescription('Optional second user ID'))
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) return replyContainer(interaction, 'Opt-out Lookup', ['Not authorized.'], 'warn', null, opts);
        const firstId = interaction.options.getString('first-id', true);
        const secondId = interaction.options.getString('second-id');
        const result = await queryAPI('/opt-out', { firstId, ...(secondId ? { secondId } : {}) });
        const details = result.error ? (result.desc ?? 'Request failed.') : JSON.stringify(result.content ?? result);
        return replyContainer(interaction, 'Opt-out Lookup', [String(details).slice(0, 1800)], result.error ? 'warn' : 'default', null, opts);
    }
};
