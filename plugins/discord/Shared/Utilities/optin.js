const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { loadAnim } = require('#functions/discord/helpers/load');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { warning } = require('#config/discord/visual/botAssets');
const { delAPI } = require('#functions/discord/api/fetch');

module.exports = {
    module: "shared",

    helpMenu: [
        `- /data-opt-in: Opt in to data tracking!`
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('data-opt-in')
        .setDescription('Opt in to data collection.'),
    async execute(interaction) {

        // Notify Toggle
        await loadAnim(interaction, [
            "Opting in...",
        ], true)

        if (await checkBlacklist(interaction)) {
            return;
        }

        // Opt-in
        const optin = await delAPI("/opt-out", {
            userId: interaction.user.id
        })
        if (optin.error) {
            await replyContainer(
                interaction,
                "Opt In",
                ["Already opted in."],
                "warn",
                warning,
                { advert: false, }
            )
            return
        }
        await replyContainer(
            interaction,
            "Opt In",
            ["✅ Opted in to data collection."],
            "default",
            null,
            { advert: false, }
        )
    },
};