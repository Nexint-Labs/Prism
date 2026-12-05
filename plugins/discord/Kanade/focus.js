const { SlashCommandBuilder } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { calcDuration } = require('#functions/discord/helpers/calcDuration');
const delay = require('@nexint/lumina/core/delay');
const { dmNotify } = require('#functions/discord/notify/dmNotify');
const { pfp } = require('#config/discord/visual/botAssets');
const { log } = require('@nexint/lumina/core/log.mjs');


module.exports = {
    module: "kanade",

    helpMenu: [
        "- /focus <args>: Lock in twin."
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('focus')
        .setDescription('Focus for a set period of time.')
        .addStringOption(option =>
            option
                .setName('value')
                .setRequired(true)
                .setDescription('Duration?'))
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
        const duration = calcDuration(interaction.options.getString("value"))

        if (duration === null) {
            await replyContainer(
                interaction,
                "Focus",
                [
                    "Duration is invalid.",
                    "Duration must be of format: 2s, 10m, 1h, 15d, etc."
                ],
                "default",
                null,
                { ephemeral: false }
            )
            return;
        }

        // Send reply
        await replyContainer(
            interaction,
            "Focus",
            [
                "Lock in twin.",
                `Your focus session ends <t:${Math.floor((Date.now() + duration * 1000) / 1000)}:R>.`
            ],
            "default",
            null,
            { ephemeral: false }
        )

        await delay(duration * 1000);

        const result = await dmNotify(
            interaction.user,
            [
                "Your focus session has ended.",
                "Thank you for using Kanade."
            ],
            pfp,
            false
        )
        if (result !== 0 && result.rawError.message != "Cannot send messages to this user") {
            log.error("An error has occured", result)
        }
    },
};