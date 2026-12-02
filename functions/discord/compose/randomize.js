const { genres } = require("#config/discord/compose/genres");

/**
 * Gets the beat of the song!
 * @param {Number} genre 
 * @returns 
 */
const getBeat = function(genre){
    let index = genres[0];
    if(genre === undefined || genre === null){
        index = genres[Math.floor(Math.random() * genres.length)];
    } else {
        index = genres[Number(genre)]
    }

    const bpmSize = index.maxBPM - index.minBPM
    const bpm = Math.floor(Math.random() * (bpmSize + 1)) + index.minBPM;
    const name = index.name;
    const timeSignature = index.timeSignatures[Math.floor(Math.random() * index.timeSignatures.length)]
    return {
        bpm,
        name,
        timeSignature
    }
}

const { keys, scales } = require("#config/discord/compose/keys");

const getKey = function(){
    const key = keys[Math.floor(Math.random() * keys.length)];
    const scale = scales[Math.floor(Math.random() * scales.length)];

    return {
        key,
        scale
    }
}

module.exports = {
    getBeat,
    getKey
}