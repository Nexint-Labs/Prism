
const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing1461349746945032276:1461349746945032276>",
    loadEmoji: "<a:loading_rainbow:1570285524315410592>",
    pfpEmoji: "<:neru:1570285461643989033>"
}

module.exports = {
    moduleName: "neru",
    appName: "Neru",
    appVer: "0.8.0-dev",
    pluginFile: "neru.png",
    singular: "Baka",
    plural: "Bakas",
    symbol: "✦",
    defaultColor: 0xDFC35A,
    emoji,

    botActivity: "Baka! | /help",
    botStatus: "online",
    botURL: "",
    botType: ActivityType.Playing,
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildModeration,
    ],
    partials: [
        Partials.Channel,
        Partials.Message,
        Partials.GuildMember,
    ],

    // API access?
    api: true, // Whether or not the bot should use the Decentralised API

    modules: [
        "essential",
        "shared",
        "mod",
        "marry",
        "fun"
    ]
}
