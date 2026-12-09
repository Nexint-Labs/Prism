module.exports = {

    // Server
    apiName: "NexAPI", // API Name, change this to whatever you like
    apiServer: process.env.SERVER_URL ?? "", // no slash at the end
    apiToken: process.env.SERVER_TOKEN ?? "",
    header: process.env.SERVER_HEADER ?? "",
    delay: 300, // delay before checking servers (caching), idk if this issuse anywhere help
    apiExt: "/api/v1", // API Extension

    // these settings are meant to be non intrusive lol
    advertChance: 0.00390401, // Chance of an advertisement (0 to 1)
    notifChance: 0.05, // Chance of a notification (0 to 1)
}