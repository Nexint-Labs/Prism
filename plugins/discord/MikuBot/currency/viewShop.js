const {
    SlashCommandBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { optOutChkSingle } = require("#functions/discord/opt-out/optOut");
const { warning } = require("#config/discord/visual/botAssets");
const { replyContainer } = require("#functions/discord/container/replyContainer");
const { createContainer } = require("#functions/discord/container/container");
const { pageMenu } = require("#functions/discord/container/menus/pagination");
const { confirm } = require("#functions/discord/container/menus/confirm");

const { abbrevBalance } = require("#functions/discord/helpers/abbrevValues");
const { pluralValues, prefix } = require("#functions/discord/core/pluralValues");
const { postAPI, getAPI, queryAPI } = require("#functions/discord/api/fetch");
const { getUsername } = require("#functions/discord/core/getUsername");

module.exports = {
    module: "currency",

    helpMenu: [
        "- /shop: View or buy items!"
    ],

    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName("shop")
        .setDescription("View the items on the shop!")
        .addIntegerOption(option =>
            option
                .setName("qty")
                .setDescription("The quantity of item to shop for.")
                .setMinValue(1)
        ),

    async execute(interaction) {
        const response = await interaction.deferReply({
            withResponse: true
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const user = interaction.user;

        const fail = async function (desc) {
            await replyContainer(
                interaction,
                "Shop",
                [desc],
                "warn",
                warning,
                { advert: false }
            );

            return { close: true };
        };

        if (await optOutChkSingle(user)) {
            return await fail(
                "You are already opted out. This command will not work."
            );
        }

        const qty = interaction.options.getInteger("qty") ?? 1;

        if (!Number.isSafeInteger(qty) || qty < 1) {
            return await fail("Quantity must be positive.");
        }

        let shortened = true;

        const format = function (value) {
            const result = abbrevBalance(value);

            return shortened
                ? result.displayValue
                : result.value;
        };

        const updateValues = async function () {
            const result = await getAPI("/currency/shop");

            if (result.error || !Array.isArray(result.content)) {
                throw new Error(
                    result.desc ?? "Could not query the shop."
                );
            }

            return result.content
                .filter(item => item.available === true)
                .map(item => ({
                    id: item.id,
                    title: item.name,
                    desc: item.desc,
                    displayValue:
                        `Price: ${format(item.value * qty)} ` +
                        `${prefix(item.value * qty)} ` +
                        `(${format(item.value)} x ${format(qty)})\n` +
                        `-# ID: ${item.id}`,
                    value: "action",
                    item
                }));
        };

        const purchaseItem = async function (selectedItem) {
            const item = selectedItem.item;
            const total = item.value * qty;

            if (!Number.isSafeInteger(total) || total < 0) {
                return await fail("Invalid purchase value.");
            }

            const balanceResult = await queryAPI(
                "/currency/update/balance",
                {
                    userId: user.id,
                    name: getUsername(user)
                }
            );

            if (balanceResult.error) {
                return await fail(
                    balanceResult.desc ?? "Could not query your balance."
                );
            }

            if (balanceResult.content.value < total) {
                return await fail("You do not have enough money.");
            }

            const prompt = await createContainer(
                "Shop",
                [
                    `Are you sure you want to purchase ` +
                    `${format(qty)} ${item.name}${pluralValues(qty)}?\n` +
                    `-# This purchase is worth ${format(total)} ${prefix(total)}.`
                ],
                "default",
                null,
                { advert: false }
            );

            const decision = await confirm(
                interaction,
                response,
                prompt
            );

            if (decision.decision !== "confirm") {
                return;
            }

            const result = await postAPI(
                "/currency/shop/buy",
                {
                    userId: user.id,
                    name: getUsername(user),
                    id: item.id,
                    qty
                }
            );

            if (result.error || !result.content) {
                return await fail(
                    result.desc ?? "Could not buy items."
                );
            }

            const bought = result.content;

            await replyContainer(
                interaction,
                "Shop",
                [
                    `You have now bought ${format(qty)} ` +
                    `${item.name}${pluralValues(qty)} ` +
                    `(ID: ${bought.itemUser.name})!\n\n` +

                    `You now have ${format(bought.itemUser.value)} ` +
                    `${item.name}${pluralValues(bought.itemUser.value)}.\n` +

                    `Your updated balance is now ` +
                    `${format(bought.user.value)} ${prefix(bought.user.value)}.`
                ],
                "default"
            );

            return { close: true };
        };

        let items;

        try {
            items = await updateValues();
        } catch (error) {
            return await fail(error.message);
        }

        await pageMenu(
            interaction,
            response,
            "Shop",
            items,
            null,
            updateValues,
            false,
            5,
            {
                advert: false,
                timeout: 120_000,

                onSelect: purchaseItem,

                extraButtonIds: ["short"],

                buildExtraButton: () =>
                    new ButtonBuilder()
                        .setCustomId("short")
                        .setLabel(shortened ? "Short? ✔" : "Short? ❌")
                        .setStyle(
                            shortened
                                ? ButtonStyle.Success
                                : ButtonStyle.Danger
                        ),

                onExtraButton: async () => {
                    shortened = !shortened;
                }
            }
        );
    }
};