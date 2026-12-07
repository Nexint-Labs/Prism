const {
    InteractionContextType,
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags,
    ChannelType
} = require("discord.js");

const {
    replyContainer
} = require("#functions/discord/container/replyContainer");

const {
    checkBlacklist
} = require("#functions/discord/auth/checkBlacklist");

const {
    queryLoggingBypass,
    enableLoggingBypass,
    disableLoggingBypass
} = require(
    "#functions/discord/moderation/databaseQueries/bypass"
);

const {
    log
} = require("#functions/core/log.mjs");

module.exports = {
    module: "mod",

    helpMenu: [
        "- /bypass logging: Manage message logging exclusions."
    ],

    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName("bypass")
        .setDescription("Manage moderation bypass settings.")
        .setDefaultMemberPermissions(
            PermissionFlagsBits.Administrator
        )
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(subcommand =>
            subcommand
                .setName("logging")
                .setDescription(
                    "Manage message logging exclusions."
                )
                .addStringOption(option =>
                    option
                        .setName("value")
                        .setDescription(
                            "What would you like to do?"
                        )
                        .setRequired(true)
                        .addChoices(
                            {
                                name: "Enable",
                                value: "enable"
                            },
                            {
                                name: "Disable",
                                value: "disable"
                            },
                            {
                                name: "List",
                                value: "list"
                            }
                        )
                )
                .addChannelOption(option =>
                    option
                        .setName("channel")
                        .setDescription(
                            "Defaults to the current channel."
                        )
                        .setRequired(false)
                        .addChannelTypes(
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement,
                            ChannelType.GuildForum,
                            ChannelType.GuildMedia,
                            ChannelType.PublicThread,
                            ChannelType.PrivateThread,
                            ChannelType.AnnouncementThread,
                            ChannelType.GuildVoice,
                            ChannelType.GuildStageVoice
                        )
                )
        ),

    async execute(interaction) {
        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const options = {
            advert: false,
            checkNotif: false
        };

        if (!interaction.memberPermissions.has(
            PermissionFlagsBits.Administrator
        )) {
            return await replyContainer(
                interaction,
                "Permission Error",
                ["You must be a server administrator."],
                "warn",
                null,
                options
            );
        }

        const value = interaction.options.getString("value");

        try {
            const bypassed = await queryLoggingBypass(
                interaction
            );

            if (value === "list") {
                const description = [];

                if (bypassed.length === 0) {
                    description.push(
                        "No channels are excluded from message logging."
                    );
                } else {
                    description.push(
                        `**${bypassed.length} excluded channels**`
                    );

                    let channels = "";

                    for (const channelId of bypassed) {
                        const line = `- <#${channelId}>\n`;

                        if (
                            channels.length + line.length > 1000
                        ) {
                            description.push(channels.trim());
                            channels = "";
                        }

                        channels += line;
                    }

                    if (channels.length > 0) {
                        description.push(channels.trim());
                    }
                }

                return await replyContainer(
                    interaction,
                    "Logging Bypass",
                    description,
                    "info",
                    null,
                    options
                );
            }

            let channelId = interaction.channelId;

            const selectedChannel =
                interaction.options.getChannel("channel");

            if (selectedChannel) {
                channelId = selectedChannel.id;
            }

            let result;
            let description;

            if (value === "enable") {
                if (bypassed.includes(channelId)) {
                    return await replyContainer(
                        interaction,
                        "Logging Bypass",
                        [
                            `<#${channelId}> is already excluded from message logging.`
                        ],
                        "info",
                        null,
                        options
                    );
                }

                result = await enableLoggingBypass(
                    interaction,
                    channelId
                );

                description = [
                    `Message logging is now bypassed in <#${channelId}>.`,
                    "-# Automod and moderation cases remain enabled."
                ];
            } else if (value === "disable") {
                result = await disableLoggingBypass(
                    interaction,
                    channelId
                );

                description = [
                    `The logging exclusion for <#${channelId}> has been removed.`
                ];
            } else {
                return await replyContainer(
                    interaction,
                    "Logging Bypass",
                    ["Unknown bypass operation."],
                    "warn",
                    null,
                    options
                );
            }

            if (result.error) {
                return await replyContainer(
                    interaction,
                    "Logging Bypass Error",
                    [result.desc],
                    "warn",
                    null,
                    options
                );
            }

            return await replyContainer(
                interaction,
                "Logging Bypass Updated",
                description,
                "info",
                null,
                options
            );

        } catch (error) {
            log.error(
                "Logging bypass configuration failed.",
                error
            );

            return await replyContainer(
                interaction,
                "Logging Bypass Error",
                [
                    "Unable to update or retrieve logging exclusions."
                ],
                "warn",
                null,
                options
            );
        }
    }
};