const {
    InteractionContextType,
    PermissionFlagsBits,
    SlashCommandBuilder,
    MessageFlags
} = require("discord.js");

const { replyContainer } = require("#functions/discord/container/replyContainer");
const { createContainer } = require("#functions/discord/container/container");
const { confirm } = require("#functions/discord/container/menus/confirm");
const { moderateContainer } = require("#functions/discord/moderation/moderateContainer");
const { log } = require("#functions/core/log.mjs");

module.exports = {
    module: "mod",

    helpMenu: [
        "- /unban-all: Unbans all banned users in this server."
    ],

    cooldown: 60,

    data: new SlashCommandBuilder()
        .setName("unban-all")
        .setDescription("Unban all banned users in this server.")
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("The reason for unbanning everyone.")
                .setMaxLength(400))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setContexts(InteractionContextType.Guild),

    async execute(interaction) {

        // Only allow the server owner to execute this command.
        if (interaction.guild.ownerId !== interaction.user.id) {
            await replyContainer(
                interaction,
                "Unban All",
                ["Only the server owner can execute this command."],
                "warn"
            );
            return;
        }

        if (!interaction.appPermissions.has(PermissionFlagsBits.BanMembers)) {
            await replyContainer(
                interaction,
                "Unban All",
                ["I don't have permission to unban members!"],
                "warn"
            );
            return;
        }

        const response = await interaction.deferReply({
            flags: MessageFlags.Ephemeral,
            withResponse: true
        });

        let reason = interaction.options.getString("reason");

        if (reason === null) {
            reason = "Mass unban requested by the server owner.";
        }

        // Retrieve all banned users.
        const bannedUsers = [];
        let after;

        try {

            while (true) {

                const bans = await interaction.guild.bans.fetch({
                    limit: 1000,
                    after: after,
                    cache: false
                });

                if (bans.size === 0) {
                    break;
                }

                for (const ban of bans.values()) {
                    bannedUsers.push(ban.user.id);
                }

                if (bans.size < 1000) {
                    break;
                }

                after = bans.lastKey();
            }

        } catch (error) {
            log.error("Failed to retrieve server bans:", error);

            await replyContainer(
                interaction,
                "Unban All",
                ["Failed to retrieve the server's banned users."],
                "warn"
            );
            return;
        }

        if (bannedUsers.length === 0) {
            await replyContainer(
                interaction,
                "Unban All",
                ["There are no banned users in this server."],
                "info"
            );
            return;
        }

        // Confirm the mass unban.
        const container = await createContainer(
            "Unban All",
            [
                `Are you sure you want to unban **${bannedUsers.length}** users?`,
                "This action cannot be automatically reversed.",
                `Reason: ${reason}`
            ],
            "warn",
            null,
            {
                advert: false,
                copyright: true
            }
        );

        const confirmation = await confirm(
            interaction,
            response,
            container
        );

        if (confirmation.decision !== "confirm") {
            await replyContainer(
                interaction,
                "Unban All",
                ["The mass unban has been cancelled."],
                "info"
            );
            return;
        }

        await replyContainer(
            interaction,
            "Unban All",
            [
                `Unbanning ${bannedUsers.length} users...`,
                "This may take a while."
            ],
            "info",
            null,
            {
                advert: false,
                checkNotif: false
            }
        );

        let successful = 0;
        let failed = 0;

        // Unban each user individually.
        for (const userId of bannedUsers) {

            try {
                await interaction.guild.bans.remove(
                    userId,
                    reason
                );

                successful++;

            } catch (error) {
                failed++;

                log.error(
                    `Failed to unban user ${userId}:`,
                    error
                );
            }
        }

        // Display the results.
        const description = [
            `Total Users: ${bannedUsers.length}`,
            `Successfully Unbanned: ${successful}`,
            `Failed: ${failed}`,
            `Reason: ${reason}`
        ];

        await replyContainer(
            interaction,
            "Unban All",
            description,
            "info"
        );

        await moderateContainer(
            interaction.client,
            interaction.guildId,
            "info",
            `**Mass Unban**\n` +
            `Moderator: <@${interaction.user.id}>\n` +
            description.join("\n")
        );
    }
};