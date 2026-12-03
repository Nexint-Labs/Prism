const { bots, guildId } = require("#config/monitoring/services");
const { recordStatus } = require("#functions/monitoring/journal");
const { notify } = require("#functions/monitoring/notify");
const { log } = require("#functions/core/log.mjs");

module.exports = {
    module: "monitoring",

    async execute(client) {
        if (!client) return;
        
        client.on("presenceUpdate", async (oldPresence, newPresence) => {
            try {
                if (newPresence.guild.id !== guildId) return;

                const bot = bots.find(
                    bot => bot.id === newPresence.userId
                );

                if (!bot) return;

                let status = "online";

                if (newPresence.status === "offline") {
                    status = "offline";
                }

                const transition = recordStatus(
                    `discord:${bot.id}`,
                    bot.name,
                    status
                );

                await notify(client, transition);
            } catch (error) {
                log.error("Presence monitoring failed.", error);
            }
        });
    }
};