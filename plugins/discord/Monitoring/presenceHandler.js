const { bots, guildId } = require("#config/monitoring/services");
const { recordStatus } = require("#functions/monitoring/journal");
const { notify } = require("#functions/monitoring/notify");
const { log } = require("#functions/core/log.mjs");

module.exports = {
    module: "monitoring",

    async execute(client) {
        if (!client) return;

        const guild = client.guilds.cache.get(guildId);

        if (!guild) {
            log.warn("Monitoring guild not found.");
            return;
        }

        if (client.monitoringPresenceStarted) return;

        client.monitoringPresenceStarted = true;

        client.on("presenceUpdate", async (oldPresence, newPresence) => {
            log.info(
                `[Monitoring] Presence: ${newPresence.userId} | ` +
                `${oldPresence?.status} -> ${newPresence.status} | ` +
                `Guild: ${newPresence.guild?.id}`
            );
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

        for (const bot of bots) {
            const presence = guild.presences.cache.get(bot.id);

            if (!presence) continue;

            let status = "online";

            if (presence.status === "offline") {
                status = "offline";
            }

            const transition = recordStatus(
                `discord:${bot.id}`,
                bot.name,
                status
            );

            await notify(client, transition).catch(error => {
                log.error("Initial presence notification failed.", error);
            });
        }

        log.success("Discord presence monitoring started.");
    }
};