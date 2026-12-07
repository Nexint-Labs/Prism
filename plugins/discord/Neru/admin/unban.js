
const { InteractionContextType, PermissionFlagsBits, SlashCommandBuilder, MessageFlags } = require('discord.js');
const { checkPerms } = require('#functions/discord/moderation/helpers/permissionCheck');
const { replyContainer } = require("#functions/discord/container/replyContainer");
const { containerMaker } = require('#functions/discord/moderation/helpers/containerMaker');
const { moderateContainer } = require('#functions/discord/moderation/moderateContainer');
const { createModerationCase } = require('#functions/discord/moderation/databaseQueries/addModCase');
const { getUsername } = require('#functions/discord/core/getUsername');

module.exports = {
    module: "mod",

    helpMenu: [
        `- /unban: Unbans someone.`
    ],

	cooldown: 5,
	data: new SlashCommandBuilder()
		.setName('unban')
		.setDescription('Unban a user by their ID!')
		.addStringOption(option =>
			option
				.setName('user')
				.setRequired(true)
				.setDescription('The user to unban.'))
		.addStringOption(option =>
			option
				.setName('reason')
				.setDescription('The unban reason.'))
		.setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
		.setContexts(InteractionContextType.Guild),
	async execute(interaction) {
		const userId = interaction.options.getString("user", true);
		const targetMember = null;
		const targetUser = await interaction.client.users.fetch(userId).catch(() => ({ id: userId }));
		let reason;
		if (interaction.options.getString('reason') == null) {
			reason = "No reason given.";
		} else {
			reason = interaction.options.getString('reason');
		}

		const perms = await checkPerms(interaction, "ban", targetUser, targetMember);

		if (perms.error) {
			await replyContainer(interaction, "Unbans", [perms.desc], "ban");
			return;
		}

		const container = await containerMaker(interaction, reason, "unban");
		try {
			await targetUser.send({
				components: [container],
				flags: MessageFlags.IsComponentsV2
			});
		} catch (error) {
			await moderateContainer(interaction.client, interaction.guild.id, "info", `I tried unbanning ${getUsername(targetUser)}, but I could not DM them!`);
		}

		try {
			await interaction.guild.bans.remove(userId, reason);
		} catch (error) {
			await replyContainer(interaction, "Unbans", [`Failed to unban user ${getUsername(targetUser)}: ${error.message}`], "ban");
			return;
		}

		const result = await createModerationCase(interaction, "unban", targetUser.id, reason);

		if (result.error) {
			await replyContainer(interaction, "Unban", [`${getUsername(targetUser)} was unbanned, but the moderation case could not be saved.\nReason: ${reason}.`], "ban");
		} else {
			await replyContainer(interaction, "Unbans", [`Unbanned user ${getUsername(targetUser)}\nReason: ${reason}.\nCase ID: #${result.case.caseId}`], "info");
		}

		await moderateContainer(interaction.client, interaction.guild.id, "unban", `${reason}.`, null, interaction.user, targetUser, result.error ? null : result.case.caseId);
	},
};
