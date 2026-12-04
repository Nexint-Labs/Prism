const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');

const { getConfig } = require("#functions/core/getConfig");
const { updateURL } = require('#config/cosmetic/config');
const { appName } = getConfig("cosmetic/config");


module.exports = {
    module: "shared",

    helpMenu: [
        `- /source: Source code for ${appName}!`,
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('source')
        .setDescription(`Source code of ${appName}.`)
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        // Defer reply
        const response = await interaction.deferReply({
            withResponse: true,
            flags: MessageFlags.Ephemeral,
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        // Support message
        await replyContainer(
            interaction,
            "Server Info",
            [
                `${appName}Bot's source code is available here! ${updateURL}`
            ],
            "default",
            null,
            {
                advert: false,
                ephemeral: true,
            }
        )
        return;
    }
};