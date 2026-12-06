const { createStandaloneAction } = require('#functions/discord/actions/createStandaloneAction');
const { pluralValues } = require('#functions/discord/core/pluralValues');

module.exports = createStandaloneAction({
    module: "teto",
    name: "wave",
    description: "Wave to someone!",
    helpMenu: ["- /wave: Wave to someone!"],

    targetDescription: "The person to wave to.",
    query: "wave",
    provider: "nexapi",

    title: (actor, target) =>
        `${actor} waves to ${target}! ○( ＾皿＾)っ`,

    counter: (actor, target, count) =>
        `${actor} has waved to ${target} ${count} time${pluralValues(count)}! ○( ＾皿＾)っ`,

    notification: (actor, url) =>
        `${actor} waved to you in the channel ${url}!`
});