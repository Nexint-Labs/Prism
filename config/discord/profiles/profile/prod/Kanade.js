const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing:1578213626853073046>", // Typing PFP
    loadEmoji: "<a:loading_rainbow:1578213376956440736>", // Loading PFP
    pfpEmoji: "<:kanadepfp:1578213327065186457>" // Emoji representation of the bots PFP
}

module.exports = {
    moduleName: "kanade", // This has to be lowercase.
    appName: "Kanade", // Plugin Name lol
    appVer: "0.0.1-dev",
    pluginFile: "kanade pfp.jpg",
    singular: "Note",
    plural: "Notes",
    symbol: "✦",
    defaultColor: 0xD2D5E0,
    emoji,

    botActivity: "Composing | /help",
    botStatus: "online",
    botURL: "", // Bot's URL for streaming. Automatically credits me if the botType is streaming!
    botType: ActivityType.Playing,
    intents: [ // Gateway events the bot subscribes to
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
    ],
    partials: [ // Partial events the bot subscribes to
        Partials.Channel,
        Partials.Message,
    ],

    // API access?
    api: true, // Whether or not the bot should use the Decentralised API

    modules: [
        "essential",
        "shared",
        "kanade",
        "silly",
        "sekai",
        "marry",
        "gifsv2",
        "voca",
    ]
}