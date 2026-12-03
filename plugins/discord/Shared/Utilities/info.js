
const {
    SlashCommandBuilder,
    AttachmentBuilder
} = require('discord.js');

// Query
const {
    queryUsage,
    queryUsageHistory,
    queryModuleUsage
} = require('#functions/discord/analytics/usageData');

const { getLeaderboard } = require('#functions/discord/currency/userInfo');

// Charts
const { activityChart } = require('#functions/discord/charts/activityChart');
const { moduleChart } = require('#functions/discord/charts/moduleChart');
const { economyChart } = require('#functions/discord/charts/economyChart');

// Helpers
const { replyAdvancedContainer } = require('#functions/discord/container/replyContainer');
const { abbrevBalance } = require('#functions/discord/helpers/abbrevValues');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');
const { loadAnim } = require('#functions/discord/helpers/load');
const { log } = require('#functions/core/log.mjs');

// Config
const {
    frameName,
    frameVer,
    frameID
} = require("@nexint/lumina/framework");

const { modules } = require("#config/discord/modules");
const { getConfig } = require("#functions/core/getConfig");
const { appName, appVer } = getConfig("cosmetic/config");
const { getUpdateVersion } = require('#functions/core/update');

/**
 * Gets the content of a settled API request.
 * @param {Object} result
 * @returns
 */
const getContent = function (result) {
    if (result.status !== "fulfilled") {
        return null;
    }

    if (!result.value || result.value.error) {
        return null;
    }

    return result.value.content ?? null;
};

/**
 * Adds a chart to a container.
 * @param {Array} components
 * @param {Array} files
 * @param {Function} render
 * @param {String} name
 */
const addChart = async function (
    components,
    files,
    render,
    name
) {
    try {
        const buffer = await render();

        if (!buffer) {
            return;
        }

        files.push(
            new AttachmentBuilder(buffer, {
                name
            })
        );

        components.push({
            type: "image",
            url: `attachment://${name}`
        });
    } catch (error) {
        log.error(`Failed to render ${name}.`, error);

        components.push({
            type: "text",
            content: "-# This graph is currently unavailable."
        });
    }
};

