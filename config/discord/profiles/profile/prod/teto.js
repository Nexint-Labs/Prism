
const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing1461349746945032276:1532462723869442068>",
    loadEmoji: "<a:loading_rainbow:1567720909786316870>",
    pfpEmoji: "<:teto:1570294698030137514>"
}

module.exports = {
    moduleName: "teto",
    appName: "Teto",
    appVer: "0.7.1-dev",
    pluginFile: "teto.jpg",
    singular: "Baguette",
    plural: "Baguettes",
    symbol: "🥖",
    defaultColor: 0xFF0000,
    emoji,

    botActivity: "Teto-chan! | /help",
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

    modules: [
        "essential",
        "shared",
        "teto",
        "marry",
    ]
}
