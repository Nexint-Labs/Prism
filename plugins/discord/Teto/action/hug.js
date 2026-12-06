const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "hug",
    description: "Hugs someone!",
    helpMenu: ["- /hug: Hugs someone!"],

    targetDescription: "The person to hug.",
    query: "hug",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} hugs ${target} platonically! \`(*>﹏<*)′`,

    counter: (actor, target, count) =>
        `${actor} has hugged ${target} ${count} time${pluralValues(count)}! \`(*>﹏<*)′`,

    notification: (actor, url) =>
        `${actor} hugged you platonically in the channel ${url}!`
});