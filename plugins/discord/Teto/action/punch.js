const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "punch",
    description: "Punches someone!",
    helpMenu: ["- /punch: Punches someone!"],

    targetDescription: "The person to punch.",
    query: "punch",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} punches ${target} D:`,

    counter: (actor, target, count) =>
        `${actor} has punched ${target} ${count} time${pluralValues(count)}...`,

    notification: (actor, url) =>
        `${actor} punched you in the channel ${url}!`
});