const {
    ChannelType,
    PermissionFlagsBits,
    GatewayIntentBits
} = require("discord.js");

const {
    createConfigEngine
} = require("#functions/discord/moderation/helpers/configEngine");

const {
    invalidateBulkConfig
} = require("#functions/discord/moderation/databaseQueries/queryBulkConfig");

const { queryWordFilter } = require(
    "#functions/discord/moderation/databaseQueries/wordFilter"
);
const { queryBypass } = require("../databaseQueries/bypass");
/**
 * Retrieve the current value of a configuration field.
 */
const getValue = function (item, id) {
    for (const field of item.value) {
        if (field.id === id) {
            return field.currentValue;
        }
    }

    return null;
};

/**
 * Check the health of the server configuration.
 */
const checkConfig = async function (interaction) {
    const guild = interaction.guild;
    const client = interaction.client;

    const description = [];

    let healthy = 0;
    let disabled = 0;
    let warnings = 0;

    // Retrieve fresh configuration instead of cached values.
    invalidateBulkConfig(guild.id);

    const { updateValues } = createConfigEngine(interaction);
    const definitions = await updateValues();

    const bot = await guild.members.fetchMe({
        force: true
    });

    for (const item of definitions) {
        const issues = [];

        // Moderation uses individual switches rather
        // than a single enable field.
        if (item.id === "moderation") {
            let enabled = false;

            for (const field of item.value) {
                if (field.currentValue === true) {
                    enabled = true;
                    break;
                }
            }

            if (!enabled) {
                description.push(
                    `⚪ **${item.title}** — Disabled`
                );

                disabled++;
                continue;
            }

            if (!client.options.intents.has(
                GatewayIntentBits.MessageContent
            )) {
                issues.push(
                    "Message Content intent is disabled."
                );
            }

            if (!bot.permissions.has(
                PermissionFlagsBits.ManageMessages
            )) {
                issues.push(
                    "Missing server-wide Manage Messages permission."
                );
            }
        } else if (item.id === "spam") {
            const enabled = getValue(item, "enable");

            if (!enabled) {
                description.push(
                    `⚪ **${item.title}** — Disabled`
                );

                disabled++;
                continue;
            }

            if (!client.options.intents.has(
                GatewayIntentBits.GuildMessages
            )) {
                issues.push(
                    "Guild Messages intent is disabled."
                );
            }

            if (!bot.permissions.has(
                PermissionFlagsBits.ManageMessages
            )) {
                issues.push(
                    "Missing server-wide Manage Messages permission."
                );
            }

            const log = getValue(item, "log");
            const del = getValue(item, "delete");
            const warn = getValue(item, "warn");
            const window = getValue(item, "window");

            if (
                ![log, del, warn, window].every(
                    value => Number.isSafeInteger(value) && value > 0
                ) ||
                log > del ||
                del > warn ||
                warn > 100 ||
                window > 60
            ) {
                issues.push(
                    "Invalid spam protection thresholds."
                );
            }

            const modlog = definitions.find(
                item => item.id === "modlog"
            );

            if (!modlog || !getValue(modlog, "enable")) {
                issues.push(
                    "No moderation log configured. Spam events may not be logged."
                );
            }
        } else if (item.id === "bypass") {
            const categories = ["logging", "links", "invite"];
            const checkedChannels = new Set();

            for (const category of categories) {
                const bypassed = await queryBypass(
                    interaction,
                    category
                );

                for (const channelId of bypassed) {
                    if (checkedChannels.has(channelId)) {
                        continue;
                    }

                    checkedChannels.add(channelId);

                    try {
                        const channel = await guild.channels.fetch(
                            channelId,
                            { force: true }
                        );

                        if (!channel) {
                            issues.push(
                                `Excluded channel ${channelId} no longer exists.`
                            );
                        }
                    } catch (error) {
                        if (error.code === 10003) {
                            issues.push(
                                `Excluded channel ${channelId} no longer exists.`
                            );
                        } else {
                            issues.push(
                                `Unable to verify excluded channel ${channelId}.`
                            );
                        }
                    }
                }
            }

            if (checkedChannels.size === 0) {
                description.push(
                    `⚪ **${item.title}** — No exclusions`
                );

                disabled++;
                continue;
            }

        } else if (item.id === "wordfilter") {
            const rules = await queryWordFilter(interaction);

            if (rules.length === 0) {
                description.push(
                    `⚪ **${item.title}** — No filters configured`
                );

                disabled++;
                continue;
            }

            if (!client.options.intents.has(
                GatewayIntentBits.MessageContent
            )) {
                issues.push(
                    "Message Content intent is disabled."
                );
            }

            if (!bot.permissions.has(
                PermissionFlagsBits.ManageMessages
            )) {
                issues.push(
                    "Missing server-wide Manage Messages permission."
                );
            }

            const checkedChannels = new Set();

            for (const rule of rules) {
                if (
                    !rule.channelId ||
                    checkedChannels.has(rule.channelId)
                ) {
                    continue;
                }

                checkedChannels.add(rule.channelId);

                try {
                    const channel = await guild.channels.fetch(
                        rule.channelId,
                        { force: true }
                    );

                    if (!channel) {
                        issues.push(
                            `Filtered channel ${rule.channelId} no longer exists.`
                        );
                    }
                } catch (error) {
                    issues.push(
                        `Unable to verify filtered channel ${rule.channelId}.`
                    );
                }
            }
        } else {
            const enabled = getValue(item, "enable");

            if (!enabled) {
                description.push(
                    `⚪ **${item.title}** — Disabled`
                );

                disabled++;
                continue;
            }

            const channelId = getValue(item, "channel");

            let channel = null;
            let permissions = null;

            if (!channelId) {
                issues.push("No channel configured.");
            } else {
                try {
                    channel = await guild.channels.fetch(
                        channelId,
                        { force: true }
                    );
                } catch (error) {
                    if (error.code === 10003) {
                        issues.push(
                            "Configured channel no longer exists."
                        );
                    } else {
                        issues.push(
                            "Unable to verify the configured channel."
                        );
                    }
                }

                if (channel) {
                    if (
                        channel.type !== ChannelType.GuildText &&
                        channel.type !== ChannelType.GuildAnnouncement
                    ) {
                        issues.push(
                            "Configured channel has an unsupported type."
                        );
                    }

                    permissions = channel.permissionsFor(bot);

                    if (!permissions) {
                        issues.push(
                            "Unable to resolve channel permissions."
                        );
                    } else {
                        if (!permissions.has(
                            PermissionFlagsBits.ViewChannel
                        )) {
                            issues.push(
                                "Missing View Channel permission."
                            );
                        }

                        if (!permissions.has(
                            PermissionFlagsBits.SendMessages
                        )) {
                            issues.push(
                                "Missing Send Messages permission."
                            );
                        }
                    }
                }
            }

            switch (item.id) {
                case "honeypot": {
                    if (!bot.permissions.has(
                        PermissionFlagsBits.BanMembers
                    )) {
                        issues.push(
                            "Missing Ban Members permission."
                        );
                    }

                    if (permissions) {
                        if (!permissions.has(
                            PermissionFlagsBits.ReadMessageHistory
                        )) {
                            issues.push(
                                "Cannot read the honeypot warning."
                            );
                        }
                    }

                    break;
                }

                case "msglog": {
                    if (!client.options.intents.has(
                        GatewayIntentBits.GuildMessages
                    )) {
                        issues.push(
                            "Guild Messages intent is disabled."
                        );
                    }

                    if (!client.options.intents.has(
                        GatewayIntentBits.MessageContent
                    )) {
                        issues.push(
                            "Message Content intent is disabled."
                        );
                    }

                    break;
                }

                case "modlog": {
                    if (!bot.permissions.has(
                        PermissionFlagsBits.ViewAuditLog
                    )) {
                        issues.push(
                            "External moderation events may not be logged."
                        );
                    }

                    break;
                }

                case "join":
                case "leave": {
                    if (!client.options.intents.has(
                        GatewayIntentBits.GuildMembers
                    )) {
                        issues.push(
                            "Guild Members intent is disabled."
                        );
                    }

                    const message = getValue(item, "message");

                    if (
                        typeof message !== "string" ||
                        message.trim().length === 0
                    ) {
                        issues.push(
                            "No valid message configured."
                        );
                    }

                    break;
                }

                case "revive": {
                    const roleId = getValue(item, "role");

                    let role = null;

                    if (!roleId) {
                        issues.push(
                            "No revive role configured."
                        );
                    } else {
                        try {
                            role = await guild.roles.fetch(
                                roleId,
                                { force: true }
                            );

                            if (!role) {
                                issues.push(
                                    "Configured role no longer exists."
                                );
                            }
                        } catch {
                            issues.push(
                                "Unable to verify the revive role."
                            );
                        }
                    }

                    if (role && permissions) {
                        if (
                            !role.mentionable &&
                            !permissions.has(
                                PermissionFlagsBits.MentionEveryone
                            )
                        ) {
                            issues.push(
                                "Neru cannot ping the configured role."
                            );
                        }
                    }

                    break;
                }
            }
        }

        if (issues.length === 0) {
            description.push(
                `🟢 **${item.title}** — No issues detected`
            );

            healthy++;
        } else {
            let message = `🟠 **${item.title}**`;

            for (const issue of issues) {
                message += `\n- ${issue}`;
            }

            description.push(message);
            warnings++;
        }
    }

    description.unshift(
        `**${healthy} healthy · ${warnings} warnings · ${disabled} disabled**`
    );

    return {
        healthy,
        warnings,
        disabled,
        description
    };
};

module.exports = {
    checkConfig
};