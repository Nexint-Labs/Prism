const {
    syncGuildDirectory
} = require("#functions/discord/analytics/guilds");

const { log } = require("#functions/core/log.mjs");

const syncGuilds = async function (
    botId, entries, observedAt
) {
    return await guildDB.transaction({
        type: Transaction.TYPES.IMMEDIATE
    }, async transaction => {
        const existing = await guilds.findAll({
            where: { botId },
            transaction,
            raw: true
        });

        const existingGuilds = {};
        const seenGuilds = {};
        const records = [];

        for (const guild of existing) {
            existingGuilds[guild.guildId] = guild;
        }

        for (const entry of entries) {
            seenGuilds[entry.guildId] = true;

            const previous = existingGuilds[entry.guildId];

            if (
                previous &&
                Number(previous.lastSeen) >= observedAt
            ) {
                continue;
            }

            records.push({
                botId,
                guildId: entry.guildId,
                name: entry.name,
                icon: entry.icon ?? null,
                memberCount: entry.memberCount,
                joinedAt: entry.joinedAt ?? null,
                leftAt: null,
                lastSeen: observedAt,
                active: true
            });
        }

        if (records.length) {
            await guilds.bulkCreate(records, {
                updateOnDuplicate: [
                    "name",
                    "icon",
                    "memberCount",
                    "joinedAt",
                    "leftAt",
                    "lastSeen",
                    "active",
                    "updatedAt"
                ],
                transaction
            });
        }

        let reconciled = 0;

        for (const guild of existing) {
            if (!guild.active) continue;
            if (seenGuilds[guild.guildId]) continue;

            if (
                Number(guild.lastSeen) >= observedAt
            ) {
                continue;
            }

            await guilds.update({
                active: false,
                leftAt: observedAt,
                lastSeen: observedAt
            }, {
                where: {
                    botId,
                    guildId: guild.guildId
                },
                transaction
            });

            reconciled += 1;
        }

        return {
            botId,
            synchronized: entries.length,
            updated: records.length,
            reconciled
        };
    });
};

module.exports = {
    syncGuilds
};