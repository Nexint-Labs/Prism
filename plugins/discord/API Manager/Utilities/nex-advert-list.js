const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const opts = { advert: false, checkNotif: false, ephemeral: true };
const { getAPI } = require('#functions/discord/api/fetch');
const { simpleMenu } = require('#functions/discord/container/menus/pageHandler');
module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-advert-list: Lists advertisements!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder().setName('nex-advert-list').setDescription('List NexAPI advertisements.')
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        const response = await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) return replyContainer(interaction, 'Advertisements', ['Not authorized.'], 'warn', null, opts);
        const result = await getAPI('/advert');
        if (result.error || result.content?.error || !Array.isArray(result.content?.content)) return replyContainer(interaction, 'Advertisements', [result.desc ?? 'Could not load advertisements.'], 'warn', null, opts);
        return simpleMenu(interaction, response, 'NexAPI Advertisements', result.content.content.map((ad, i) => `${i + 1}. ${ad.name}`), ['No advertisements.'], { advert: false, checkNotif: false, compressed: true });
    }
};
