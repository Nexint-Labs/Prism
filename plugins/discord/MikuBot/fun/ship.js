const { calcDate } = require('#functions/dateCalc/calcOdds');

const { SlashCommandBuilder } = require('discord.js');

const { replyContainer } = require('#functions/discord/container/replyContainer');
const { loadAnim } = require('#functions/discord/helpers/load');
const { getAnswer } = require('#config/discord/fun/8ball');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const delay = require('#functions/core/delay');
const { getUsername } = require('#functions/discord/core/getUsername');
const { warning } = require('#config/discord/visual/botAssets');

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
                .setName('user')
                .setRequired(true)
                .setDescription('Initial user.'))
        .addUserOption(option =>
            option
                .setName('target')
                .setRequired(true)
                .setDescription('Target user'))
        .addStringOption(option =>
            option
                .setName('modify')
                .setDescription('Rig the odds (<1 is worse, >1 is better)'))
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

        // Still defined as self lol
        const self = interaction.options.getUser("user")
        const target = interaction.options.getUser("target")

        // Artificial Embed
        await loadAnim(
            interaction,
            ["Calculating odds..."],
            false
        )

        const selfName = getUsername(self)
        const targetName = getUsername(target)

        let modifyOdds = Number(interaction.options.getString("modify"))

        if (!Number.isFinite(modifyOdds)) {
            modifyOdds = 1
        }
        if (modifyOdds <= 0) {
            modifyOdds = 1
        }

        if (self.id == target.id) {
            await replyContainer(
                interaction,
                "Ship",
                [
                    `You cannot ship someone with themselves.`
                ],
                "warn",
                warning
            )
            return
        }

        modifyOdds = 1 / modifyOdds

        const odds = await calcDate(self.username.toLowerCase(), target.username.toLowerCase(), modifyOdds)
        
        let message = "";
        if(odds < 5){
            message = `${selfName} does NOT have a chance...`
        } else if(odds < 50){
            message = `${selfName} has a good chance...`
        } else if(odds < 75){
            message = `${selfName} should totally go for it!`
        } else {
            message = `${selfName}, PLEASE go for it!`
        }

        await delay(2000);

        await replyContainer(
            interaction,
            "Ship",
            [
                `${selfName}'s odds of dating ${targetName} are:`,
                `### ${odds.toFixed(2)}%!`,
                message
            ],
            "default"
        )
    },
};