// storing variables here idk why im doing this
// this is just more convenient?

const shutDownSet = new Set();
let shuttingDown = false;
let shutDownMsg = []
let shutDownTime = 0;

/**
 * get the shut down state (boolean)
 * @returns 
 */
const getShutDown = function(){
    return shuttingDown;
}

/**
 * get the shut down msg i guess (array)
 * @returns 
 */
const getShutDownMessage = function(){
    return shutDownMsg;
}

/**
 * get the shut down time in seconds
 * unix btw
 * screw you discord-
 * @returns 
 */
const getShutDownTime = function(){
    return Math.floor(shutDownTime / 1000);
}

/**
 * set the shut down
 * 
 * why does this exist bro what am i doing
 * @param {Boolean} state 
 * @returns 
 */
const setShutDown = function(state){
    shuttingDown = state;
    return shuttingDown;
}

/**
 * set the shut down
 * @param {Array<String>} array 
 * @returns 
 */
const setShutDownMessage = function(array){
    shutDownMsg = array;
    return shutDownMsg;
}

/**
 * Set the shut down time (in seconds)
 * Approx. time till bot goes offline.
 * @param {Number} time 
 */
const setShutDownTime = function(time){
    shutDownTime = Date.now() + (time * 1000);
}

module.exports = {
    shutDownSet,
    getShutDown,
    setShutDown,
    getShutDownMessage,
    setShutDownMessage,
    getShutDownTime,
    setShutDownTime
}