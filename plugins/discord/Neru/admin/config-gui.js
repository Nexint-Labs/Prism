
const { InteractionContextType, SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { pageMenu } = require("#functions/discord/container/menus/pagination");
const { createConfigEngine } = require('#functions/discord/moderation/helpers/configEngine');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');

module.exports = {
    module: "mod",

    helpMenu: [
        `- /config-gui: Configure the server with a GUI!`
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('config-gui')
        .setDescription('Configuration commands. Only accessable to server admins.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .setContexts(InteractionContextType.Guild),
    async execute(interaction) {

        // Configuration menus should only be visible to manage guild
        const response = await interaction.deferReply({
            withResponse: true,
            flags: MessageFlags.Ephemeral
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const { onSubmit, updateValues } = createConfigEngine(interaction);

        const itemArray = await updateValues();

        // Display all six configuration categories on one page.
        await pageMenu(
            interaction,
            response,
            "Server Settings:",
            itemArray,
            onSubmit,
            updateValues,
            false,
            3,
            { inspectConfig: true, advert: false }
        );
    }
};
