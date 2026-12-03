const { log } = require("#functions/core/log.mjs");
const { getUsername } = require("#functions/discord/core/getUsername");
const { queryJoinMessage } = require("#functions/discord/moderation/databaseQueries/addJoinMessages");
const { queryLeaveMessage } = require("#functions/discord/moderation/databaseQueries/addLeaveMessages");

const channelMessage = async function (ids, member) {

    const channel = member.guild.channels.cache.get(ids.channelId)
        ?? await member.guild.channels.fetch(ids.channelId).catch(() => null);

    if (!channel?.isTextBased()) return;

    // hmm interesting
    let user = member.toString();
    let userName = getUsername(member);
    let server = member.guild.name;
    let memberCount = member.guild.memberCount;
    let msg = "";
    for (let i = 0; i < ids.message.length; i++) {
        let tmpMsg = ids.message[i];
        if (ids.message[i] + ids.message[i + 1] == "${") {
            tmpMsg = ids.message[i];
            while (i < ids.message.length && ids.message[i] != "}") {
                i += 1;
                tmpMsg += ids.message[i];
            }
            switch (tmpMsg.toLowerCase()) {
                case "${user}":
                    tmpMsg = user;
                    break;
                case "${server}":
                    tmpMsg = server;
                    break;
                case "${membercount}":
                    tmpMsg = memberCount;
                    break;
                case "${username}":
                    tmpMsg = userName;
                    break;
            }
        }
        msg += tmpMsg;
    }
    return await channel.send(msg);

}

module.exports = {
    module: "mod",
    async execute(client) {
        // Enforce client
        if (!client) {
            return;
        }

        client.on("guildMemberAdd", async member => {
            try {
                const interaction = {
                    guildId: member.guild.id
                };

                const config = await queryJoinMessage(interaction);

                if (!config) return;

                await channelMessage(config, member);

            } catch (error) {
                log.error("Join message error:", error);
            }
        });

        client.on("guildMemberRemove", async member => {
            try {
                const interaction = {
                    guildId: member.guild.id
                };

                const config = await queryLeaveMessage(interaction);

                if (!config) return;

                await channelMessage(config, member);

            } catch (error) {
                log.error("Leave message error:", error);
            }
        });
    }
}