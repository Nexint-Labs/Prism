const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { simpleMenu } = require('#functions/discord/container/menus/pageHandler');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');

module.exports = {
    module: "shared",
    cooldown: 3,

    helpMenu: [
        "- /help: Displays the help menu."
    ],

    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Need help tinkering?')
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),

    async execute(interaction) {
        const response = await interaction.deferReply({
            withResponse: true,
            flags: MessageFlags.Ephemeral
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const helpArray = [];
        const modules = [];

        // Discover modules with help entries.
        for (const entry of interaction.client.helpMenu) {
            if (!modules.includes(entry.module)) {
                modules.push(entry.module);
            }
        }

        modules.sort();

        // Generate help menu by module.
        for (const module of modules) {
            helpArray.push(`**${module.toUpperCase()}**`);

            const entries = interaction.client.helpMenu
                .filter(entry => entry.module === module)
                .sort((a, b) => a.content.localeCompare(b.content));

            for (const entry of entries) {
                helpArray.push(entry.content);
            }

            helpArray.push("");
        }

        await simpleMenu(
            interaction,
            response,
            "Help Menu",
            helpArray,
            ["There is no help available."],
            {
                compressed: true,
                checkNotif: false,
                advert: false
            }
        );
    }
};