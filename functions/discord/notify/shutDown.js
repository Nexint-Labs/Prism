const { shutDownSet, getShutDownMessage, getShutDown, getShutDownTime } = require("#functions/shutdown/store")
const { log } = require("@nexint/lumina/core/log.mjs")
const { followUpContainer } = require("../container/followUpContainer")

/**
 * Notify the user of a shutdown in progress.
 * Uses a set lol
 * ai uses so many sets help
 * @param {import("discord.js").Interaction} interaction 
 */
const notifShutDown = async function (interaction) {
    if (getShutDown() && !shutDownSet.has(interaction.user.id)) {
        let shutDownMsg = "Maintenance begins soon!"
        if(getShutDownTime() > Math.floor(Date.now() / 1000)){
            shutDownMsg = `Maintenance begins <t:${getShutDownTime()}:R>`
        }
        try {
            await followUpContainer(
                interaction,
                shutDownMsg,
                getShutDownMessage(),
                "warn",
                null,
                {
                    ephemeral: true,
                    checkNotif: false,
                    advert: false
                }
            )
            shutDownSet.add(interaction.user.id)
        } catch (error) {
            log.error("Failed to notify user.", error)
        }
        return true;
    }
    return false;
}

module.exports = {
    notifShutDown
}