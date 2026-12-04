const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { simpleMenu } = require('#functions/discord/container/menus/pageHandler');
const { modules } = require('#config/discord/modules');

module.exports = {
    module: "testing",

    helpMenu: [
        `- /modules: View all loaded modules for this bot.`
    ],

    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName('modules')
        .setDescription('View all loaded modules'),

    async execute(interaction) {
        const response = await interaction.deferReply({
            withResponse: true,
            flags: MessageFlags.Ephemeral
        });

        const client = interaction.client;
        const activeModules = client.activeModules;
        const descArray = [];

        // General information
        descArray.push(
            `**Cluster:** ${client.cluster.id}\n` +
            `**Enabled Modules:** ${modules.length}\n` +
            `**Loaded Plugins:** ${activeModules.length}\n` +
            `**Registered Commands:** ${client.commands.size}`
        );

        // Categorize modules
        for (const module of modules) {
            const plugins = activeModules.filter(plugin => plugin.module === module);

            descArray.push(
                `\n### ${module.toUpperCase()} (${plugins.length})`
            );

            if (plugins.length === 0) {
                descArray.push("No plugins loaded.");
                continue;
            }

            for (const plugin of plugins) {
                descArray.push(`- \`${plugin.file}\``);
            }
        }

        await simpleMenu(
            interaction,
            response,
            "Modules",
            descArray,
            ["No plugins loaded."],
            {
                advert: false,
                checkNotif: false,
                compressed: true
            }
        );
    }
};