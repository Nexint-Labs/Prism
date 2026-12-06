const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "poke",
    description: "Pokes someone!",
    helpMenu: ["- /poke: Pokes someone!"],

    targetDescription: "The person to poke.",
    query: "poke",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} pokes ${target}! ༼ つ ◕_◕ ༽つ`,

    counter: (actor, target, count) =>
        `${actor} has poked ${target} ${count} time${pluralValues(count)}! ༼ つ ◕_◕ ༽つ`,

    notification: (actor, url) =>
        `${actor} pokes you in the channel ${url}!`
});