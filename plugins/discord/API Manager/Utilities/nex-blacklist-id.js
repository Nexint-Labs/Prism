const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { postAPI } = require('#functions/discord/api/fetch');
const { replyContainer } = require('#functions/discord/container/replyContainer');

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-blacklist-id: Blacklist someone by ID!"
    ],
    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-blacklist-id')
        .setDescription('Blacklist a user across Nexint services.')
        .addStringOption(option => option
            .setName('user')
            .setDescription('User ID')
            .setRequired(true))
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) {
            await replyContainer(interaction, 'Blacklist API', ['You are not authorized to use this tool.'], 'warn', null, { advert: false, checkNotif: false, ephemeral: true });
            return;
        }

        const userId = interaction.options.getString('user', true);
        const user = await interaction.client.users.fetch(userId).catch(() => null);
        const userName = user?.username ?? userId;
        const result = await postAPI('/blacklist', { userId, name: userName, completed: false });
        const message = result.error
            ? (result.status === 409 ? 'User is already blacklisted.' : (result.desc ?? 'The API request failed.'))
            : `Blacklisted <@${userId}> (${userName}) from Nexint services.`;
        await replyContainer(interaction, 'Blacklist API', [message], result.error ? 'warn' : 'default', null, { advert: false, checkNotif: false, ephemeral: true });
    }
};
