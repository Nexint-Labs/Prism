const {
    SlashCommandBuilder,
    AttachmentBuilder,
    MessageFlags
} = require("discord.js");

// Analytics
const {
    queryUsage,
    queryUsageHistory,
    queryModuleUsage
} = require("#functions/discord/analytics/usageData");

// Currency
const { getLeaderboard } = require("#functions/discord/currency/userInfo");

// Charts
const { activityChart } = require("#functions/discord/charts/activityChart");
const { moduleChart } = require("#functions/discord/charts/moduleChart");
const { economyChart } = require("#functions/discord/charts/economyChart");

// Container
const { replyAdvancedContainer } = require("#functions/discord/container/replyContainer");
const { createInfoFooter } = require("#functions/discord/info/footer");

// Helpers
const { abbrevBalance } = require("#functions/discord/helpers/abbrevValues");
const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { loadAnim } = require("#functions/discord/helpers/load");
const { log } = require("#functions/core/log.mjs");
const { getBotName } = require("#functions/discord/helpers/botNames");

// Config
const {
    frameName,
    frameVer,
    frameID
} = require("@nexint/lumina/framework");

const { modules } = require("#config/discord/modules");
const { getConfig } = require("#functions/core/getConfig");
const { getUpdateVersion } = require("#functions/core/update");

const { appName, appVer } = getConfig("cosmetic/config");

const hasCurrency = modules.includes("currency");

const pageNames = {
    overview: "Overview",
    activity: "Command Activity",
    modules: "Module Distribution",
    economy: "Economy",
    system: "System Information"
};

/**
 * Gets content from an API response.
 */
const getContent = function (result) {
    if (!result || result.error) {
        return null;
    }

    return result.content ?? null;
};

/**
 * Gets a value from a settled request.
 */
const getSettledValue = function (result) {
    if (result.status !== "fulfilled") {
        return null;
    }

    return result.value ?? null;
};

/**
 * Formats a statistic.
 */
const formatNumber = function (value) {
    if (value === null || value === undefined) {
        return "Unavailable";
    }

    return value.toLocaleString();
};

/**
 * Gets the bot ID for the current scope.
 */
const getBotId = function (interaction, state) {
    if (state.scope === "all") {
        return null;
    }

    return interaction.client.user.id;
};

/**
 * Adds text to a container.
 */
const addText = function (components, content) {
    components.push({
        type: "text",
        content
    });
};

/**
 * Adds a separator to a container.
 */
const addSeparator = function (components) {
    components.push({
        type: "separator",
        divider: true,
        spacing: 1
    });
};

/**
 * Adds a chart to a container.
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

        addText(
            components,
            "-# This graph is currently unavailable."
        );
    }
};

/**
 * Renders the overview page.
 */
const renderOverview = async function (
    interaction,
    state,
    components
) {
    const botId = getBotId(interaction, state);

    const requests = [
        queryUsage(botId)
    ];

    if (state.scope === "current") {
        requests.push(
            interaction.client.cluster.broadcastEval(
                client => client.guilds.cache.size
            ),

            interaction.client.cluster.broadcastEval(
                client => client.guilds.cache.reduce(
                    (total, guild) => total + guild.memberCount,
                    0
                )
            )
        );
    }

    const results = await Promise.allSettled(requests);

    const analytics = getContent(
        getSettledValue(results[0])
    );

    let stats = "### Bot Statistics\n";

    if (state.scope === "current") {
        const guildResults = getSettledValue(results[1]);
        const memberResults = getSettledValue(results[2]);

        let guilds = null;
        let members = null;

        if (Array.isArray(guildResults)) {
            guilds = guildResults.reduce(
                (total, value) => total + value,
                0
            );
        }

        if (Array.isArray(memberResults)) {
            members = memberResults.reduce(
                (total, value) => total + value,
                0
            );
        }

        const clusterGuilds =
            interaction.client.guilds.cache.size;

        stats += `**Servers:** ${formatNumber(guilds)}\n`;
        stats += `**Members:** ${formatNumber(members)}\n`;
        stats += `**Current Cluster Servers:** ${formatNumber(clusterGuilds)}\n`;
    } else {
        stats = "### Network Statistics\n";

        stats += "-# Combined analytics across Nexint bots.\n";
    }

    if (analytics) {
        stats += `**Tracked Users:** ${formatNumber(analytics.totalUsers)}\n`;
        stats += `**Active Users (14d):** ${formatNumber(analytics.activeUsers)}\n`;
        stats += `**Total Commands:** ${formatNumber(analytics.totalCommands)}\n`;
        stats += `**Tracked User Commands:** ${formatNumber(analytics.realCommands)}\n`;
        stats += `**Recent Commands:** ${formatNumber(analytics.commands24h)}\n`;
    } else {
        stats += "\n-# Analytics are currently unavailable.";
    }

    addText(components, stats);

    if (state.scope === "all") {
        addSeparator(components);

        addText(
            components,
            "-# Network-wide server and member counts are not currently available."
        );
    }
};

