const { ActivityType, GatewayIntentBits, Partials } = require("discord.js")

const emoji = {
    typeEmoji: "<a:typing1461349746945032276:1461349746945032276>", // Typing PFP
    loadEmoji: "<a:loading_rainbow:1569488976904200292>", // Loading PFP
    pfpEmoji: "<:Prism_PFP:1569591280542158898>" // Emoji representation of the bots PFP
}

module.exports = {
    moduleName: "prism", // This has to be lowercase.
    appName: "Prism", // Plugin Name lol
    appVer: "0.0.0-dev",
    pluginFile: "Prism_PFP.webp",
    singular: "Stardust",
    plural: "Stardust",
    symbol: "✦",
    defaultColor: 0xA78BDA,
    emoji,

    botActivity: "Thinking About You! | /help",
    botStatus: "online",
    botURL: "", // Bot's URL for streaming. Automatically credits me if the botType is streaming!
    botType: ActivityType.Playing,
    intents: [ // Gateway events the bot subscribes to
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildModeration,
    ],
    partials: [ // Partial events the bot subscribes to
        Partials.Channel,
        Partials.Message,
        Partials.GuildMember,
    ],

    // API access?
    api: true, // Whether or not the bot should use the Decentralised API

    modules: [
        "essential",
        "shared",
        "testing",
        // "manager",
        // Neru Specific Tests
        /*
        "mod",
        "actionv2",
        */
        // Kanade specific tests
        "kanade",
        "silly",
        "sekai",
        "marry",
        "gifsv2",
        "voca",
    ]
}