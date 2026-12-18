const { calcDate } = require('#functions/dateCalc/calcOdds');

const { SlashCommandBuilder } = require('discord.js');

const { replyContainer } = require('#functions/discord/container/replyContainer');
const { loadAnim } = require('#functions/discord/helpers/load');
const { getAnswer } = require('#config/discord/fun/8ball');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const delay = require('#functions/core/delay');
const { getUsername } = require('#functions/discord/core/getUsername');

module.exports = {
    module: "fun",

    helpMenu: [
        `- /ship <user 1> <user 2>: Ship yourself with others!`
    ],

    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('ship')
        .setDescription('Ship yourself with others!')
        .addUserOption(option =>
            option
                .setName('target')
                .setRequired(true)
                .setDescription('Target user'))
        .addUserOption(option =>
            option
                .setName('user')
                .setDescription('Initial user, default is you.'))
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

        let self = interaction.options.getUser("user")

        if(!self){
            self = interaction.user
        }

        // Artificial Embed
        await loadAnim(
            interaction,
            ["Calculate odds..."],
            false
        )

        const selfName = getUsername(self)
        const targetName = getUsername(interaction.options.getUser("target"))

        const odds = await calcDate(selfName, targetName, 1)

        await delay(2000);

        await replyContainer(
            interaction,
            ":8ball: 8ball",
            [
                `${selfName}'s odds of dating ${targetName} are:`,
                `${odds} percent!`
            ],
            "default"
        )
    },
};