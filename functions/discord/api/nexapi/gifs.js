const { queryAPI } = require('#functions/discord/api/fetch');

const searchNexGif = async function (category) {
    const results = await queryAPI('/gifs/search', {
        category
    });

    if (!results || results.error || !results.content) {
        return null;
    }

    return results.content;
};

module.exports = {
    searchNexGif
};