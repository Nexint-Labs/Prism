const { EmbedBuilder } = require("discord.js");
const { channelId } = require("#config/monitoring/services");

const formatDuration = function (duration) {
    if (duration === null) return "Unknown";

    const seconds = Math.floor(duration / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds / 3600) % 24;
    const minutes = Math.floor(seconds / 60) % 60;
    const remaining = seconds % 60;

    const parts = [];

    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (minutes) parts.push(`${minutes}m`);

    parts.push(`${remaining}s`);

    return parts.join(" ");
};

const notify = async function (client, transition) {
    if (!transition?.previous) return;

    const { current } = transition;

    let color = 0xED4245;
    let durationLabel = "Online time";

    if (current.status === "online") {
        color = 0x57F287;
        durationLabel = "Offline time";
    }

    const embed = new EmbedBuilder()
        .setTitle(`Service went ${current.status}`)
        .setColor(color)
        .setDescription(
            `The service \`${current.name}\` is now \`${current.status}\`.`
        )
        .addFields({
            name: durationLabel,
            value: `\`${formatDuration(current.duration)}\``
        })
        .setTimestamp(current.timestamp);

    const channel = await client.channels.fetch(channelId);

    if (!channel?.isSendable()) {
        throw new Error("Invalid monitoring channel.");
    }

    await channel.send({
        embeds: [embed],
        allowedMentions: { parse: [] }
    });
};

module.exports = {
    notify,
    formatDuration
};