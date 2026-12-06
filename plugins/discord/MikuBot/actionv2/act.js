const { createActionCommand } = require("#functions/discord/actions/createActionCommand");
const { actions } = require("#config/discord/act/act");

module.exports = createActionCommand({
    name: "act",
    description: "Express yourself with anime reactions!",
    helpMenu: [
        "- /act <args>: Perform an action on Discord!"
    ],
    actions
});