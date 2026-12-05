const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing1461349746945032276:1461349746945032276>",
    loadEmoji: "<a:loading_rainbow:1567720909786316870>",
    pfpEmoji: "<:miku:1570276414723199127>"
}

module.exports = {
    moduleName: "manager", // This has to be lowercase.
    appName: "Manager", // Plugin Name lol
    appVer: "0.1.0-dev",
    pluginFile: "Prism_PFP.webp",
    singular: "Stardust",
    plural: "Stardust",
    symbol: "✦",
    defaultColor: 0x8494AB,
    emoji,

    botActivity: "Managing Nexint!",
    botStatus: "online",
    botURL: "", // Bot's URL for streaming. Automatically credits me if the botType is streaming!
    botType: ActivityType.Playing,
    intents: [ // Gateway events the bot subscribes to
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildPresences,
    ],
    partials: [ // Partial events the bot subscribes to
        Partials.Channel,
        Partials.Message,
    ],

    // API access?
    api: false, // Whether or not the bot should use the Decentralised API

    modules: [
        "essential",
        "testing",
        "manager",
        "monitoring",
    ]
}