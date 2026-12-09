const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { pageMenu } = require("#functions/discord/container/menus/pagination");
const { pageMenu } = require("#functions/discord/container/menus/pagination");
const { replyContainer } = require("#functions/discord/container/replyContainer");

const {
    getSettingsDefinitions,
    getUserSettings,
    setUserSettings
} = require("#functions/discord/settings/userSettings");

module.exports = {
    module: "shared",
    cooldown: 5,

    helpMenu: [
        `- /settings <args>: Your settings!!`
    ],

    data: new SlashCommandBuilder()
        .setName("settings")
        .setDescription("Manage your personal settings.")
        .addSubcommand(subcommand =>
            subcommand
                .setName("gui")
                .setDescription("Inspect and edit your personal settings.")
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName("gui")
                .setDescription("View and edit your personal settings.")
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName("view")
                .setDescription("View your current settings.")
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName("set")
                .setDescription("Change a setting.")
                .addStringOption(option =>
                    option
                        .setName("setting")
                        .setDescription("Setting to change.")
                        .setAutocomplete(true)
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName("value")
                        .setDescription("New value.")
                        .setRequired(true)
                )
        )
		.setIntegrationTypes([0, 1])
		.setContexts([0, 1, 2]),

    async autocomplete(interaction) {
        const result = await getSettingsDefinitions();

        if (result.error) {
            return await interaction.respond([]);
        }

        const focused = interaction.options
            .getFocused()
            .toLowerCase();

        const choices = [];

        for (const key in result.content) {
            const setting = result.content[key];

            if (
                key.toLowerCase().includes(focused) ||
                setting.name.toLowerCase().includes(focused)
            ) {
                choices.push({
                    name: setting.name,
                    value: key
                });
            }
        }

        await interaction.respond(choices.slice(0, 25));
    },

    async execute(interaction) {
        const response = await interaction.deferReply({
            withResponse: true,
            flags: MessageFlags.Ephemeral
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const definitions = await getSettingsDefinitions();

        if (definitions.error) {
            return await replyContainer(
                interaction,
                "Settings Error",
                [definitions.desc],
                "warn"
            );
        }

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === "gui") {
            const updateValues = async function () {
                const result = await getUserSettings(interaction.user.id);
                if (result.error) {
                    throw new Error(result.desc);
                }

                const items = [];
                for (const key in definitions.content) {
                    const setting = definitions.content[key];
                    const value = result.content[key];
                    let type;

                    switch (setting.type) {
                        case "boolean":
                            type = "bool";
                            break;
                        case "number":
                            type = "num";
                            break;
                        case "string":
                            type = "str";
                            break;
                        default:
                            continue;
                    }

                    let displayValue = String(value ?? "Not configured");
                    if (displayValue.length > 150) {
                        displayValue = displayValue.slice(0, 150) + "...";
                    }

                    items.push({
                        id: key,
                        title: setting.name,
                        desc: setting.desc,
                        displayValue,
                        value: [{
                            type,
                            label: setting.name.slice(0, 45),
                            currentValue: value
                        }]
                    });
                }
                return items;
            };

            const onSubmit = async function (item, values) {
                const result = await setUserSettings(interaction.user.id, {
                    [item.id]: values[0]
                });

                if (result.error) {
                    return { error: true, desc: result.desc };
                }

                return { error: false, desc: "Setting updated." };
            };

            return await pageMenu(
                interaction,
                response,
                "Your Settings",
                await updateValues(),
                onSubmit,
                updateValues,
                false,
                3,
                { inspectConfig: true, advert: false }
            );
        }

        if (subcommand === "gui") {
            const updateValues = async function () {
                const result = await getUserSettings(interaction.user.id);
                if (result.error) {
                    throw new Error(result.desc);
                }

                const items = [];
                for (const [key, setting] of Object.entries(definitions.content)) {
                    let type;
                    switch (setting.type) {
                        case "boolean":
                            type = "bool";
                            break;
                        case "number":
                            type = "num";
                            break;
                        case "string":
                            type = "str";
                            break;
                        default:
                            continue;
                    }

                    const currentValue = result.content[key];
                    let displayValue = String(currentValue ?? "Not configured");
                    if (displayValue.length > 150) {
                        displayValue = displayValue.slice(0, 150) + "...";
                    }

                    items.push({
                        id: key,
                        title: setting.name,
                        desc: setting.desc,
                        displayValue,
                        value: [{
                            type,
                            label: setting.name.slice(0, 45),
                            currentValue
                        }]
                    });
                }

                return items;
            };

            const onSubmit = async function (item, values) {
                const result = await setUserSettings(interaction.user.id, {
                    [item.id]: values[0]
                });

                if (result.error) {
                    return { error: true, desc: result.desc };
                }

                return { error: false, desc: "Setting updated." };
            };

            let items;
            try {
                items = await updateValues();
            } catch (error) {
                return await replyContainer(interaction, "Settings Error", [error.message], "warn");
            }

            return await pageMenu(
                interaction,
                response,
                "Your Settings",
                items,
                onSubmit,
                updateValues,
                false,
                3,
                { inspectConfig: true, advert: false }
            );
        }

        if (subcommand === "view") {
            const result = await getUserSettings(
                interaction.user.id
            );

            if (result.error) {
                return await replyContainer(
                    interaction,
                    "Settings Error",
                    [result.desc],
                    "warn"
                );
            }

            const description = [];

            for (const key in definitions.content) {
                const setting = definitions.content[key];
                let value = result.content[key];

                if (setting.type === "boolean") {
                    if (value) {
                        value = "Enabled";
                    } else {
                        value = "Disabled";
                    }
                }

                description.push(
                    `**${setting.name}:** ${value}\n-# ${setting.desc}`
                );
            }

            return await replyContainer(
                interaction,
                "Your Settings",
                description,
                "default",
                null,
                {
                    advert: false
                }
            );
        }

        if (subcommand === "set") {
            const key = interaction.options.getString("setting");
            const setting = definitions.content[key];

            if (!setting || !setting.type) {
                return await replyContainer(
                    interaction,
                    "Settings Error",
                    ["Unknown setting."],
                    "warn"
                );
            }

            let value = interaction.options.getString("value");

            switch (setting.type) {
                case "boolean":
                    value = value.toLowerCase();

                    if (value !== "true" && value !== "false") {
                        return await replyContainer(
                            interaction,
                            "Settings Error",
                            ["Value must be true or false."],
                            "warn"
                        );
                    }

                    value = value === "true";
                    break;

                case "number":
                    value = Number(value);

                    if (!Number.isFinite(value)) {
                        return await replyContainer(
                            interaction,
                            "Settings Error",
                            ["Value must be a valid number."],
                            "warn"
                        );
                    }

                    break;

                case "string":
                    break;

                default:
                    return await replyContainer(
                        interaction,
                        "Settings Error",
                        ["Unsupported setting type."],
                        "warn"
                    );
            }

            const result = await setUserSettings(
                interaction.user.id,
                {
                    [key]: value
                }
            );

            if (result.error) {
                return await replyContainer(
                    interaction,
                    "Settings Error",
                    [result.desc],
                    "warn",
                    null,
                    {
                        advert: false
                    }
                );
            }

            return await replyContainer(
                interaction,
                "Settings Updated",
                [`**${setting.name}** has been set to **${value}**.`],
                "default",
                null,
                {
                    advert: false
                }
            );
        }
    }
};