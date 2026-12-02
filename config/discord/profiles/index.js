const profile = process.env.PROFILE.toLowerCase()

const fs = require("node:fs");
const path = require('path');
const { log } = require("#functions/core/log.mjs");
const { getConfig } = require("#functions/core/getConfig");
const { verbose, errorPolicy } = getConfig("core/core");
const { forceShutdown } = require("#functions/core/fatalShutdown.mjs");

let exportProfile = null;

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
            try {
                const plugin = require(path.join(process.cwd(), dir, file));

                if (plugin?.moduleName?.toLowerCase() !== profile) {
                    continue;
                }

                loadedProfile = plugin
                return loadedProfile;
            } catch (error) {
                if (errorPolicy.uncaughtException === "continue") {
                    continue;
                } else if (errorPolicy.uncaughtException === "warn") {
                    log.error("Failed to load profile.");
                    log.error(`Problematic file: ${path.join(dir, file)}`, error);
                    continue;
                } else {
                    log.error("Failed to load profile.");
                    log.error(`Problematic file: ${path.join(dir, file)}`, error);
                    forceShutdown("Failed to load command.");
                }
            }
        }
    }
    return loadedProfile
}

exportProfile = loadProfile(path.join("config", "discord", "profiles", "profile"))

if (exportProfile === null) {
    log.fatal("No profile has been loaded", null, 0x0000, true)
}

module.exports = {
    profile: exportProfile
}