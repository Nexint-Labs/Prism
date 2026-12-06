const { SlashCommandBuilder } = require('discord.js');
const { searchActionGif } = require('#functions/discord/api/gifs');

const { expGain } = require('#functions/discord/currency/xp');
const { replyGifContainer, replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { warning } = require('#config/discord/visual/botAssets');
const { klipyKey } = require('#config/discord/api/KlipyAPI');
const { loadAnim } = require('#functions/discord/helpers/load');

const createCharacterGif = function (config) {
    const capsName = config.capsName;
    const name = config.name ?? capsName.toLowerCase();
    const pluralName = config.pluralName ?? `a ${capsName}`;
    const provider = config.provider ?? "klipy";

    return {
        module: config.module,

        helpMenu: [
            `- /${name}: ${capsName} gif!`
        ],

        cooldown: config.cooldown ?? 5,

        data: new SlashCommandBuilder()
            .setName(name)
            .setDescription(`Pulls a gif of ${capsName}!`)
            .setIntegrationTypes([0, 1])
            .setContexts([0, 1, 2]),

        async execute(interaction) {
            await interaction.deferReply({
                withResponse: true
            });

            if (await checkBlacklist(interaction)) {
                return;
            }

            if (provider === "klipy" && !klipyKey) {
                await replyContainer(
                    interaction,
                    "Gif Config Failure",
                    [
                        "The bot owner didn't set up an API key for Klipy."
                    ],
                    "warn",
                    warning,
                    {
                        advert: false
                    }
                );
                return;
            }

            await loadAnim(interaction, [
                "Finding Gif..."
            ], true);

            // Level Gain (50/50)
            if (interaction.guild != null && Math.random() > 0.5) {
                await expGain(interaction.user);
            }

            // Search for GIF
            const results = await searchActionGif({
                query: config.query,
                provider
            });

            if (results == null) {
                await replyContainer(
                    interaction,
                    "Gif Failure",
                    [
                        "Something went wrong when trying to search for a gif!"
                    ],
                    "warn",
                    warning,
                    {
                        advert: false
                    }
                );
                return;
            }

            const title = `Found ${pluralName} Gif!`;

            await replyGifContainer(
                interaction,
                title,
                null,
                results.url,
                results.shortURL,
                results.anime,
                results.provider
            );
        }
    };
};

module.exports = {
    createCharacterGif
};