const { LinkifyIt } = require("linkify-it");
const { queryModeration } = require("#functions/discord/moderation/databaseQueries/addModerate");
const { detectProfanity, detectSlurs } = require("#functions/discord/moderation/helpers/profanityFilter");
const { automodDeletedMessages } = require("#functions/discord/moderation/deletedMessages");
const { moderateContainer } = require('#functions/discord/moderation/moderateContainer');
const { Message, MessageFlags } = require("discord.js");
const delay = require('#functions/core/delay');
const { log } = require("#functions/core/log.mjs");
const linkify = new LinkifyIt({ fuzzyLink: true });
const { queryModChannels } = require(
    "#functions/discord/moderation/databaseQueries/addModChannels"
);
const { createModerationCase } = require(
    "#functions/discord/moderation/databaseQueries/addModCase"
);
const { querySpam } = require(
    "#functions/discord/moderation/databaseQueries/addSpam"
);

const { trackSpam } = require(
    "#functions/discord/moderation/helpers/spamTracker"
);
const { queryWordFilter } = require(
    "#functions/discord/moderation/databaseQueries/wordFilter"
);
const { queryBypass } = require(
    "#functions/discord/moderation/databaseQueries/bypass"
);
const { detectWordFilter } = require(
    "#functions/discord/moderation/helpers/wordFilter"
);
const { containerMaker } = require(
    "#functions/discord/moderation/helpers/containerMaker"
);
const { getUsername } = require("../core/getUsername");
const pendingHoneypotActions = new Set();

const whitelist = new Set([
    'tenor.com',
    'cdn.discordapp.com',
    'cdn.discord.com',
    'cdn.discord.gg',
    'media.discordapp.net'
]);

/**
 * Allowed URL
 * @param {String} url 
 * @returns 
 */
const isAllowedURL = (url) => {
    try {
        let parsed;
        if (url.includes('://')) {
            parsed = new URL(url)
        } else {
            parsed = new URL(`https://${url}`)
        }

        const hostname = parsed.hostname.toLowerCase();
        if (whitelist.has(hostname) || hostname === 'discord.com' && (parsed.pathname === '/channels' || parsed.pathname.startsWith('/channels/'))) {
            return true;
        } else {
            return false;
        }
    } catch {
        return false;
    }
};

const isBypassed = async function (
    interaction,
    msg,
    category
) {
    const bypassed = await queryBypass(
        interaction,
        category
    );

    return bypassed.includes(msg.channelId) ||
        (
            msg.channel?.isThread() &&
            bypassed.includes(msg.channel.parentId)
        );
};

/**
 * Delete a message
 * @param {Message} msg 
 * @returns 
 */
const deleteMessage = async function (msg) {

    if (msg.deletable) {
        automodDeletedMessages.add(msg.id);

        setTimeout(() => {
            automodDeletedMessages.delete(msg.id);
        }, 30000);

        try {
            await msg.delete();
            return true;
        } catch (error) {
            automodDeletedMessages.delete(msg.id);
            throw error;
        }
    }
    return false;

}

/**
 * Log a warning
 * @param {Message} msg 
 * @param {String} reason 
 * @returns 
 */
const logWarning = async function (msg, reason) {
    try {
        await moderateContainer(msg.client, msg.guildId, "automod", reason, msg);
    } catch (error) {
        log.error("Logging failed:", error);
    }
}


/**
 * Send a warning
 * @param {Message} msg 
 * @param {String} reason 
 * @returns 
 */
const sendWarning = async function (msg, reason) {
    try {
        const warning = await msg.channel.send(
            `${msg.author}, ${reason}`,
        );

        await delay(5000);
        await warning.delete().catch(() => { });
    } catch (error) {
        log.error("Warning failed:", error);
    }
}


/**
 * Moderate a message
 * @param {Message} msg 
 * @returns 
 */
const moderateMessage = async function (msg, isEdit = false) {
    if (msg.author.id != msg.client.user.id && msg.guild != null && msg.author.bot == false) {
        // compatibility shim
        const interaction = {
            guildId: msg.guildId,
            channelId: msg.channelId
        }
        if (!isEdit && await honeypotModerate(interaction, msg)) {
            return;
        }
        if (!isEdit && await spamModerate(interaction, msg)) {
            return;
        }
        if (await inviteModerate(interaction, msg)) {
            return;
        };
        if (await linkModerate(interaction, msg)) {
            return;
        };
        if (await swearModerate(interaction, msg)) {
            return;
        }
        if (await slurModerate(interaction, msg)) {
            return;
        }
        if (await wordFilterModerate(interaction, msg)) {
            return;
        }
    }
}