module.exports = {
    module: "shared",
    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName('info')
        .setDescription(`Info about ${appName}bot!`)
        .addStringOption(option =>
            option
                .setName("period")
                .setDescription("Command activity period.")
                .addChoices(
                    { name: "24 Hours", value: "24h" },
                    { name: "7 Days", value: "7d" },
                    { name: "30 Days", value: "30d" }
                )
        )
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),

    async execute(interaction) {
        await loadAnim(interaction, [
            "Loading relevant info and generating graphs..."
        ], true);

        if (await checkBlacklist(interaction)) {
            return;
        }

        const botId = interaction.client.user.id;
        const period = interaction.options.getString("period") ?? "24h";

        const components = [];
        const files = [];

        // Requests
        const requests = [
            getUpdateVersion(),

            interaction.client.cluster.broadcastEval(
                client => client.guilds.cache.size
            ),

            interaction.client.cluster.broadcastEval(
                client => client.guilds.cache.reduce(
                    (total, guild) => total + guild.memberCount,
                    0
                )
            ),

            queryUsage(botId),
            queryUsageHistory(botId, null, period),
            queryModuleUsage(botId)
        ];

        const hasCurrency = modules.includes("currency");

        if (hasCurrency) {
            requests.push(getLeaderboard());
        }

        const results = await Promise.allSettled(requests);

        // Version
        let latestVersionName = "Unknown";
        let latestVersion = 0;

        if (
            results[0].status === "fulfilled" &&
            Array.isArray(results[0].value)
        ) {
            [latestVersionName, latestVersion] = results[0].value;
        }

        let outputMsg;

        if (latestVersion === 0) {
            outputMsg = "The bot can't check for updates!";
        } else if (latestVersion > frameID) {
            outputMsg = `${latestVersion - frameID} commits behind.`;
        } else if (latestVersion < frameID) {
            outputMsg = `${frameID - latestVersion} commits ahead.`;
        } else {
            outputMsg = "Running the latest version.";
        }

        // Discord statistics
        let guilds = "Unavailable";
        let members = "Unavailable";

        if (results[1].status === "fulfilled") {
            guilds = results[1].value.reduce(
                (total, value) => total + value,
                0
            );
        }

        if (results[2].status === "fulfilled") {
            members = results[2].value.reduce(
                (total, value) => total + value,
                0
            );
        }

        const shardGuilds = interaction.client.guilds.cache.size;

        // Analytics
        const analytics = getContent(results[3]);
        const history = getContent(results[4]);
        const moduleUsage = getContent(results[5]);

        // Header
        components.push({
            type: "section",
            title: `${appName} - Overview`,
            description:
                "Powered by Lumina and the centralized Nexint API.",
            thumbnail: {
                desc: `${appName} Avatar`,
                url: interaction.client.user.displayAvatarURL()
            }
        });

        components.push({
            type: "separator",
            divider: true,
            spacing: 1
        });

        // Bot statistics
        let stats = "### Bot Statistics\n";

        stats += `**Servers:** ${guilds.toLocaleString()}\n`;
        stats += `**Members:** ${members.toLocaleString()}\n`;
        stats += `**Current Cluster Servers:** ${shardGuilds.toLocaleString()}\n`;

        if (analytics) {
            stats += `**Tracked Users:** ${analytics.totalUsers.toLocaleString()}\n`;
            stats += `**Active Users (14d):** ${analytics.activeUsers.toLocaleString()}\n`;
            stats += `**Total Commands:** ${analytics.totalCommands.toLocaleString()}\n`;
            stats += `**Tracked User Commands:** ${analytics.realCommands.toLocaleString()}\n`;
            stats += `**Recent Commands:** ${analytics.commands24h.toLocaleString()}\n`;
        } else {
            stats += "\n-# Analytics are currently unavailable.";
        }

        components.push({
            type: "text",
            content: stats
        });

        // Command activity
        if (history) {
            components.push({
                type: "separator",
                divider: true,
                spacing: 1
            });

            let total = 0;

            for (const entry of history.history) {
                total += Number(entry.value);
            }

            components.push({
                type: "text",
                content:
                    `### Command Activity\n` +
                    `**Commands in displayed period:** ${total.toLocaleString()}\n` +
                    "-# Times are displayed in UTC. The current interval is incomplete."
            });

            await addChart(
                components,
                files,
                () => activityChart(history),
                "activity.png"
            );
        }

        // Module distribution
        if (moduleUsage && moduleUsage.total > 0) {
            components.push({
                type: "separator",
                divider: true,
                spacing: 1
            });

            components.push({
                type: "text",
                content:
                    "### Module Distribution\n" +
                    "-# Lifetime command usage across this bot's modules."
            });

            await addChart(
                components,
                files,
                () => moduleChart(moduleUsage),
                "modules.png"
            );
        }

        // Economy
        if (hasCurrency) {
            components.push({
                type: "separator",
                divider: true,
                spacing: 1
            });

            const leaderboard = getContent(results[6]);

            if (
                leaderboard &&
                Array.isArray(leaderboard.balance) &&
                Array.isArray(leaderboard.bank)
            ) {
                const balances = leaderboard.balance;
                const banks = leaderboard.bank;

                let totalBalance = 0;
                let totalBank = 0;

                for (const balance of balances) {
                    const value = Number(balance.value);

                    if (Number.isFinite(value) && value >= 0) {
                        totalBalance += value;
                    }
                }

                for (const bank of banks) {
                    const value = Number(bank.value);

                    if (Number.isFinite(value) && value >= 0) {
                        totalBank += value;
                    }
                }

                let economy = "### Currency Statistics\n";

                economy += `**Currency Members:** ${balances.length.toLocaleString()}\n`;
                economy += `**Bank Accounts:** ${banks.length.toLocaleString()}\n`;
                economy += `**Total Balance:** ${abbrevBalance(totalBalance).displayValue}\n`;
                economy += `**Total Banks:** ${abbrevBalance(totalBank).displayValue}\n`;
                economy += `**Total Net:** ${abbrevBalance(totalBalance + totalBank).displayValue}\n`;
                economy += "-# Shared economy across NexAPI.";

                components.push({
                    type: "text",
                    content: economy
                });

                await addChart(
                    components,
                    files,
                    () => economyChart(totalBalance, totalBank),
                    "economy.png"
                );
            } else {
                components.push({
                    type: "text",
                    content:
                        "### Currency Statistics\n" +
                        "Currency statistics are currently unavailable."
                });
            }
        }

        // Version
        components.push({
            type: "separator",
            divider: true,
            spacing: 1
        });

        let version = "### Version Information\n";

        version += `**${appName}:** ${appVer}\n`;
        version += `**${frameName}:** ${frameVer} (ID: ${frameID})\n`;
        version += `**Latest Framework:** ${latestVersionName} (ID: ${latestVersion})\n`;
        version += `-# ${outputMsg}`;

        components.push({
            type: "text",
            content: version
        });

        // Reply
        await replyAdvancedContainer(
            interaction,
            {
                color: "default",
                components,
                advert: false,
                copyright: true
            },
            files,
            {
                checkNotif: false
            }
        );
    }
};
