const { getAPI } = require('#functions/discord/api/fetch');
const { delay, advertChance } = require('#config/discord/api/NexAPI');
const { log } = require('#functions/core/log.mjs');
const { profile } = require('#config/discord/profiles/index');

let adverts = null;
let date = Math.floor(Date.now() / 1000);

/**
 * Nabs an advertisement from my server!
 * @returns {Promise<string | null>}
 */
const getAdvert = async function () {
    let advertisement = "";

    if (profile.api === false) return "";

    // cached advertisement data
    // this limits the API requests to MAX once every 5 minutes
    // if not connected to the nexint API, it just doesnt show ads
    if ((adverts === null || Math.floor(Date.now() / 1000) > Number(date) + delay)) {

        // Connect to my advertisement API
        const connect = await getAPI("/advert");
        if (
            connect.error ||
            connect.content?.error ||
            !Array.isArray(connect.content?.content)
        ) {
            log.error("Could not load advertisements.", connect);
            return null;
        }

        adverts = [];

        for (const advert of connect.content.content) {
            if (typeof advert.name === "string" && advert.name.trim().length > 0) {
                adverts.push(advert.name);
            }
        }

        date = Math.floor(Date.now() / 1000);
    }

    // Chance of advertisement
    // Right now, there's a 10% chance of an advert popping up across MikuBot.
    // Appears on the OSS ver btw
    // This ONLY appears, if the chance is hit, the dev mode is disabled, AND the advertisements load.
    if (adverts !== null && Math.random() < advertChance) {
        advertisement = adverts[Math.floor(Math.random() * adverts.length)];
    }
    return advertisement
}

module.exports = {
    getAdvert
}