const inviteModerate = async function (interaction, msg) {
    const invite = await queryModeration(interaction, "invite");
    if (
        !invite ||
        await isBypassed(interaction, msg, "invite")
    ) {
        return false;
    }

    const links = linkify.match(msg.content) ?? [];

    const hasInvite = links.some(link => {
        try {
            const url = new URL(link.url);
            const hostname = url.hostname.toLowerCase();
            const pathname = url.pathname.toLowerCase();
            if (hostname === "discord.gg" || ((hostname === "discord.com" || hostname === "discordapp.com") && pathname.startsWith("/invite/")
            )) {
                return true
            } else {
                return false
            }
        } catch {
            return false;
        }
    });

    if (!hasInvite) {
        return false;
    }

    if (!await deleteMessage(msg)) {
        return false;
    }

    await logWarning(msg, "Message contained Discord Invite links.");
    await sendWarning(msg, "Invites are not allowed in this server. Hmph!");

    return true;
};
const linkModerate = async function (interaction, msg) {

    let link = await queryModeration(interaction, "links")

    if (
        link &&
        !await isBypassed(interaction, msg, "links")
    ) {

        const links = linkify.match(msg.content) ?? [];

        const hasBlockedLink = links.some(link =>
            !isAllowedURL(link.url)
        );

        if (!hasBlockedLink) {
            return false;
        }

        if (!await deleteMessage(msg)) {
            return false;
        }

        await logWarning(msg, "Message contained non-whitelisted links.");
        await sendWarning(msg, "Links are not allowed in this server, baka.");

        return true;
    }

    return false;

}
const swearModerate = async function (interaction, msg) {
    let swears = await queryModeration(interaction, "swears")

    if (swears) {
        const swearDetect = detectProfanity(msg.content);
        if (swearDetect) {

            if (!await deleteMessage(msg)) {
                return false;
            }

            await logWarning(msg, "Message contained swearing.");
            await sendWarning(msg, "Swearing is not allowed in this server! >~<");

            return true;

        }

        return false;
    }

    return false;
}
const slurModerate = async function (interaction, msg) {
    let slurs = await queryModeration(interaction, "slurs")

    if (slurs) {
        const slurDetect = detectSlurs(msg.content);
        if (slurDetect) {

            if (!await deleteMessage(msg)) {
                return false;
            }

            await logWarning(msg, "Message contained slurs.");
            await sendWarning(msg, "Slurs are not allowed in this server. Hmph >~<");

            return true;

        }

        return false;
    }

    return false;
}

/**
 * Moderate Honeypot
 * @param {import("discord.js").Interaction} interaction 
 * @param {Message} msg 
 * @returns 
 */
const honeypotModerate = async function (interaction, msg) {
    const channelId = await queryModChannels(
        interaction,
        "honeypot"
    );

    if (!channelId || msg.channelId !== channelId) {
        return false;
    }

    const member = msg.member;
    const key = `${msg.guildId}:${msg.author.id}`;

    if (pendingHoneypotActions.has(key)) {
        return true;
    }

    pendingHoneypotActions.add(key);

    try {
        const reason = "Triggered the server honeypot. Hmph!";

        try {
            if (!member || !member.bannable) {
                throw new Error("Member is not bannable.");
            }

            await member.ban({
                reason,
                deleteMessageSeconds: 86400
            });

        } catch (error) {
            log.error("Honeypot ban failed:", error);

            await moderateContainer(
                msg.client,
                msg.guildId,
                "info",
                `I tried banning ${getUsername(msg.author)} for triggering the honeypot, but I could not ban them!`
            );

            return false;
        }

        let unbanned = false;

        try {
            await msg.guild.bans.remove(
                msg.author.id,
                "Honeypot automatic unban."
            );

            unbanned = true;

        } catch (error) {
            log.error("Honeypot automatic unban failed:", error);
        }

        const banReason = reason + (
            unbanned ? " (Softban)" : " (Automatic unban failed)"
        );

        const result = await createModerationCase(
            {
                guildId: msg.guildId,
                user: msg.client.user
            },
            "ban",
            msg.author.id,
            banReason
        );

        if (result.error) {
            log.error("Honeypot case creation failed:", result.desc);
        }

        await moderateContainer(
            msg.client,
            msg.guildId,
            "ban",
            banReason,
            msg,
            msg.client.user,
            msg.author,
            result.error ? null : result.case.caseId
        );

        if (!unbanned) {
            await moderateContainer(
                msg.client,
                msg.guildId,
                "info",
                `I banned ${getUsername(msg.author)} for triggering the honeypot, but I could not automatically unban them! Manual intervention is required.`
            );

            return true;
        }

        const unbanResult = await createModerationCase(
            {
                guildId: msg.guildId,
                user: msg.client.user
            },
            "unban",
            msg.author.id,
            "Honeypot automatic unban."
        );

        if (unbanResult.error) {
            log.error("Honeypot unban case creation failed:", unbanResult.desc);
        }

        await moderateContainer(
            msg.client,
            msg.guildId,
            "unban",
            "Honeypot automatic unban.",
            null,
            msg.client.user,
            msg.author,
            unbanResult.error ? null : unbanResult.case.caseId
        );

        return true;

    } finally {
        setTimeout(() => {
            pendingHoneypotActions.delete(key);
        }, 5000).unref();
    }
};

