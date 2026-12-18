/**
 * Calculate the chances of you dating in JavaScript!
 * @param {String} name1 
 * @param {String} name2 
 * @param {Number} odds 
 * @returns {Number}
 */
const calcDate = async function (name1, name2, odds) {
    let totalLetters = 0;
    let sameLetters = 0;

    totalLetters += name1.length
    totalLetters += name2.length

    for (let i = 0; i < name1.length; i++) {
        let same = false
        for (let j = 0; j < name2.length; j++) {
            if (name1.charAt(i) == name2.charAt(j) && same == false) {
                sameLetters += 1;
                same = true
            }
        }
    }

    for (let i = 0; i < name2.length; i++) {
        let same = false
        for (let j = 0; j < name1.length; j++) {
            if (name2.charAt(i) == name1.charAt(j) && same == false) {
                sameLetters += 1;
                same = true
            }
        }
    }

    let rand = Math.random()
    rand /= (totalLetters + 1)
    rand += (sameLetters / (totalLetters + 1))
    rand = Math.pow(rand, odds)
    rand *= 100
    return rand
}

module.exports = {
    calcDate
}