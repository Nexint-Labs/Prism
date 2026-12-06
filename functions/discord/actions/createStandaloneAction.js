const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { searchActionGif } = require('#functions/discord/api/gifs');

const { expGain } = require('#functions/discord/currency/xp');
const { replyGifContainer, replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { warning } = require('#config/discord/visual/botAssets');
const { klipyKey } = require('#config/discord/api/KlipyAPI');
const { loadAnim } = require('#functions/discord/helpers/load');
const { dmGifNotify } = require('#functions/discord/notify/dmNotify');
const { optOutChk } = require('#functions/discord/opt-out/optOut');
const { postAPI } = require('#functions/discord/api/fetch');

const createStandaloneAction = function (config) {
    return {
        module: config.module,

        helpMenu: config.helpMenu,

        cooldown: config.cooldown ?? 5,

        data: new SlashCommandBuilder()
            .setName(config.name)
            .setDescription(config.description)
            .addUserOption(option =>
                option
                    .setName('user')
                    .setRequired(true)
                    .setDescription(config.targetDescription))
            .addBooleanOption(option =>
                option
                    .setName('notify')
                    .setDescription('Whether or not to notify the person. Defaults to false.'))
            .setIntegrationTypes([0, 1])
            .setContexts([0, 1, 2]),

        async execute(interaction) {
            const embedMessage = await interaction.deferReply({
                withResponse: true
            });

            if (await checkBlacklist(interaction)) {
                return;
            }

            if (config.provider === 'klipy' && !klipyKey) {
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

            const actor = interaction.user;
            const target = interaction.options.getUser("user", true);

            // Opt-out check
            const optedOut = await optOutChk(actor, target);

            // Level Gain (50/50)
            if (interaction.guild != null && Math.random() > 0.5) {
                await expGain(actor);
            }

            // Search for GIF
            const results = await searchActionGif({
                query: config.query,
                provider: config.provider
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

            let description = "One of you has opted out of data collection.";

            if (!optedOut) {
                const findAction = await postAPI(
                    '/actions/updateAction',
                    {
                        userId: actor.id,
                        actionId: target.id,
                        type: config.name
                    }
                );

                const count = findAction?.error
                    ? "(API Unavailable)"
                    : findAction?.content?.value ?? "(API Unavailable)";

                description = config.counter(
                    actor.displayName,
                    target.displayName,
                    count
                );
            }

            const title = config.title(
                actor.displayName,
                target.displayName
            );

            await replyGifContainer(
                interaction,
                title,
                description,
                results.url,
                results.shortURL,
                results.anime,
                results.provider
            );

            // DM notification
            const notify = interaction.options.getBoolean("notify") ?? false;

            if (notify && interaction.contextType !== InteractionContextType.PrivateChannel) {
                const notifdesc = config.notification(
                    actor.displayName,
                    embedMessage?.resource?.message?.url ?? "an interaction"
                );

                await dmGifNotify(
                    target,
                    notifdesc,
                    results.url,
                    results.shortURL,
                    results.anime,
                    results.provider
                );
            }
        }
    };
};

module.exports = {
    createStandaloneAction
};