const { getConfig } = require("@nexint/lumina/core/getConfig");
const { appName } = getConfig("cosmetic/config")

const searchNekoGif = async function (category) {
    try {
        const response = await fetch(
            `https://nekos.best/api/v2/${encodeURIComponent(category)}`,
            {
                headers: {
                    "User-Agent": `${appName} (https://nexint.ca)`
                },
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) {
            return null;
        }

        const results = await response.json();
        const gif = results.results?.[0];

        if (!gif) {
            return null;
        }

        return {
            url: gif.url,
            shortURL: gif.url,
            anime: gif.anime_name
        };
    } catch (error) {
        return null;
    }
};

module.exports = {
    searchNekoGif
};