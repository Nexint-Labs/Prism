const { SlashCommandBuilder } = require("discord.js");
const { executeAction } = require("./executeAction");

/**
 * 
 * @param {*} subcommand 
 * @param {String} name 
 * @param {{description: String, targetMode: String}} action 
 * @returns 
 */
const configureSubcommand = function (subcommand, name, action) {
    subcommand
        .setName(name)
        .setDescription(action.description);

    if (action.targetMode && action.targetMode !== "none") {
        subcommand.addUserOption(option =>
            option
                .setName("user")
                .setDescription("The person to interact with.")
                .setRequired(action.targetMode === "required")
        );

        subcommand.addBooleanOption(option =>
            option
                .setName("notify")
                .setDescription("Notify the person? Defaults to false.")
        );
    }

    return subcommand;
};

const registerActions = function (builder, entries, depth = 0) {
    for (const [name, entry] of Object.entries(entries)) {
        if (entry.query) {
            if (depth > 1) {
                throw new Error(
                    `Discord does not support subcommands at depth ${depth + 1}: ${name}`
                );
            }

            builder.addSubcommand(subcommand =>
                configureSubcommand(subcommand, name, entry)
            );
        } else {
            if (depth !== 0) {
                throw new Error(
                    `Nested subcommand groups are unsupported: ${name}`
                );
            }

            builder.addSubcommandGroup(group => {
                group
                    .setName(name)
                    .setDescription(entry.description || `${name} actions`);

                registerActions(group, entry.actions, depth + 1);

                return group;
            });
        }
    }

    return builder;
};

const createActionCommand = function ({
    name,
    description,
    helpMenu,
    actions,
    cooldown = 5
}) {
    const data = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]);

    registerActions(data, actions);

    return {
        module: "actionv2",
        helpMenu,
        cooldown,
        data,

        async execute(interaction) {
            await executeAction(interaction, actions);
        }
    };
};

module.exports = {
    createActionCommand
};