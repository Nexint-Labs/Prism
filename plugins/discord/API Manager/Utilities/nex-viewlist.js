const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { getAPI } = require('#functions/discord/api/fetch');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { simpleMenu } = require('#functions/discord/container/menus/pageHandler');

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-viewlist: Views the blacklist!"
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-viewlist')
        .setDescription('View the Nexint blacklist.')
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        const response = await interaction.deferReply({ withResponse: true });
        if (!devId || interaction.user.id !== devId) {
            await replyContainer(interaction, 'Viewlist API', ['You are not authorized to use this tool.'], 'warn', null, { advert: false, checkNotif: false, ephemeral: true });
            return;
        }

        const result = await getAPI('/blacklist');
        if (result.error || !Array.isArray(result.content?.blacklist)) {
            await replyContainer(interaction, 'Viewlist API', [result.desc ?? 'Could not retrieve the blacklist.'], 'warn', null, { advert: false, checkNotif: false, ephemeral: true });
            return;
        }
        const users = result.content.blacklist.map(entry =>
            `- <@${entry.userid}> (\`${entry.user ?? 'Unknown'}\` / ${entry.userid})`
        );
        await simpleMenu(interaction, response, 'Nexint API Blacklist', users, ['No blacklisted users.'], {
            advert: false, checkNotif: false, compressed: true
        });
    }
};
