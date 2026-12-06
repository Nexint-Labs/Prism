const { SlashCommandBuilder } = require("discord.js");

const { queryUsage, queryUsageHistory, queryModuleUsage } = require("#functions/discord/analytics/usageData");
const { getLeaderboard } = require("#functions/discord/currency/userInfo");
const { replyAdvancedContainer } = require("#functions/discord/container/replyContainer");
const { abbrevBalance } = require("#functions/discord/helpers/abbrevValues");
const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { loadAnim } = require("#functions/discord/helpers/load");

const { frameName, frameVer, frameID } = require("@nexint/lumina/framework");
const { modules } = require("#config/discord/modules");
const { getConfig } = require("#functions/core/getConfig");
const { getUpdateVersion } = require("#functions/core/update");

const { appName, appVer } = getConfig("cosmetic/config");

const formatNumber = value =>
    value?.toLocaleString() ?? "Unavailable";

const getContent = result =>
    result?.status === "fulfilled" && !result.value?.error
        ? result.value?.content ?? null
        : null;

const sumBalances = records =>
    records.reduce((total, record) => {
        const value = Number(record.value);
        return total + (Number.isFinite(value) && value >= 0 ? value : 0);
    }, 0);

module.exports = {
    module: "shared",
    cooldown: 5,

    helpMenu: [
        "- /info: Additional information about this bot!"
    ],

    data: new SlashCommandBuilder()
        .setName("info")
        .setDescription(`Additional information about ${appName}!`)
        .setIntegrationTypes([0, 1])
        .setContexts([0, 1, 2]),

    async execute(interaction) {
        await loadAnim(interaction, [
            "Loading relevant info..."
        ], true);

        if (await checkBlacklist(interaction)) return;

        const botId = interaction.client.user.id;
        const hasCurrency = modules.includes("currency");

        const [usageResult, historyResult, moduleResult, versionResult, economyResult] =
            await Promise.allSettled([
                queryUsage(botId),
                queryUsageHistory(botId, null, "24h", "total"),
                queryModuleUsage(botId),
                getUpdateVersion(),
                hasCurrency ? getLeaderboard() : null
            ]);

        const usage = getContent(usageResult);
        const history = getContent(historyResult);
        const moduleUsage = getContent(moduleResult);
        const economy = getContent(economyResult);

        const [latestName, latestID] =
            versionResult.status === "fulfilled" &&
            Array.isArray(versionResult.value)
                ? versionResult.value
                : ["Unknown", 0];

        let versionStatus = "Unable to check for updates.";

        if (latestID > frameID) {
            versionStatus = `${latestID - frameID} commits behind.`;
        } else if (latestID && latestID < frameID) {
            versionStatus = `${frameID - latestID} commits ahead.`;
        } else if (latestID === frameID && latestID !== 0) {
            versionStatus = "Running the latest version.";
        }

        const components = [
            {
                type: "section",
                title: `${appName} - Additional Information`,
                description: "Powered by Lumina and NexAPI.",
                thumbnail: {
                    desc: `${appName} Avatar`,
                    url: interaction.client.user.displayAvatarURL()
                }
            },
            {
                type: "separator",
                divider: true,
                spacing: 1
            },
            {
                type: "text",
                content: [
                    "### System Information",
                    `**${appName}:** ${appVer}`,
                    `**${frameName}:** ${frameVer} (ID: ${frameID})`,
                    `**Latest Framework:** ${latestName} (ID: ${latestID})`,
                    `-# ${versionStatus}`,
                    `**Gateway Ping:** ${interaction.client.ws.ping} ms`,
                    `**Current Cluster Servers:** ${formatNumber(interaction.client.guilds.cache.size)}`
                ].join("\n")
            }
        ];

        const intervals = (history?.history ?? [])
            .map(entry => Number(entry.value))
            .filter(Number.isFinite);

        const total = intervals.reduce((sum, value) => sum + value, 0);
        const peak = intervals.reduce((max, value) => Math.max(max, value), 0);

        components.push({
            type: "text",
            content: [
                "### Additional Analytics",
                `**Tracked User Commands:** ${formatNumber(usage?.realCommands)}`,
                `**Commands in Displayed Period (24h):** ${formatNumber(history ? total : null)}`,
                `**Peak Interval:** ${formatNumber(history ? peak : null)}`,
                `**Tracked Modules:** ${formatNumber(moduleUsage?.modules?.length)}`,
                `**Most Used Module:** ${moduleUsage?.modules?.[0]?.module ?? "Unavailable"}`,
                "-# The current activity interval is incomplete."
            ].join("\n")
        });

        if (hasCurrency) {
            let content = "### Network Economy\n";

            if (Array.isArray(economy?.balance) && Array.isArray(economy?.bank)) {
                const balance = sumBalances(economy.balance);
                const bank = sumBalances(economy.bank);

                content += [
                    `**Currency Members:** ${formatNumber(economy.balance.length)}`,
                    `**Bank Accounts:** ${formatNumber(economy.bank.length)}`,
                    `**Total Balance:** ${abbrevBalance(balance).displayValue}`,
                    `**Total Banks:** ${abbrevBalance(bank).displayValue}`,
                    `**Total Net:** ${abbrevBalance(balance + bank).displayValue}`
                ].join("\n");
            } else {
                content += "Currency statistics are currently unavailable.";
            }

            components.push({
                type: "text",
                content
            });
        }

        await replyAdvancedContainer(interaction, {
            color: "default",
            components,
            advert: false,
            copyright: true
        }, [], {
            checkNotif: false
        });
    }
};