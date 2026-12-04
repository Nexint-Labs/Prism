const { SlashCommandBuilder } = require('discord.js');
const { devId } = require('#config/discord/discord');
const { replyContainer } = require('#functions/discord/container/replyContainer');
const { getAPI } = require('#functions/discord/api/fetch');

const opts = { advert: false, checkNotif: false, ephemeral: true };
// Read-only GET probes of registered NexAPI routes; these are NOT transaction or DB health checks.
const endpoints = [
    ['/actions', 'Social actions'],
    ['/advert', 'Advertisements'],
    ['/blacklist', 'Blacklist'],
    ['/notifs', 'Notifications'],
    ['/opt-out', 'Opt-out'],
    ['/currency', 'Currency accounts'],
    ['/currency/transfer/balance', 'Balance transfers'],
    ['/currency/transfer/items', 'Item transfers'],
    ['/currency/transfer/rob', 'Robbery transfers'],
    ['/currency/update/balance', 'Balance updates'],
    ['/currency/update/bank', 'Bank updates'],
    ['/currency/update/items', 'Item updates'],
    ['/currency/multipliers', 'Multipliers'],
    ['/currency/work/job', 'Work'],
    ['/currency/beg', 'Begging'],
    ['/currency/work/apply', 'Job applications'],
    ['/currency/misc/exp', 'Experience'],
    ['/currency/shop', 'Shop'],
];

function classify(result) {
    if (!result || typeof result !== 'object') return 'Invalid response';
    if (result.error !== false || result.content?.error === true) {
        return `Error${result.status ? ` (${result.status})` : ''}`;
    }
    return `Responding${result.content?.version != null ? ` (v${result.content.version})` : ''}`;
}

module.exports = {
    module: "manager",

    helpMenu: [
        "- /nex-api-status: Gets the API status!"
    ],
    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName('nex-api-status')
        .setDescription('Probe read-only NexAPI endpoints (not full service health).')
        .setIntegrationTypes([0, 1]).setContexts([0, 1, 2]),
    async execute(interaction) {
        await interaction.deferReply({ withResponse: true, flags: 64 });
        if (!devId || interaction.user.id !== devId) {
            return replyContainer(interaction, 'NexAPI Status', ['Not authorized.'], 'warn', null, opts);
        }
        const results = [];
        // Sequential probes avoid a large burst of requests to the API.
        for (const [path, label] of endpoints) {
            try {
                const response = await getAPI(path);
                results.push(`${label} (${path}): ${classify(response)}`);
            } catch {
                results.push(`${label} (${path}): Request failed`);
            }
        }
        return replyContainer(interaction, 'NexAPI Endpoint Checks', [
            'Read-only endpoint responses only; this does not verify writes, auth, DB consistency, or bot lifecycle.',
            ...results,
        ], 'default', null, opts);
    },
};
