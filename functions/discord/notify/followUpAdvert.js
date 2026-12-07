const { followUpContainer } = require("#functions/discord/container/followUpContainer");
const { getAdvert } = require("#functions/discord/api/advert");
const { pfp } = require("#config/discord/visual/botAssets");
const { log } = require("#functions/core/log.mjs");

const followUpAdvert = async function (interaction) {
    try {
        const advert = await getAdvert();

        if (!advert) return;

        await followUpContainer(
            interaction,
            "Message from bot dev:",
            [advert],
            "default",
            pfp,
            {
                ephemeral: true,
                checkNotif: false,
                copyright: false,
                advert: false
            }
        );
    } catch (error) {
        log.error("Failed to send advertisement.", error);
    }
};

module.exports = {
    followUpAdvert
};