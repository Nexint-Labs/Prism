const { SlashCommandBuilder } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');


module.exports = {
    module: "silly",

    helpMenu: [
        "- /badapple: Bad apple YouTube link."
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('badapple')
        .setDescription('The Bad Apple.')
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        // Defer reply
        const response = await interaction.deferReply({
            withResponse: true,
        });
        
        if (await checkBlacklist(interaction)) {
            return;
        }

        // Add to analytics


        // Send reply
        await replyContainer(
            interaction,
            "Bad Apple",
            [
                "A YouTube link to Bad Apple - https://www.youtube.com/watch?v=FtutLA63Cp8",
                "-# This is a silly command."
            ],
            "default",
            null,
            {ephemeral: false}
        )
    },
};