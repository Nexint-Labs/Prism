
const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing1461349746945032276:1461349746945032276>",
    loadEmoji: "<a:loading_rainbow:1567720909786316870>",
    pfpEmoji: "<:miku:1570276414723199127>"
}

module.exports = {
    moduleName: "miku",
    appName: "Miku",
    appVer: "0.8.1-dev",
    pluginFile: "miku.jpg",
    singular: "Coin",
    plural: "Coins",
    symbol: "🪙",
    defaultColor: 0x39C5BB,
    emoji,

    botActivity: "Miku~ | /help",
    botStatus: "online",
    botURL: "",
    botType: ActivityType.Playing,
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
    ],
    partials: [
        Partials.Channel,
        Partials.Message,
    ],

    // API access?
    api: true, // Whether or not the bot should use the Decentralised API

    modules: [
        "essential",
        "shared",
        "marry",
        "currency",
        "fun",
        "gifsv2",
        "voca",
        "actionv2",
        "sekai",
    ]
}
