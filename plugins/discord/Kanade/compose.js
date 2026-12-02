const { SlashCommandBuilder } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { addCommandsUsed } = require('#functions/discord/analytics/usageData');
const { loadAnim } = require('#functions/discord/helpers/load');
const { getBeat, getKey, getProgression } = require('#functions/discord/compose/randomize');

module.exports = {
    module: "kanade",
    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('compose')
        .setDescription('Compose to the beat! 🎶')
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

        // Load animation
        await loadAnim(
            interaction,
            [`Obtaining your beat... 🎶`],
            false
        )

        // Add to analytics
        await addCommandsUsed(interaction.user);

        const info = getBeat();
        const keyInfo = getKey();
        const chords = getProgression(keyInfo.key, keyInfo.scale);

        // Send reply
        await replyContainer(
            interaction,
            "Compose",
            [
                `BPM: ${info.bpm}`,
                `Genre: ${info.name}`,
                `Time: ${info.timeSignature}`,
                `Key: ${keyInfo.key} ${keyInfo.scale}`,
                `Chord Progression: ${chords.join(" - ")}`
            ],
            "default",
            null,
            { ephemeral: false }
        )
    },
};