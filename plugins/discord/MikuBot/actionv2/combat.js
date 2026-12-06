const { createActionCommand } = require("#functions/discord/actions/createActionCommand");
const { actions } = require("#config/discord/act/combat");

module.exports = createActionCommand({
    name: "fight",
    description: "Commit social atrocities with anime-styled gifs!",
    helpMenu: [
        "- /fight <args>: Perform a combat action on Discord!"
    ],
    actions
});