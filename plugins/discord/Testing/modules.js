const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { modules } = require('#config/discord/modules');

module.exports = {
    module: "testing",
    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName('modules')
        .setDescription('View all loaded Prism modules'),

    async execute(interaction) {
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

            const files = [];

            for (const plugin of plugins) {
                files.push(`- \`${plugin.file}\``);
            }

            descArray.push(
                `### ${module.toUpperCase()} (${plugins.length})\n` +
                (files.join('\n') || "No plugins loaded.")
            );
        }

        await replyContainer(
            interaction,
            "Modules",
            descArray,
            "default",
            null,
            {
                ephemeral: true,
                advert: false,
                checkNotif: false,
                separate: true
            }
        );
    }
};