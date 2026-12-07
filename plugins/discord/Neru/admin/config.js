
const { InteractionContextType, SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { createConfigEngine, getConfigDefinitions } = require("#functions/discord/moderation/helpers/configEngine");
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { log } = require('#functions/core/log.mjs');
const {
    checkConfig
} = require("#functions/discord/moderation/helpers/configDiagnostics");
const { loadAnim } = require('#functions/discord/helpers/load');

const data = new SlashCommandBuilder()
    .setName("config")
    .setDescription("Configure server settings.")
    .setDefaultMemberPermissions(
        PermissionFlagsBits.ManageGuild
    )
    .setContexts(InteractionContextType.Guild)
    .addSubcommand(subcommand =>
        subcommand
            .setName("check")
            .setDescription(
                "Check the health of the server configuration."
            )
    );


/**
 * Configures a slash subcommand from a configuration definition.
 *
 * All options are registered as optional to support status queries.
 * Required fields are validated separately during execution.
 *
 * @param {import("discord.js").SlashCommandSubcommandBuilder} subcommand
 * @param {import("#functions/discord/moderation/helpers/configEngine").ConfigItem} item
 * @returns {import("discord.js").SlashCommandSubcommandBuilder}
 */
function configureSubcommand(subcommand, item) {
    subcommand
        .setName(item.id.toLowerCase())
        .setDescription(item.desc.slice(0, 100));

    for (const field of item.value) {
        const name = field.id.toLowerCase();
        const description = field.desc.slice(0, 100);

        switch (field.type) {
            case "bool":
                subcommand.addBooleanOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            case "channel":
                subcommand.addChannelOption(option => {
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false);

                    if (field.channelTypes?.length) {
                        option.addChannelTypes(...field.channelTypes);
                    }

                    return option;
                });
                break;

            case "role":
                subcommand.addRoleOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            case "user":
                subcommand.addUserOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            case "int":
                subcommand.addIntegerOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            case "num":
                subcommand.addNumberOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            case "str":
                subcommand.addStringOption(option =>
                    option
                        .setName(name)
                        .setDescription(description)
                        .setRequired(false)
                );
                break;

            default:
                throw new Error(
                    `Unsupported configuration field type: ${field.type}`
                );
        }
    }

    return subcommand;
}

function registerConfig(builder, definitions) {
    for (const item of definitions) {
        builder.addSubcommand(subcommand =>
            configureSubcommand(subcommand, item)
        );
    }

    return builder;
}

let readyPromise = null;

const ready = function () {
    if (readyPromise) {
        return readyPromise;
    }

    readyPromise = (async () => {
        const definitions = await getConfigDefinitions();
        registerConfig(data, definitions);
    })();

    return readyPromise;
};

module.exports = {
    module: "mod",

    helpMenu: [
        `- /config <args>: Configure the server.`,
        `- /config check: Check the server configuration.`
    ],

    cooldown: 5,
    data,
    ready,
    async execute(interaction) {
        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        if (interaction.options.getSubcommand() === "check") {

            await loadAnim(interaction, [
                "Checking configuration settings...",
            ], true)

            try {
                const result = await checkConfig(interaction);

                let type = "info";

                if (result.warnings > 0) {
                    type = "warn";
                }

                return await replyContainer(
                    interaction,
                    "Configuration Health",
                    result.description,
                    type,
                    null,
                    {
                        advert: false,
                        checkNotif: false
                    }
                );
            } catch (error) {
                log.error("Configuration diagnostics failed.", error);

                return await replyContainer(
                    interaction,
                    "Configuration Health",
                    [
                        "Unable to check the server configuration.",
                        "NexAPI or Discord may be unavailable."
                    ],
                    "warn",
                    null,
                    {
                        advert: false,
                        checkNotif: false
                    }
                );
            }
        }

        const { onSubmit, updateValues } = createConfigEngine(interaction);

        const definitions = await updateValues();
        const subcommand = interaction.options.getSubcommand();

        const item = definitions.find(
            item => item.id.toLowerCase() === subcommand
        );

        if (!item) {
            return await replyContainer(interaction, "Configuration Error", ["Unknown configuration option."], "warn");
        }

        // Extract values in the same order as the field definitions.
        // Omitted options return null.
        // Discord entities are represented by their IDs.
        const values = item.value.map(field => {
            const name = field.id.toLowerCase();

            switch (field.type) {
                case "bool":
                    return interaction.options.getBoolean(name);

                case "channel":
                    return interaction.options.getChannel(name)?.id ?? null;

                case "role":
                    return interaction.options.getRole(name)?.id ?? null;

                case "user":
                    return interaction.options.getUser(name)?.id ?? null;

                case "int":
                    return interaction.options.getInteger(name);

                case "num":
                    return interaction.options.getNumber(name);

                case "str":
                    return interaction.options.getString(name);

                default:
                    throw new Error(
                        `Unsupported configuration field type: ${field.type}`
                    );
            }
        });

        // No options = show status.
        if (values.every(value => value === null)) {
            let status;

            if (typeof item.status === "object") {
                status = Object.values(item.status).join("\n");
            } else {
                status = item.status;
            }

            return await replyContainer(
                interaction,
                item.title,
                (status || "Not configured.")
                    .match(/[\s\S]{1,1000}/g),
                "info"
            );
        }

        // Generic validation.
        const disabling = item.value.some(
            (field, i) => field.id === "enable" && values[i] === false
        );

        for (let i = 0; i < item.value.length; i++) {
            const field = item.value[i];

            if (disabling && field.id !== "enable") {
                continue;
            }

            if (field.required && values[i] === null) {
                return await replyContainer(
                    interaction,
                    "Configuration Error",
                    [`You must specify \`${field.id.toLowerCase()}\`.`],
                    "warn"
                );
            }
        }

        try {
            const result = await onSubmit(item, values);

            let title;
            let type;

            if (result.error) {
                title = "Configuration Error";
                type = "warn";
            } else {
                title = "Configuration Updated";
                type = "info";
            }

            return await replyContainer(
                interaction,
                title,
                [result.desc],
                type
            );
        } catch (error) {
            log.error("A config error has occured.", error);

            return await replyContainer(
                interaction,
                "Configuration Error",
                ["An error occurred while updating the configuration."],
                "warn"
            );
        }
    }
};