/**
 * Renders the command activity page.
 */
const renderActivity = async function (
    interaction,
    state,
    components,
    files
) {
    const botId = getBotId(interaction, state);

    const result = await queryUsageHistory(
        botId,
        null,
        state.period,
        state.view
    );

    const history = getContent(result);

    if (!history) {
        addText(
            components,
            "### Command Activity\n" +
            "Command activity is currently unavailable."
        );

        return;
    }

    let total = 0;
    let peak = 0;

    for (const entry of history.history) {
        const value = Number(entry.value);

        total += value;

        if (value > peak) {
            peak = value;
        }
    }

    // Resolve friendly bot names.
    if (
        history.groupBy === "bot" &&
        Array.isArray(history.series)
    ) {
        await Promise.all(
            history.series.map(async series => {
                series.label = await getBotName(
                    interaction.client,
                    series.key
                );
            })
        );
    }

    let activity = "### Command Activity\n";

    activity += `**Commands in displayed period:** ${formatNumber(total)}\n`;
    activity += `**Peak interval:** ${formatNumber(peak)} commands\n`;

    if (state.view === "module") {
        activity += "**Breakdown:** By module\n";
    } else if (state.view === "bot") {
        activity += "**Breakdown:** By bot\n";
    } else {
        activity += "**Breakdown:** Combined activity\n";
    }

    activity += "-# Times are displayed in UTC. The current interval is incomplete.";

    addText(components, activity);

    await addChart(
        components,
        files,
        () => activityChart(history),
        "activity.png"
    );

    // Individual series totals.
    if (
        Array.isArray(history.series) &&
        history.series.length > 0
    ) {
        addSeparator(components);

        let breakdown = "### Activity Breakdown\n";

        for (const series of history.series.slice(0, 15)) {
            const label = series.label ?? series.key;

            breakdown += `**${label}:** ${formatNumber(series.total)}\n`;
        }

        if (history.series.length > 15) {
            breakdown += `-# ${history.series.length - 15} additional series.`;
        }

        addText(components, breakdown);
    }

    addText(
        components,
        "-# Historical data before the analytics migration may be incomplete."
    );
};

/**
 * Renders the module distribution page.
 */
const renderModules = async function (
    interaction,
    state,
    components,
    files
) {
    const botId = getBotId(interaction, state);

    const result = await queryModuleUsage(botId);
    const moduleUsage = getContent(result);

    if (!moduleUsage) {
        addText(
            components,
            "### Module Distribution\n" +
            "Module statistics are currently unavailable."
        );

        return;
    }

    if (moduleUsage.total <= 0) {
        addText(
            components,
            "### Module Distribution\n" +
            "No module activity has been recorded yet."
        );

        return;
    }

    let stats = "### Module Distribution\n";

    stats += `**Total Commands:** ${formatNumber(moduleUsage.total)}\n`;
    stats += `**Tracked Modules:** ${formatNumber(moduleUsage.modules.length)}\n`;

    if (moduleUsage.modules.length > 0) {
        stats += `**Most Used Module:** ${moduleUsage.modules[0].module}\n`;
    }

    if (state.scope === "all") {
        stats += "-# Lifetime module activity across Nexint bots.";
    } else {
        stats += "-# Lifetime module activity across this bot.";
    }

    addText(components, stats);

    await addChart(
        components,
        files,
        () => moduleChart(moduleUsage),
        "modules.png"
    );

    addSeparator(components);

    let breakdown = "### Module Breakdown\n";

    for (const entry of moduleUsage.modules.slice(0, 15)) {
        const percentage = (
            (Number(entry.value) / moduleUsage.total) * 100
        ).toFixed(1);

        breakdown += `**${entry.module}:** `;
        breakdown += `${formatNumber(entry.value)} `;
        breakdown += `(${percentage}%)\n`;
    }

    if (moduleUsage.modules.length > 15) {
        breakdown += `-# ${moduleUsage.modules.length - 15} additional modules.`;
    }

    addText(components, breakdown);
};

