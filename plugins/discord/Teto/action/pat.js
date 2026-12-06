const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "pat",
    description: "Pat someone!",
    helpMenu: ["- /pat: Pats someone!"],

    targetDescription: "The person to pat.",
    query: "pat",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} pats ${target}! ⸜(｡˃ ᵕ ˂ )⸝♡`,

    counter: (actor, target, count) =>
        `${actor} has patted ${target} ${count} time${pluralValues(count)}! ⸜(｡˃ ᵕ ˂ )⸝♡`,

    notification: (actor, url) =>
        `${actor} patted you in the channel ${url}!`
});