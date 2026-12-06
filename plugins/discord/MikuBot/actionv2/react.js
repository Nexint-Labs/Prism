const { createActionCommand } = require("#functions/discord/actions/createActionCommand");
const { actions } = require("#config/discord/act/react");

module.exports = createActionCommand({
    name: "react",
    description: "React to messages with anime-styled gifs!",
    helpMenu: [
        "- /react <args>: Perform a reaction on Discord!"
    ],
    actions
});