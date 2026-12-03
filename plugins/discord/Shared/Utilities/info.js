const { SlashCommandBuilder } = require('discord.js');

// Query
const { queryUsage } = require('#functions/discord/analytics/usageData');
const { getLeaderboard } = require('#functions/discord/currency/userInfo');

// Helpers
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { abbrevBalance } = require('#functions/discord/helpers/abbrevValues');
const { checkBlacklist } = require('#functions/discord/auth/checkBlacklist');

// config
const { frameName, frameVer, frameID } = require("@nexint/lumina/framework")
const { loadAnim } = require('#functions/discord/helpers/load');

const { getConfig } = require("#functions/core/getConfig");
const { appName, appVer } = getConfig("cosmetic/config");
const { getUpdateVersion } = require('#functions/core/update');

module.exports = {
	module: "shared",
	cooldown: 5,
	data: new SlashCommandBuilder()
		.setName('info')
		.setDescription(`Info about ${appName}bot!`)
		.setIntegrationTypes([0, 1])
		.setContexts([0, 1, 2]),
	async execute(interaction) {
		// Defer reply
		await loadAnim(interaction, [
			"Loading relevant info... This may take a while."
		], true)

		if (await checkBlacklist(interaction)) {
			return;
		}

		const [latestVersionName, latestVersion] = await getUpdateVersion() || ["Unknown", 0];

		// bot version
		let outputMsg;
		if (latestVersion > frameID) {
			outputMsg = `${latestVersion - frameID} commits behind.`;
		} else if (latestVersion == 0) {
			outputMsg = `The bot can't check for updates!`;
		} else if (latestVersion < frameID) {
			outputMsg = `${frameID - latestVersion} commits ahead.`;
		} else {
			outputMsg = `Running the latest version.`;
		}

		// build variables
		let guilds = await interaction.client.cluster.broadcastEval(`this.guilds.cache.size`);
		let members = await interaction.client.cluster.broadcastEval((c) => c.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0));
		const lb = await getLeaderboard();
		const analytics = await queryUsage(interaction.client.user.id);

		if (analytics.error || !analytics.content) {
			await replyContainer(
				interaction,
				"Info",
				["Failed to retrieve analytics."],
				"warn",
				null,
				{
					checkNotif: false,
					advert: false,
				}
			);
			return;
		}

		let balances = lb.content.balance;
		let banks = lb.content.bank;
		let shardGuilds = interaction.client.guilds.cache.size;

		// setup balances
		let totalBalance = 0;
		let totalBank = 0;

		// find balances, etc
		await balances.forEach(async (balance) => {
			if (balance.value >= 0) {
				totalBalance += balance.value;
			}
		});
		await banks.forEach((bank) => {
			if (bank.value >= 0) {
				totalBank += bank.value;
			}
		});

		// begin message
		let msg = "";
		msg += `${appName} runs as a complex Discord Bot connected to a centralized Nexint API!\n\n`;

		// bot version
		let ver = ""
		ver += `**Bot Version:**\n`;
		ver += `${appName} Version: ${appVer} (More development to come!)\n`
		ver += `${frameName} version: ${frameVer} (ID: ${frameID}) / Latest version: ${latestVersionName} / ${latestVersion}.\n${outputMsg}\n\n`;

		// curency stats
		let bal = ""
		bal += `**Currency Stats:**\n`;
		bal += `Currency Members: ${balances.length} (${banks.length} bank accounts)\n`;
		bal += `Total Balance: ${(abbrevBalance(totalBalance)).displayValue}\n`;
		bal += `Total Banks: ${(abbrevBalance(totalBank)).displayValue}\n`;
		bal += `Total Net (excl. items): ${(abbrevBalance(totalBalance + totalBank)).displayValue}\n\n`;

		// stats
		let stats = ""
		stats += `**Bot Stats:**\n`;
		stats += `Members: ${members}\n`;
		stats += `Guilds: ${guilds.reduce((prev, val) => prev + val, 0)}\n`
		stats += `Current Shard Guilds: ${shardGuilds}\n`;
		stats += `"Real" members: ${analytics.content.totalUsers}\n`;
		stats += `Active members (14d): ${analytics.content.activeUsers}\n`;
		stats += `Total commands used: ${analytics.content.totalCommands}\n`;
		stats += `Tracked user commands: ${analytics.content.realCommands}\n`;
		stats += `Commands used (past day): ${analytics.content.commands24h}\n`;

		// Reply
		await replyContainer(
			interaction,
			"Info",
			[msg, ver, bal, stats],
			"default",
			null,
			{
				checkNotif: false,
				advert: false,
			}
		)
		return;
	},
};