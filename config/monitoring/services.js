module.exports = {
    channelId: process.env.MONITORING_CHANNEL_ID,
    guildId: process.env.MONITORING_GUILD_ID,

    interval: 15000,
    timeout: 5000,
    failureThreshold: 3,

    bots: [
        {
            id: "1459057307215331359",
            name: "Miku"
        },
        {
            id: "1502561636513480724",
            name: "Teto"
        },
        {
            id: "1566650242907119707",
            name: "Neru"
        },
        {
            id: "1462609882279575705",
            name: "Kanade"
        }
    ],

    services: [
        {
            name: "Nexint Dashboard",
            url: "https://dash.nexint.org"
        },
        {
            name: "Nexint API",
            url: "https://api.nexint.org"
        },
        {
            name: "Nexint Dashboard Dev",
            url: "https://admin.nexint.org"
        },
        {
            name: "Nexint Dev API",
            url: "https://dev.nexint.org"
        },
        {
            name: "Sonolus",
            url: "https://sono.nexint.ca"
        },
        {
            name: "Nexint Website",
            url: "https://nexint.org"
        },
        {
            name: "Nexint Website",
            url: "https://nexint.ca"
        },
    ]
};