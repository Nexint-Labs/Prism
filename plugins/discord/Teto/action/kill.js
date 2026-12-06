const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "kill",
    description: "Death command - not serious",
    helpMenu: ["- /kill: Death command - not serious"],

    targetDescription: "The person to unalive.",
    query: "anime murder kill",
    provider: "klipy",

    title: (actor, target) =>
        `${actor} kills ${target}...`,

    counter: (actor, target, count) =>
        `${actor} has killed ${target} ${count} time${pluralValues(count)}...`,

    notification: (actor, url) =>
        `${actor} kills you in the channel ${url}!`
});