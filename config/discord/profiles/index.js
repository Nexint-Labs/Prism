const profile = process.env.PROFILE.toLowerCase()

const fs = require("node:fs");
const path = require('path');

let exportProfile = null;

if (!profile) {
    throw new Error("No PROFILE environment variable specified.");
}

/**
 * Load profile
 * @param {String} dir 
 */
const loadProfile = function (dir) {

    let loadedProfile = null;

    const files = fs.readdirSync(path.join(process.cwd(), dir), { recursive: true });
    for (const file of files) {

        // Only load JS files (trust)
        if ([".js", ".cjs", ".mjs"].includes(path.extname(file).toLowerCase())) {

            // Execute the plugin?
            const plugin = require(path.join(process.cwd(), dir, file));

            if (plugin?.moduleName?.toLowerCase() !== profile) {
                continue;
            }

            loadedProfile = plugin
            return loadedProfile;
        }
    }
    return loadedProfile
}

exportProfile = loadProfile(path.join("config", "discord", "profiles", "profile"))

if (exportProfile === null) {
    throw new Error(`No profile matching "${profile}" has been found.`);
}

module.exports = {
    profile: exportProfile
}