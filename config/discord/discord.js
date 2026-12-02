const { getConfig } = require("#functions/core/getConfig");
const { profile } = require("#config/discord/profiles/index");
const { devName } = getConfig("core/core");
const { appName } = getConfig("cosmetic/config");
const { date } = require("#functions/core/date")
const { GatewayIntentBits, Partials } = require("discord.js");

module.exports = {

    // Discord Bot stuff
    // This config handles the Discord bot.

    // Bot stuff, including all API keys.
    discordToken: process.env.DISCORD_TOKEN, // Bot Token
    clientId: process.env.DISCORD_CLIENT_ID, // Bot Client ID
    devId: process.env.DEV_ID, // Dev ID
    devGuild: process.env.DEV_GUILD_ID, // dev guild ID
    intents: profile.intents,
    partials: profile.partials,

    botActivity: profile.botActivity,
    botStatus: profile.botStatus,
    botURL: profile.botURL,
    botType: profile.botType,
    footerText: `${appName} © ${date.getFullYear()}. · By @${devName}`,
    inviteChannelID: process.env.INVITE_CHANNEL_ID ?? "", // Optional
}