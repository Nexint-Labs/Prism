/**
 * This file is outdated.
 * Scheduled for deletion eventually.
 */
const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { searchActionGif } = require('#functions/discord/api/gifs');
const { addCommandsUsed } = require('#functions/discord/analytics/usageData');
const { expGain } = require('#functions/discord/currency/xp');
const { replyGifContainer, replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { warning } = require('#config/discord/visual/botAssets');
const { klipyKey } = require('#config/discord/api/KlipyAPI');
const { loadAnim } = require('#functions/discord/helpers/load');
const { dmGifNotify } = require('#functions/discord/notify/dmNotify');
const { optOutChk } = require('#functions/discord/opt-out/optOut');
const { postAPI } = require('#functions/discord/api/fetch');
const { pluralValues } = require('#functions/discord/core/pluralValues');

const actions = {
    poke: { query: 'poke', provider: 'nexapi' },
    boop: { query: 'poke', provider: 'nexapi' },
    hug: { query: 'hug', provider: 'nexapi' },
    pat: { query: 'pat', provider: 'nexapi' },
    kill: { query: 'anime murder kill', provider: 'klipy' },
    punch: { query: 'punch', provider: 'nexapi' },
    kick: { query: 'kick', provider: 'nekos' },
    wave: { query: 'wave', provider: 'nexapi' },
    bonk: { query: 'bonk', provider: 'nekos' },
    cuddle: { query: 'cuddle', provider: 'nexapi' }
};

module.exports = {
    module: "teto",
    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('action')
        .setDescription('Performs an action towards someone!')
        .addStringOption(option =>
            option
                .setName('action')
                .setDescription('Which action?')
                .setRequired(true)
                .addChoices(
                    { name: 'Poke', value: 'poke' },
                    { name: 'Boop', value: 'boop' },
                    { name: 'Hug', value: 'hug' },
                    { name: 'Pat', value: 'pat' },
                    { name: 'Kill', value: 'kill' },
                    { name: 'Punch', value: 'punch' },
                    { name: 'Kick', value: 'kick' },
                    { name: 'Wave', value: 'wave' },
                    { name: 'Bonk', value: 'bonk' },
                    { name: 'Cuddle', value: 'cuddle' },
                ))
        .addUserOption(option =>
            option
                .setName('user')
                .setRequired(true)
                .setDescription('The person to perform this action to.'))
        .addBooleanOption(option =>
            option
                .setName('notify')
                .setDescription('Whether or not to notify the person. Defaults to false.'))
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),
    async execute(interaction) {
        const embedMessage = await interaction.deferReply({
            withResponse: true,
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const actionProcessed = interaction.options.getString("action");
        const action = actions[actionProcessed];

        // Check for klipy key
        if (action.provider === 'klipy' && !klipyKey) {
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
            )
            return;
        }

        await loadAnim(interaction, [
            "Finding Gif...",
        ], true)

        // Opt-out check
        let optedOut = await optOutChk(interaction.user, interaction.options.getUser("user"));

        // Add to analytics
        await addCommandsUsed(interaction.user);

        // Level Gain (50/50)
        if (interaction.guild != null && Math.random() > 0.5) {
            await expGain(interaction.user);
        }

        // Search for gif
        const results = await searchActionGif(action)

        // Handle null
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
            )
            return
        }

        // Description?
        let description = `One of you has opted out of data collection.`;
        if (!optedOut) {

            let findAction = await postAPI(
                '/actions/updateAction',
                {
                    userId: interaction.user.id,
                    actionId: interaction.options.getUser("user").id,
                    type: interaction.options.getString("action"),
                }
            );
            if (findAction.error) {
                findAction = {
                    error: true,
                    content: {
                        value: "(API Unavailable)"
                    }
                }
            }
            description = `${interaction.user.displayName} has ${actionProcessed}'d ${interaction.options.getUser("user").displayName} ${findAction.content.value} time${pluralValues(findAction.content.value)}!`;
        }

        // Title?
        let title = `${interaction.user.displayName} ${actionProcessed}s ${interaction.options.getUser("user").displayName}`;

        // Send gif
        await replyGifContainer(
            interaction,
            title,
            description,
            results.url,
            results.shortURL,
            results.anime,
            results.provider
        )

        // DM Notify
        let notifdesc = `${interaction.user.displayName} ${actionProcessed}'d you in the channel ${embedMessage.resource.message.url}!`;
        let notify = interaction.options.getBoolean("notify");
        if (notify == null) {
            notify = false;
        }
        if (notify && interaction.contextType !== InteractionContextType.PrivateChannel) {
            await dmGifNotify(
                interaction.options.getUser("user"),
                notifdesc,
                results.url,
                results.shortURL,
                results.anime,
                results.provider
            );
        }
        return;
    }
};