const { InteractionContextType } = require("discord.js");

const { searchActionGif } = require("#functions/discord/api/gifs");

const {
    replyGifContainer,
    replyContainer
} = require("#functions/discord/container/replyContainer");

const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { warning } = require("#config/discord/visual/botAssets");
const { klipyKey } = require("#config/discord/api/KlipyAPI");
const { loadAnim } = require("#functions/discord/helpers/load");
const { optOutChk } = require("#functions/discord/opt-out/optOut");
const { postAPI } = require("#functions/discord/api/fetch");
const { expGain } = require("#functions/discord/currency/xp");
const { dmGifNotify } = require("#functions/discord/notify/dmNotify");
const { log } = require("#functions/core/log.mjs");

/**
 * Reply with an action error.
 */
const actionError = async function (interaction, title, description) {
    await replyContainer(
        interaction,
        title,
        [description],
        "warn",
        warning,
        {
            advert: false
        }
    );
};

/**
 * Retrieve the selected action configuration.
 */
const getAction = function (interaction, actions) {
    const actionName = interaction.options.getSubcommand();
    const groupName = interaction.options.getSubcommandGroup(false);

    const action = groupName
        ? actions[groupName]?.actions?.[actionName]
        : actions[actionName];

    return {
        actionName,
        action
    };
};

/**
 * Retrieve the target of an action.
 */
const getTarget = function (interaction, action) {
    if (!action.targetMode || action.targetMode === "none") {
        return null;
    }

    return interaction.options.getUser(
        "user",
        action.targetMode === "required"
    );
};

/**
 * Update and format the action counter.
 */
const getActionDescription = async function (
    actor,
    target,
    actionName,
    action
) {
    if (!target) return null;

    const optedOut = await optOutChk(actor, target);

    if (optedOut) {
        return "One of you has opted out of data collection.";
    }

    let count = "(API Unavailable)";

    try {
        const result = await postAPI("/actions/updateAction", {
            userId: actor.id,
            actionId: target.id,
            type: actionName
        });

        if (
            result &&
            !result.error &&
            !result.content?.error &&
            result.content?.value != null
        ) {
            count = result.content.value;
        }
    } catch (error) {
        log.error("Action API Error has occurred.", error);
    }

    return action.counter(
        actor.displayName,
        target.displayName,
        count
    );
};

/**
 * Notify the recipient of an action.
 */
const notifyTarget = async function (
    interaction,
    response,
    actor,
    target,
    action,
    results
) {
    if (!target) return;

    const notify = interaction.options.getBoolean("notify") ?? false;

    if (
        !notify ||
        interaction.contextType === InteractionContextType.PrivateChannel
    ) {
        return;
    }

    const messageUrl = response?.resource?.message?.url;

    const notification = action.notification(
        actor.displayName,
        messageUrl ?? "an interaction"
    );

    await dmGifNotify(
        target,
        notification,
        results.url,
        results.shortURL,
        results.anime,
        results.provider
    );
};

/**
 * Execute a configured action.
 */
const executeAction = async function (interaction, actions) {
    const response = await interaction.deferReply({
        withResponse: true
    });

    if (await checkBlacklist(interaction)) return;

    const { actionName, action } = getAction(
        interaction,
        actions
    );

    if (!action) {
        await actionError(
            interaction,
            "Action",
            "Unknown action."
        );
        return;
    }

    if (action.provider === "klipy" && !klipyKey) {
        await actionError(
            interaction,
            "Gif Config Failure",
            "The bot owner didn't set up an API key for Klipy."
        );
        return;
    }

    const actor = interaction.user;
    const target = getTarget(interaction, action);

    await loadAnim(interaction, [
        "Finding Action Gif..."
    ], true);

    await expGain(actor);

    const results = await searchActionGif(action);

    if (results == null) {
        await actionError(
            interaction,
            "Gif Failure",
            "Something went wrong when trying to search for a gif!"
        );
        return;
    }

    const title = action.title(
        actor.displayName,
        target?.displayName
    );

    const description = await getActionDescription(
        actor,
        target,
        actionName,
        action
    );

    await replyGifContainer(
        interaction,
        title,
        description,
        results.url,
        results.shortURL,
        results.anime,
        results.provider
    );

    await notifyTarget(
        interaction,
        response,
        actor,
        target,
        action,
        results
    );
};

module.exports = {
    executeAction
};