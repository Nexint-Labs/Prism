const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "boop",
    description: "Boop someone!",
    helpMenu: ["- /boop: Boops someone!"],

    targetDescription: "The person to boop.",
    query: "poke",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} boops ${target}! ༼ つ ◕_◕ ༽つ`,

    counter: (actor, target, count) =>
        `${actor} has booped ${target} ${count} time${pluralValues(count)}! ༼ つ ◕_◕ ༽つ`,

    notification: (actor, url) =>
        `${actor} booped you in the channel ${url}!`
});