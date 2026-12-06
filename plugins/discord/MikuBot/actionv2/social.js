const { createActionCommand } = require("#functions/discord/actions/createActionCommand");
const { actions } = require("#config/discord/act/social");

module.exports = createActionCommand({
    name: "social",
    description: "Have fun with your friends! :P",
    helpMenu: [
        "- /social <args>: Express yourself on Discord!"
    ],
    actions
});