/**
 * Renders the shared economy page.
 */
const renderEconomy = async function (
    components,
    files
) {
    if (!hasCurrency) {
        addText(
            components,
            "### Currency Statistics\n" +
            "The currency module is not enabled."
        );

        return;
    }

    const result = await getLeaderboard();
    const leaderboard = getContent(result);

    if (
        !leaderboard ||
        !Array.isArray(leaderboard.balance) ||
        !Array.isArray(leaderboard.bank)
    ) {
        addText(
            components,
            "### Currency Statistics\n" +
            "Currency statistics are currently unavailable."
        );

        return;
    }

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

    economy += `**Currency Members:** ${formatNumber(balances.length)}\n`;
    economy += `**Bank Accounts:** ${formatNumber(banks.length)}\n`;
    economy += `**Total Balance:** ${abbrevBalance(totalBalance).displayValue}\n`;
    economy += `**Total Banks:** ${abbrevBalance(totalBank).displayValue}\n`;
    economy += `**Total Net:** ${abbrevBalance(totalBalance + totalBank).displayValue}\n`;

    economy += "-# Shared economy across NexAPI.";

    addText(components, economy);

    await addChart(
        components,
        files,
        () => economyChart(totalBalance, totalBank),
        "economy.png"
    );
};

/**
 * Renders the system information page.
 */