const spamModerate = async function (interaction, msg) {
    const config = await querySpam(interaction);

    if (!config) {
        return false;
    }

    if (
        ![config.log, config.delete, config.warn, config.window]
            .every(value =>
                Number.isSafeInteger(value) && value > 0
            ) ||
        config.log > config.delete ||
        config.delete > config.warn ||
        config.warn > 100 ||
        config.window > 60
    ) {
        return false;
    }

    const result = trackSpam(msg, config);

    let deleted = false;

    // Log potential spam independently of deletion.
    if (result.log) {
        try {
            await moderateContainer(
                msg.client,
                msg.guildId,
                "spam",
                `Potential spam detected: ${result.count} messages within ${config.window} seconds.`,
                msg
            );
        } catch (error) {
            log.error("Spam detection logging failed:", error);
        }
    }

    // Delete messages exceeding the deletion threshold.
    if (result.delete) {
        try {
            deleted = await deleteMessage(msg);
        } catch (error) {
            log.error("Spam deletion failed:", error);
        }
    }

    // Create a formal warning.
    if (result.warn && deleted) {
        const reason = "Spamming";

        const shim = {
            guildId: msg.guildId,
            guild: msg.guild,
            user: msg.client.user,
            client: msg.client
        };

        const warning = await createModerationCase(
            shim,
            "warn",
            msg.author.id,
            reason
        );

        if (warning.error) {
            log.error(
                "Spam warning case creation failed:",
                warning.desc
            );

            return deleted;
        }

        // DM the offending user.
        try {
            const container = await containerMaker(
                shim,
                reason,
                "warn"
            );

            await msg.author.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        } catch (error) {
            log.error("Spam warning DM failed:", error);

            try {
                await moderateContainer(
                    msg.client,
                    msg.guildId,
                    "info",
                    `I tried warning ${getUsername(msg.author)}, but I could not DM them!`
                );
            } catch (error) {
                log.error("DM failure logging failed:", error);
            }
        }

        // Log the formal warning.
        try {
            await moderateContainer(
                msg.client,
                msg.guildId,
                "warn",
                reason,
                msg,
                msg.client.user,
                msg.author,
                warning.case.caseId
            );
        } catch (error) {
            log.error("Spam warning logging failed:", error);
        }

        await sendWarning(
            msg,
            "Stop spamming! Hmph!"
        );
    }

    return deleted;
};

const wordFilterModerate = async function (
    interaction,
    msg
) {
    const rules = await queryWordFilter(interaction);

    if (rules.length === 0) {
        return false;
    }

    const matched = detectWordFilter(msg, rules);

    if (!matched) {
        return false;
    }

    if (!await deleteMessage(msg)) {
        return false;
    }

    await logWarning(
        msg,
        "Message matched a custom word filter."
    );

    await sendWarning(
        msg,
        "That word or phrase is not allowed here. Hmph!"
    );

    return true;
};

module.exports = {
    inviteModerate,
    linkModerate,
    swearModerate,
    slurModerate,
    moderateMessage,
    spamModerate
}