const { queryChatRevive, deleteChatRevive, createChatRevive } = require("#functions/discord/moderation/databaseQueries/addChatRevive");
const { queryJoinMessage, deleteJoinMessage, createJoinMessage } = require("#functions/discord/moderation/databaseQueries/addJoinMessages");
const { queryLeaveMessage, deleteLeaveMessage, createLeaveMessage } = require("#functions/discord/moderation/databaseQueries/addLeaveMessages");
const { queryModChannels, deleteModChannels, createModChannels } = require("#functions/discord/moderation/databaseQueries/addModChannels");
const { queryModeration, allowModeration, denyModeration } = require("#functions/discord/moderation/databaseQueries/addModerate");
const {
    querySpam,
    createSpam,
    deleteSpam
} = require(
    "#functions/discord/moderation/databaseQueries/addSpam"
);
const {
    queryBypass,
    enableBypass,
    disableBypass
} = require(
    "#functions/discord/moderation/databaseQueries/bypass"
);
const {
    queryWordFilter,
    enableWordFilter,
    disableWordFilter
} = require(
    "#functions/discord/moderation/databaseQueries/wordFilter"
);
const { ChannelType, MessageFlags, PermissionFlagsBits } = require("discord.js");
const { createContainer } = require("#functions/discord/container/container");
const { pfp } = require("#config/discord/visual/botAssets");
const sendHoneypotWarning = async function (interaction, channelId) {
    const channel = await interaction.guild.channels.fetch(channelId);

    const container = await createContainer(
        "Honeypot Channel",
        [
            "This channel is used to detect spam bots and compromised accounts.",
            "**DO NOT SEND MESSAGES IN THIS CHANNEL.**",
            "Sending a message here will result in an automatic softban."
        ],
        "warn",
        pfp,
        {
            advert: false,
            copyright: false,
            separate: true
        }
    );

    const message = await channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] }
    });

    await message.pin().catch(() => { });

    return message;
};

/**
 * A configuration field shared by slash commands and GUI modals.
 *
 * The type determines the input component.
 * The ID identifies the configuration property.
 *
 * @typedef {Object} ConfigField
 * @property {"bool"|"str"|"int"|"num"|"channel"|"role"|"user"} type
 * @property {string} label
 * @property {string} desc
 * @property {string} id
 * @property {boolean} required
 * @property {string|boolean|number|null} [currentValue]
 * @property {import("discord.js").ChannelType[]} [channelTypes]
 */

/**
 * @typedef {Object} ConfigItem
 * @property {string} title
 * @property {string} desc
 * @property {string} id
 * @property {ConfigField[]} value
 * @property {string} displayValue
 * @property {string|Object<string, string>} status
 */

/**
 * @typedef {Object} ConfigResult
 * @property {boolean} error
 * @property {string} desc
 * @property {Error} [reason]
 */

/**
 * Creates a server configuration engine.
 * @param {import("discord.js").ChatInputCommandInteraction|null} interaction
 */
