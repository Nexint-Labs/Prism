const { genres } = require("#config/discord/compose/genres");
const progressions = require("#config/discord/compose/progressions");
const scalePatterns = require("#config/discord/compose/scales");
const { keys, scales } = require("#config/discord/compose/keys");

/**
 * Gets the beat of the song!
 * @param {Number} genre 
 * @returns 
 */
const getBeat = function (genre) {
    let index = genres[0];
    if (genre === undefined || genre === null) {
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

/**
 * Get keys lol
 * @returns 
 */
const getKey = function () {
    const key = keys[Math.floor(Math.random() * keys.length)];
    const scale = scales[Math.floor(Math.random() * scales.length)];

    return {
        key,
        scale
    }
}

/**
 * progressions
 * @param {String} key 
 * @param {String} scale 
 * @returns 
 */
const getProgression = function (key, scale) {
    const mode = scale.toLowerCase();
    const pattern = scalePatterns[mode];
    const root = keys.indexOf(key);

    const available = progressions[mode];
    const progression = available[Math.floor(Math.random() * available.length)];

    const chords = [];

    for (const degree of progression) {
        const interval = pattern.intervals[degree - 1];
        const quality = pattern.qualities[degree - 1];

        const note = keys[(root + interval) % 12];

        chords.push(note + quality);
    }

    return chords;
}

module.exports = {
    getBeat,
    getKey,
    getProgression
}