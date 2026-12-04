const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { delAPI } = require('#functions/discord/api/fetch');
const { replyContainer } = require('#functions/discord/container/replyContainer');

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-whitelist-id: Whitelists someone by ID!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-whitelist-id')
        .setDescription('Whitelist a user across Nexint services.')
        .addStringOption(option => option
            .setName('user')
            .setDescription('User ID')
            .setRequired(true))
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) {
            await replyContainer(interaction, 'Whitelist API', ['You are not authorized to use this tool.'], 'warn', null, { advert: false, checkNotif: false, ephemeral: true });
            return;
        }

        const userId = interaction.options.getString('user', true);
        const user = await interaction.client.users.fetch(userId).catch(() => null);
        const userName = user?.username ?? userId;
        const result = await delAPI('/blacklist', { userId, name: userName, completed: false });
        const message = result.error
            ? (result.status === 409 ? 'User is already whitelisted.' : (result.desc ?? 'The API request failed.'))
            : `Whitelisted <@${userId}> (${userName}) for Nexint services.`;
        await replyContainer(interaction, 'Whitelist API', [message], result.error ? 'warn' : 'default', null, { advert: false, checkNotif: false, ephemeral: true });
    }
};