const createConfigEngine = (interaction) => {

    /**
     * Applies submitted configuration values.
     * Null values represent omitted inputs.
     * Optional fields preserve existing settings before using defaults.
     * Enable must remain required: false disables and deletes the configuration.
     * TODO: Support partial updates without enable and conditional revive validation.
     * TODO: Protect against concurrent edits from separate configuration sessions.
     * @param {ConfigItem} item
     * @param {(string|boolean|null)[]} values
     * @returns {Promise<ConfigResult>}
     */
    const onSubmit = async (item, values) => {

        switch (item.id) {
            case "moderation": {
                let listValues = "";
                let error = false;
                for (let i = 0; i < values.length; i++) {

                    // Null check
                    if (values[i] === null) {
                        let existingValue;
                        if (await queryModeration(interaction, item.value[i].id)) {
                            existingValue = "Blocked";
                        } else {
                            existingValue = "Allowed";
                        }
                        listValues += `Hmph. ${item.value[i].id} has been left unchanged. Existing value: ${existingValue}\n`;
                        continue;
                    }

                    // do the actual DB query lol
                    let changedValue;
                    if (values[i]) {
                        changedValue = await denyModeration(interaction, item.value[i].id);
                    } else {
                        changedValue = await allowModeration(interaction, item.value[i].id);
                    }

                    listValues += changedValue.desc + "\n";

                    if (changedValue.error) {
                        error = true;
                    }
                }
                return {
                    error: error,
                    desc: listValues
                }
            }
            case "honeypot":
            case "msglog":
            case "modlog": {

                if (
                    item.id === "honeypot" &&
                    !interaction.memberPermissions.has(PermissionFlagsBits.BanMembers)
                ) {
                    return {
                        error: true,
                        desc: "You must have the Ban Members permission to configure a honeypot."
                    };
                }

                if (values[0] === false) {
                    return await deleteModChannels(interaction, item.id);
                }

                const existing = await queryModChannels(interaction, item.id);
                let channelId = values[1] ?? existing;

                if (channelId === null) {
                    if (item.id === "honeypot") {
                        return {
                            error: true,
                            desc: "You must explicitly select a honeypot channel."
                        };
                    }

                    channelId = interaction.channelId;
                }

                let warning = null;

                if (item.id === "honeypot" && existing !== channelId) {
                    warning = await sendHoneypotWarning(interaction, channelId);
                }

                try {
                    const result = await createModChannels(
                        interaction,
                        channelId,
                        item.id
                    );

                    if (result.error && warning) {
                        await warning.delete().catch(() => { });
                    }

                    return result;
                } catch (error) {
                    if (warning) {
                        await warning.delete().catch(() => { });
                    }

                    throw error;
                }
            }
            case "join": {
                const enabled = values[0];
                const existing = await queryJoinMessage(interaction);

                let message = values[1];
                let channelId = values[2];

                if (message === null) {
                    if (existing !== null) {
                        message = existing.message;
                    } else {
                        message = "Welcome ${user}!";
                    }
                }

                if (channelId === null) {
                    if (existing !== null) {
                        channelId = existing.channelId;
                    } else {
                        channelId = interaction.channelId;
                    }
                }
                if (enabled) {
                    return await createJoinMessage(interaction, channelId, message);
                } else {
                    return await deleteJoinMessage(interaction);
                }
            }
            case "revive": {
                const enabled = values[0];
                const reviveRole = values[1];
                let channelId = values[2];

                if (channelId === null) {
                    const existing = await queryChatRevive(interaction);

                    if (existing !== null) {
                        channelId = existing.channelId;
                    } else {
                        channelId = interaction.channelId;
                    }
                }
                const reviveTime = values[3];
                if (enabled) {
                    return await createChatRevive(interaction, channelId, reviveRole, reviveTime);
                } else {
                    return await deleteChatRevive(interaction);
                }
            }
            case "leave": {
                const enabled = values[0];
                const existing = await queryLeaveMessage(interaction);
                let message = values[1];
                let channelId = values[2];


                if (message === null) {
                    if (existing !== null) {
                        message = existing.message;
                    } else {
                        message = "Goodbye ${user}. (${username})"
                    }
                }

                if (channelId === null) {
                    if (existing !== null) {
                        channelId = existing.channelId;
                    } else {
                        channelId = interaction.channelId;
                    }
                }
                if (enabled) {
                    return await createLeaveMessage(interaction, channelId, message);
                } else {
                    return await deleteLeaveMessage(interaction);
                }
            }
            case "spam": {
                if (values[0] === false) {
                    return await deleteSpam(interaction);
                }

                const existing = await querySpam(interaction);

                const settings = {
                    log: values[1] ?? existing?.log ?? 4,
                    delete: values[2] ?? existing?.delete ?? 6,
                    warn: values[3] ?? existing?.warn ?? 7,
                    window: values[4] ?? existing?.window ?? 2
                };

                if (
                    !Object.values(settings).every(
                        value => Number.isSafeInteger(value) && value > 0
                    )
                ) {
                    return {
                        error: true,
                        desc: "All spam settings must be positive integers."
                    };
                }

                if (
                    settings.log > settings.delete ||
                    settings.delete > settings.warn
                ) {
                    return {
                        error: true,
                        desc: "Thresholds must be in ascending order."
                    };
                }

                if (settings.warn > 100 || settings.window > 60) {
                    return {
                        error: true,
                        desc: "Maximum threshold: 100. Maximum window: 60s."
                    };
                }

                return await createSpam(interaction, settings);
            }
            case "bypass": {
                if (!interaction.memberPermissions.has(
                    PermissionFlagsBits.ManageGuild
                )) {
                    return {
                        error: true,
                        desc: "You must have Manage Server permissions."
                    };
                }

                const enabled = values[0];
                const category =
                    values[1]?.trim().toLowerCase() || "logging";

                const channelId = values[2] ?? interaction.channelId;

                if (typeof enabled !== "boolean") {
                    return {
                        error: true,
                        desc: "You must specify whether to enable bypass."
                    };
                }

                if (!["logging", "links", "invite"].includes(category)) {
                    return {
                        error: true,
                        desc: "Valid categories: logging, links, invite."
                    };
                }

                let result;
                if (enabled) {
                    result = await enableBypass(interaction, channelId, category);
                } else {
                    result = await disableBypass(interaction, channelId, category);
                }

                if (result.error) {
                    return result;
                }

                let desc = `${category} bypass removed from <#${channelId}>.`;
                if (enabled) {
                    desc = `${category} bypass enabled in <#${channelId}>.`;
                }
                return { error: false, desc };
            }
            case "wordfilter": {
                const enabled = values[0];
                const word = values[1]?.trim().toLowerCase();
                const strict = values[2] ?? true;
                const channelId = values[3] ?? null;

                if (!interaction.memberPermissions.has(
                    PermissionFlagsBits.ManageGuild
                )) {
                    return {
                        error: true,
                        desc: "You must have Manage Server permissions."
                    };
                }

                if (typeof enabled !== "boolean") {
                    return {
                        error: true,
                        desc: "Specify whether to add or remove a filter."
                    };
                }

                if (!word || word.length > 100) {
                    return {
                        error: true,
                        desc: "Specify a word or phrase of 1–100 characters."
                    };
                }

                if (enabled) {
                    return await enableWordFilter(
                        interaction,
                        word,
                        strict,
                        channelId
                    );
                }

                return await disableWordFilter(
                    interaction,
                    word,
                    channelId
                );
            }
            default:
                return {
                    error: true,
                    desc: "No changes have been made."
                }
        }
    }

    /**
     * Retrieves configuration definitions and current values.
     * @param {boolean} [definitionsOnly=false]
     * @returns {Promise<ConfigItem[]>}
     */
    const updateValues = async (definitionsOnly = false) => {

        // Statuses (placeholders for new users)

        // modStatus and modValues are for the moderation, special implementation
        // Others follow the schema: value: blank, status: blank
        const modStatus = {
            invites: "Invites: Unknown",
            links: "Links: Unknown",
            swears: "Swearing: Unknown",
            slurs: "Slurs: Unknown",
        }

        const modValues = {
            invites: "Do we block invites?",
            links: "Do we block links?",
            swears: "Do we block swearing?",
            slurs: "Do we block slurs?"
        }

        /** @type {Object<string, boolean|null>} */
        const modCurrent = {
            invites: null,
            links: null,
            swears: null,
            slurs: null
        };

        /** @type {{value: string, status: string, enabled: boolean, channelId: string|null}} */
        const modLog = {
            value: "No Moderation Log configured",
            status: "No Moderation Log configured",
            enabled: false,
            channelId: null
        };

        /** @type {{value: string, status: string, enabled: boolean, channelId: string|null}} */
        const msgLog = {
            value: "No Message Log configured",
            status: "No Message Log configured",
            enabled: false,
            channelId: null
        };

        /** @type {{value: string, status: string, enabled: boolean, message: string|null, channelId: string|null}} */
        const joinMessage = {
            value: "No Join Message configured",
            status: "No Join Message configured",
            enabled: false,
            message: null,
            channelId: null
        };

        /** @type {{value: string, status: string, enabled: boolean, message: string|null, channelId: string|null}} */
        const leaveMessage = {
            value: "No Leave Message configured",
            status: "No Leave Message configured",
            enabled: false,
            message: null,
            channelId: null
        };

        /** @type {{value: string, status: string, enabled: boolean, roleId: string|null, channelId: string|null, duration: string|null}} */
        const chatRevive = {
            value: "No Chat Revive Message configured",
            status: "No Chat Revive Message configured",
            enabled: false,
            roleId: null,
            channelId: null,
            duration: null
        };


        /** @type {{value: string, status: string, enabled: boolean, channelId: string|null}} */
        const honeypot = {
            value: "No honeypot configured",
            status: "No honeypot configured",
            enabled: false,
            channelId: null
        }

        const spam = {
            enabled: false,
            log: 4,
            delete: 6,
            warn: 7,
            window: 2,
            value: "Spam protection disabled.",
            status: "Spam protection disabled."
        };

        const bypass = {
            value: "No channels excluded.",
            status: "No channels excluded."
        };

        const wordFilter = {
            rules: [],
            value: "No custom word filters configured.",
            status: "No custom word filters configured."
        };

        // Definitions only?
        if (!definitionsOnly) {

            modCurrent.invites = await queryModeration(interaction, "invite");
            if (modCurrent.invites) {
                modValues.invites += ` Invites are currently blocked.`
                modStatus.invites = "Invites: Blocked"
            } else {
                modValues.invites += ` Invites are currently allowed.`
                modStatus.invites = "Invites: Allowed"
            }

            modCurrent.links = await queryModeration(interaction, "links");
            if (modCurrent.links) {
                modValues.links += " Links are currently blocked."
                modStatus.links = "Links: Blocked"
            } else {
                modValues.links += " Links are currently allowed."
                modStatus.links = "Links: Allowed"
            }

            modCurrent.swears = await queryModeration(interaction, "swears");
            if (modCurrent.swears) {
                modValues.swears += " Swearing is currently blocked."
                modStatus.swears = "Swearing: Blocked"
            } else {
                modValues.swears += " Swearing is currently allowed."
                modStatus.swears = "Swearing: Allowed"
            }

            modCurrent.slurs = await queryModeration(interaction, "slurs");
            if (modCurrent.slurs) {
                modValues.slurs += " Slurs are currently blocked."
                modStatus.slurs = "Slurs: Blocked"
            } else {
                modValues.slurs += " Slurs are currently allowed."
                modStatus.slurs = "Slurs: Allowed"
            }

            let modLogChannel = await queryModChannels(interaction, "modlog")
            if (modLogChannel !== null) {
                modLog.enabled = true;
                modLog.channelId = modLogChannel;
                modLog.value = `<#${modLogChannel}>`;
                modLog.status = "Current Modlog Channel: " + modLog.value
            }

            let msgLogChannel = await queryModChannels(interaction, "msglog")
            if (msgLogChannel !== null) {
                msgLog.enabled = true;
                msgLog.channelId = msgLogChannel;
                msgLog.value = `<#${msgLogChannel}>`;
                msgLog.status = "Current Message Logging Channel: " + msgLog.value
            }

            let honeypotChannel = await queryModChannels(interaction, "honeypot")
            if (honeypotChannel !== null) {
                honeypot.enabled = true;
                honeypot.channelId = honeypotChannel;
                honeypot.value = `<#${honeypotChannel}>`;
                honeypot.status = "Current honeypot channel: " + honeypot.value
            }

            let queryJoinMessages = await queryJoinMessage(interaction);

            if (queryJoinMessages !== null) {
                joinMessage.value = `\`${queryJoinMessages.message}\` in <#${queryJoinMessages.channelId}>`;
                joinMessage.status = "Current Join Message:\n" + joinMessage.value;

                joinMessage.enabled = true;
                joinMessage.message = queryJoinMessages.message;
                joinMessage.channelId = queryJoinMessages.channelId;
            }

            let queryLeaveMessages = await queryLeaveMessage(interaction);
            if (queryLeaveMessages !== null) {
                leaveMessage.enabled = true;
                leaveMessage.message = queryLeaveMessages.message;
                leaveMessage.channelId = queryLeaveMessages.channelId;
                leaveMessage.value = `\`${queryLeaveMessages.message}\` in <#${queryLeaveMessages.channelId}>`;
                leaveMessage.status = "Current Leave Message:\n" + leaveMessage.value;
            }

            let queryChatRevives = await queryChatRevive(interaction);
            if (queryChatRevives !== null) {
                chatRevive.enabled = true;
                chatRevive.roleId = queryChatRevives.roleId;
                chatRevive.channelId = queryChatRevives.channelId;
                chatRevive.duration = `${queryChatRevives.cooldownSeconds}s`;
                chatRevive.value = `<@&${queryChatRevives.roleId}> in <#${queryChatRevives.channelId}>`;
                chatRevive.status = "Current Revive Ping:\n" + chatRevive.value
            }

            const spamConfig = await querySpam(interaction);

            if (spamConfig !== null) {
                spam.enabled = true;
                spam.log = spamConfig.log;
                spam.delete = spamConfig.delete;
                spam.warn = spamConfig.warn;
                spam.window = spamConfig.window;

                spam.value = [
                    `Logging: ${spam.log} messages`,
                    `Deletion: ${spam.delete} messages`,
                    `Warning: ${spam.warn} messages`,
                    `Window: ${spam.window}s`
                ].join("\n");

                spam.status = spam.value;
            }

            const categories = ["logging", "links", "invite"];

            const sections = [];
            let total = 0;

            for (const category of categories) {
                const channels = await queryBypass(
                    interaction,
                    category
                );

                total += channels.length;

                sections.push(
                    `**${category.toUpperCase()} (${channels.length})**`
                );

                if (channels.length > 0) {
                    for (const channelId of channels) {
                        sections.push(`- <#${channelId}>`);
                    }
                } else {
                    sections.push("- No exclusions.");
                }
            }

            bypass.value = `${total} channel exclusions.`;
            bypass.status = sections.join("\n");

            wordFilter.rules = await queryWordFilter(interaction);

            if (wordFilter.rules.length > 0) {
                wordFilter.value =
                    `${wordFilter.rules.length}/100 custom word filters.`;

                const lines = wordFilter.rules.map(rule => {
                    let scope = "Server-wide";
                    if (rule.channelId) {
                        scope = `<#${rule.channelId}>`;
                    }

                    let mode = "Substring";
                    if (rule.strict) {
                        mode = "Strict";
                    }

                    return `- ${rule.word} — ${mode} — ${scope}`;
                });

                wordFilter.status = [
                    `**${wordFilter.rules.length} custom word filters**`,
                    ...lines.slice(0, 20)
                ].join("\n");
                wordFilter.details = lines;
                if (lines.length > 20) {
                    wordFilter.status += "\nAdditional rules omitted.";
                }
            }
        }

        /** @type {ConfigItem[]} */
        let itemArray = [
            {
                title: "Moderation",
                desc: "Configure moderation specific stuff.",
                id: "moderation",
                value: [
                    {
                        type: "bool",
                        label: "Block Invites?",
                        desc: modValues.invites,
                        id: "invite",
                        required: false,
                        currentValue: modCurrent.invites,
                    },
                    {
                        type: "bool",
                        label: "Block Links?",
                        desc: modValues.links,
                        id: "links",
                        required: false,
                        currentValue: modCurrent.links,
                    },
                    {
                        type: "bool",
                        label: "Block Swearing?",
                        desc: modValues.swears,
                        id: "swears",
                        required: false,
                        currentValue: modCurrent.swears,
                    },
                    {
                        type: "bool",
                        label: "Block Slurs?",
                        desc: modValues.slurs,
                        id: "slurs",
                        required: false,
                        currentValue: modCurrent.slurs,
                    },
                ],
                displayValue: Object.values(modStatus).join("\n"),
                status: modStatus
            },
            {
                title: "Mod Logs",
                desc: "Configure moderation log.",
                id: "modlog",
                value: [
                    {
                        type: "bool",
                        label: "Enable modlog?",
                        desc: "Do we enable the moderation log?",
                        id: "enable",
                        required: true,
                        currentValue: modLog.enabled,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Keep existing channel, or use current if unset.",
                        id: "channel",
                        required: false,
                        currentValue: modLog.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                ],
                displayValue: modLog.value,
                status: modLog.status,
            },
            {
                title: "Message Logs",
                desc: "Configure the server wide message log.",
                id: "msglog",
                value: [
                    {
                        type: "bool",
                        label: "Enable message logs?",
                        desc: "Do we enable message logs?",
                        id: "enable",
                        required: true,
                        currentValue: msgLog.enabled,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Keep existing channel, or use current if unset.",
                        id: "channel",
                        required: false,
                        currentValue: msgLog.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                ],
                displayValue: msgLog.value,
                status: msgLog.status,
            },
            {
                title: "Join Messages",
                desc: "Configure join messages.\n\`${user}\` for user, \`${memberCount}\` for members, \`${server}\` for server name, \`${username}\` for the username of the user!",
                id: "join",
                value: [
                    {
                        type: "bool",
                        label: "Enable join messages?",
                        desc: "Do we enable the join messages?",
                        id: "enable",
                        required: true,
                        currentValue: joinMessage.enabled,
                    },
                    {
                        type: "str",
                        label: "Join Message",
                        desc: "The message sent when someone joins. Blank to keep existing message, or use default if unset.",
                        id: "message",
                        required: false,
                        currentValue: joinMessage.message,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Keep existing channel, or use current if unset.",
                        id: "channel",
                        required: false,
                        currentValue: joinMessage.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                ],
                displayValue: joinMessage.value,
                status: joinMessage.status,
            },
            {
                title: "Leave Messages",
                desc: "Configure leave messages.\n\`${user}\` for user, \`${memberCount}\` for members, \`${server}\` for server name, \`${username}\` for the username of the user!",
                id: "leave",
                value: [
                    {
                        type: "bool",
                        label: "Enable leave messages?",
                        desc: "Do we enable the leave messages?",
                        id: "enable",
                        required: true,
                        currentValue: leaveMessage.enabled,
                    },
                    {
                        type: "str",
                        label: "Leave Message",
                        desc: "The message sent when someone leaves. Blank to keep existing message, or use default if unset.",
                        id: "message",
                        required: false,
                        currentValue: leaveMessage.message,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Keep existing channel, or use current if unset.",
                        id: "channel",
                        required: false,
                        currentValue: leaveMessage.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                ],
                displayValue: leaveMessage.value,
                status: leaveMessage.status,
            },
            {
                title: "Chat Revive",
                desc: "Configure chat revive messages.",
                id: "revive",
                value: [
                    {
                        type: "bool",
                        label: "Enable revive messages?",
                        desc: "Do we enable revive messages?",
                        id: "enable",
                        required: true,
                        currentValue: chatRevive.enabled,
                    },
                    {
                        type: "role",
                        label: "Revive Role",
                        desc: "Select the role to ping.",
                        id: "role",
                        required: true,
                        currentValue: chatRevive.roleId,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Keep existing channel, or use current if unset.",
                        id: "channel",
                        required: false,
                        currentValue: chatRevive.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                    {
                        type: "str",
                        label: "Time?",
                        desc: "How long before the next revive is allowed?",
                        id: "duration",
                        required: true,
                        currentValue: chatRevive.duration,
                    },
                ],
                displayValue: chatRevive.value,
                status: chatRevive.status,
            },
            {
                title: "Honeypot",
                desc: "Configure honeypot.",
                id: "honeypot",
                value: [
                    {
                        type: "bool",
                        label: "Enable honeypot?",
                        desc: "Do we enable the server wide honeypot?",
                        id: "enable",
                        required: true,
                        currentValue: honeypot.enabled,
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "What channel? Unset = Keep existing channel.",
                        id: "channel",
                        required: false,
                        currentValue: honeypot.channelId,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ],
                    },
                ],
                displayValue: honeypot.value,
                status: honeypot.status,
            },
            {
                title: "Spam Protection",
                desc: "Configure automatic spam escalation.",
                id: "spam",
                value: [
                    {
                        type: "bool",
                        label: "Enable spam protection?",
                        desc: "Automatically moderate spam.",
                        id: "enable",
                        required: true,
                        currentValue: spam.enabled
                    },
                    {
                        type: "int",
                        label: "Logging Threshold",
                        desc: "Messages before flagging spam.",
                        id: "log",
                        required: false,
                        currentValue: spam.log
                    },
                    {
                        type: "int",
                        label: "Deletion Threshold",
                        desc: "Messages before deleting spam.",
                        id: "delete",
                        required: false,
                        currentValue: spam.delete
                    },
                    {
                        type: "int",
                        label: "Warning Threshold",
                        desc: "Messages before issuing a warning.",
                        id: "warn",
                        required: false,
                        currentValue: spam.warn
                    },
                    {
                        type: "int",
                        label: "Detection Window",
                        desc: "Detection window in seconds.",
                        id: "window",
                        required: false,
                        currentValue: spam.window
                    }
                ],
                displayValue: spam.value,
                status: spam.status
            },
            {
                title: "Channel Bypass",
                desc: "Exclude channels from specific moderation features.",
                id: "bypass",
                value: [
                    {
                        type: "bool",
                        label: "Enable bypass?",
                        desc: "True to exclude a channel, false to remove its exclusion.",
                        id: "enable",
                        required: true,
                        currentValue: null
                    },
                    {
                        type: "str",
                        label: "Bypass Category",
                        desc: "logging, links or invite. Defaults to logging.",
                        id: "category",
                        required: false,
                        currentValue: null
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Defaults to the current channel.",
                        id: "channel",
                        required: false,
                        currentValue: null,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement,
                            ChannelType.GuildForum,
                            ChannelType.GuildMedia,
                            ChannelType.PublicThread,
                            ChannelType.PrivateThread,
                            ChannelType.AnnouncementThread,
                            ChannelType.GuildVoice,
                            ChannelType.GuildStageVoice
                        ]
                    }
                ],
                displayValue: bypass.value,
                status: bypass.status
            },
            {
                title: "Word Filtering",
                desc: "Manage custom blacklisted words and phrases.",
                id: "wordfilter",
                value: [
                    {
                        type: "bool",
                        label: "Block word?",
                        desc: "True to add, false to remove.",
                        id: "enable",
                        required: true,
                        currentValue: null
                    },
                    {
                        type: "str",
                        label: "Word or Phrase",
                        desc: "The word or phrase to filter.",
                        id: "word",
                        required: true,
                        currentValue: null
                    },
                    {
                        type: "bool",
                        label: "Strict Matching?",
                        desc: "Match whole words instead of substrings.",
                        id: "strict",
                        required: false,
                        currentValue: null
                    },
                    {
                        type: "channel",
                        label: "Channel",
                        desc: "Leave blank for server-wide filtering.",
                        id: "channel",
                        required: false,
                        currentValue: null,
                        channelTypes: [
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        ]
                    }
                ],
                displayValue: wordFilter.value,
                status: wordFilter.status
            },
        ]
        for (const item of itemArray) {
            if (item.id === "bypass") {
                item.details = [item.status];
            }
            if (item.id === "wordfilter") {
                item.details = wordFilter.details ?? [item.status];
            }
        }
        return itemArray
    }

    return { onSubmit, updateValues };
};

/**
 * Retrieves configuration definitions without querying NexAPI.
 * @returns {Promise<ConfigItem[]>}
 */
const getConfigDefinitions = async function () {
    const { updateValues } = createConfigEngine(null);
    return await updateValues(true);
}

module.exports = { createConfigEngine, getConfigDefinitions };