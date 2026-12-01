const { searchGif } = require('#functions/discord/api/klipy/gifs');
const { searchNekoGif } = require('#functions/discord/api/nekos/gifs');
const { searchNexGif } = require('#functions/discord/api/nexapi/gifs');

const searchActionGif = async function (action) {
    const provider = action.provider ?? 'nexapi';

    let results;

    switch (provider) {
        case 'nexapi':
            results = await searchNexGif(action.query);
            break;

        case 'nekos':
            results = await searchNekoGif(action.query);
            break;

        case 'klipy':
            results = await searchGif(action.query);
            break;

        default:
            throw new Error(`Unknown GIF provider: ${provider}`);
    }

    if (!results) return null;

    return {
        ...results,
        provider
    };
};

module.exports = {
    searchActionGif
};