const renderSystem = async function (
    interaction,
    components
) {
    let latestVersionName = "Unknown";
    let latestVersion = 0;

    try {
        const result = await getUpdateVersion();

        if (Array.isArray(result)) {
            [latestVersionName, latestVersion] = result;
        }
    } catch (error) {
        log.error("Failed to retrieve framework version.", error);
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

    let version = "### Version Information\n";

    version += `**${appName}:** ${appVer}\n`;
    version += `**${frameName}:** ${frameVer} (ID: ${frameID})\n`;
    version += `**Latest Framework:** ${latestVersionName} (ID: ${latestVersion})\n`;
    version += `-# ${outputMsg}`;

    addText(components, version);

    addSeparator(components);

    let system = "### Connection Information\n";

    system += `**Gateway Ping:** ${interaction.client.ws.ping} ms\n`;

    system += "-# Information for the current bot instance.";

    addText(components, system);
};

/**
 * Builds the selected dashboard page.
 */
const buildDashboard = async function (
    interaction,
    state
) {
    const components = [];
    const files = [];

    let title = appName;

    if (state.scope === "all") {
        title = "Nexint Network";
    }

    components.push({
        type: "section",
        title: `${title} - ${pageNames[state.page]}`,
        description:
            "Powered by Lumina and the centralized Nexint API.",
        thumbnail: {
            desc: `${appName} Avatar`,
            url: interaction.client.user.displayAvatarURL()
        }
    });

    addSeparator(components);

    try {
        switch (state.page) {
            case "overview":
                await renderOverview(
                    interaction,
                    state,
                    components
                );
                break;

            case "activity":
                await renderActivity(
                    interaction,
                    state,
                    components,
                    files
                );
                break;

            case "modules":
                await renderModules(
                    interaction,
                    state,
                    components,
                    files
                );
                break;

            case "economy":
                await renderEconomy(
                    components,
                    files
                );
                break;

            case "system":
                await renderSystem(
                    interaction,
                    components
                );
                break;
        }
    } catch (error) {
        log.error(
            `Failed to render info page: ${state.page}`,
            error
        );

        addText(
            components,
            "This dashboard page is currently unavailable."
        );
    }

    return {
        config: {
            color: "default",
            components,
            advert: false,
            copyright: true
        },
        files
    };
};

/**
 * Renders and sends the dashboard.
 */
const renderDashboard = async function (
    interaction,
    state,
    disabled = false
) {
    const dashboard = await buildDashboard(
        interaction,
        state
    );

    return await replyAdvancedContainer(
        interaction,
        dashboard.config,
        dashboard.files,
        {
            checkNotif: false,
            footerComponents: createInfoFooter(
                state,
                hasCurrency,
                disabled
            )
        }
    );
};

/**
 * Updates dashboard state from a component.
 */
const updateState = function (component, state) {
    if (component.isStringSelectMenu()) {
        if (component.customId !== "info:view") {
            return false;
        }

        const value = component.values[0];

        if (!["total", "module", "bot"].includes(value)) {
            return false;
        }

        state.view = value;

        // Bot comparisons require network-wide data.
        if (value === "bot") {
            state.scope = "all";
        }

        return true;
    }

    if (!component.isButton()) {
        return false;
    }

    const [, action, value] = component.customId.split(":");

    switch (action) {
        case "page":
            if (![
                "overview",
                "activity",
                "modules",
                "economy",
                "system"
            ].includes(value)) {
                return false;
            }

            if (value === "economy" && !hasCurrency) {
                return false;
            }

            state.page = value;
            return true;

        case "period":
            if (!["24h", "7d", "30d"].includes(value)) {
                return false;
            }

            state.period = value;
            return true;

        case "scope":
            if (!["current", "all"].includes(value)) {
                return false;
            }

            state.scope = value;

            if (
                value === "current" &&
                state.view === "bot"
            ) {
                state.view = "total";
            }

            return true;

        case "refresh":
            return true;

        default:
            return false;
    }
};

module.exports = {
    module: "shared",
    cooldown: 5,

    helpMenu: [
        `- /info: Information about this bot!`
    ],

    data: new SlashCommandBuilder()
        .setName("info")
        .setDescription(`Info about ${appName}bot!`)
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),

    async execute(interaction) {
        await loadAnim(interaction, [
            "Loading relevant info..."
        ], true);

        if (await checkBlacklist(interaction)) {
            return;
        }

        const state = {
            page: "overview",
            scope: "current",
            period: "24h",
            view: "total"
        };

        const message = await renderDashboard(
            interaction,
            state
        );

        let busy = false;
        let expired = false;

        // Tracks the active render so expiration cannot
        // overwrite a dashboard that is still updating.
        let pending = Promise.resolve();

        const collector =
            message.createMessageComponentCollector({
                filter: component => {
                    return component.user.id === interaction.user.id &&
                        component.customId.startsWith("info:");
                },

                idle: 300000,
                time: 600000
            });

        collector.on("collect", component => {
            if (busy || expired) {
                void component.reply({
                    content: "The dashboard is currently updating.",
                    flags: MessageFlags.Ephemeral
                }).catch(() => { });

                return;
            }

            busy = true;

            pending = (async function () {
                try {
                    // Acknowledge before performing API requests.
                    await component.deferUpdate();

                    if (!updateState(component, state)) {
                        return;
                    }

                    await renderDashboard(
                        interaction,
                        state
                    );
                } catch (error) {
                    log.error(
                        "Failed to update info dashboard.",
                        error
                    );

                    if (component.deferred || component.replied) {
                        await component.followUp({
                            content: "Failed to update the dashboard.",
                            flags: MessageFlags.Ephemeral
                        }).catch(() => { });
                    } else {
                        await component.reply({
                            content: "Failed to update the dashboard.",
                            flags: MessageFlags.Ephemeral
                        }).catch(() => { });
                    }
                } finally {
                    busy = false;
                }
            })();
        });

        collector.on("end", () => {
            expired = true;

            void (async function () {
                try {
                    await pending;

                    // Preserve the current container and attachments.
                    const currentMessage =
                        await interaction.fetchReply();

                    const container =
                        currentMessage.components[0];

                    await interaction.editReply({
                        components: [
                            container,
                            ...createInfoFooter(
                                state,
                                hasCurrency,
                                true
                            )
                        ]
                    });
                } catch (error) {
                    log.error(
                        "Failed to disable info dashboard.",
                        error
                    );
                }
            })();
        });
    }
};