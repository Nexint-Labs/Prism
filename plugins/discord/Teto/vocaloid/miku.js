const { createCharacterGif } = require('#functions/discord/gifs/createCharacterGif');

module.exports = createCharacterGif({
    module: "teto",
    capsName: "Miku",
    query: "Hatsune Miku vocaloid",
    provider: "klipy"
});