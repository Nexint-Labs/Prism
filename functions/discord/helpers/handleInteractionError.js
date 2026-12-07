const { log } = require('#functions/core/log.mjs');
const { ComponentType } = require('discord.js');

/**
 * Disable interactive components while preserving
 * the original component structure.
 */
const disableComponents = function (component) {
    if (
        component.type === ComponentType.Button ||
        component.type === ComponentType.StringSelect ||
        component.type === ComponentType.UserSelect ||
        component.type === ComponentType.RoleSelect ||
        component.type === ComponentType.MentionableSelect ||
        component.type === ComponentType.ChannelSelect
    ) {
        // Link and premium buttons are not interaction controls.
        if (component.custom_id) {
            component.disabled = true;
        }
    }

    if (Array.isArray(component.components)) {
        for (const child of component.components) {
            disableComponents(child);
        }
    }

    if (component.accessory) {
        disableComponents(component.accessory);
    }

    return component;
};

/**
 * Handle component interaction errors and collector expiration.
 */
const handleInteractionError = async function (
    interaction,
    response,
    error
) {
    if (
        error.name !== "Error [InteractionCollectorError]" &&
        error.code !== "InteractionCollectorError"
    ) {
        log.error("Interaction error:", error);
        return;
    }

    try {
        const message = await interaction.fetchReply();
        const components = [];

        for (const component of message.components) {
            components.push(
                disableComponents(component.toJSON())
            );
        }

        await interaction.editReply({
            components
        });
    } catch (cleanupError) {
        // Message deleted or interaction token expired.
        if (
            cleanupError.code === 10008 ||
            cleanupError.code === 10015 ||
            cleanupError.code === 10062 ||
            cleanupError.code === 50027
        ) {
            return;
        }

        log.error(
            "Failed to clean up interaction components:",
            cleanupError
        );
    }
};

module.exports = {
    handleInteractionError
};