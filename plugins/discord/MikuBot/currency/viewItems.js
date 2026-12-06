const {
    SlashCommandBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const { getAPI, queryAPI } = require("#functions/discord/api/fetch");
const { convNameToID } = require("#functions/discord/currency/userInfo");
const { getUser } = require("#functions/discord/container/shardInfo");
const { useItem } = require("#functions/discord/currency/useItems");
const { replyContainer } = require("#functions/discord/container/replyContainer");
const { optOutChkSingle } = require("#functions/discord/opt-out/optOut");
const { warning } = require("#config/discord/visual/botAssets");
const { checkBlacklist } = require("#functions/discord/auth/checkBlacklist");
const { createContainer } = require("#functions/discord/container/container");
const { pageMenu } = require("#functions/discord/container/menus/pagination");
const { confirm } = require("#functions/discord/container/menus/confirm");
const { abbrevBalance } = require("#functions/discord/helpers/abbrevValues");
const { prefix, pluralValues } = require("#functions/discord/core/pluralValues");

module.exports = {
    module: "currency",

    helpMenu: [
        "- /inv: View your (or anyone else's) inventory!"
    ],

    cooldown: 5,

    data: new SlashCommandBuilder()
        .setName("inv")
        .setDescription("View anyone's inventory!")
        .addUserOption(option =>
            option
                .setName("user")
                .setDescription("The person's inventory to check. Defaults to yourself.")
        )
        .addStringOption(option =>
            option
                .setName("name")
                .setDescription("The person's inventory to check by name. Overridden by user.")
        )
        .addStringOption(option =>
            option
                .setName("id")
                .setDescription("The person's inventory to check. Overridden by user.")
        )
        .addIntegerOption(option =>
            option
                .setName("qty")
                .setDescription("The quantity of item to use.")
                .setMinValue(1)
        ),

    async execute(interaction) {
        const response = await interaction.deferReply({
            withResponse: true
        });

        if (await checkBlacklist(interaction)) {
            return;
        }

        const fail = async function (desc) {
            await replyContainer(
                interaction,
                "Inventory",
                [desc],
                "warn",
                warning,
                { advert: false }
            );

            return { close: true };
        };

        let guildMember = interaction.options.getUser("user");

        if (!guildMember) {
            let userId = interaction.options.getString("id");
            const name = interaction.options.getString("name");

            if (name !== null && userId === null) {
                userId = await convNameToID(name);
            }

            if (userId !== null) {
                guildMember = await getUser(
                    userId,
                    interaction.client
                );
            } else if (name === null) {
                guildMember = interaction.user;
            }
        }

        if (!guildMember) {
            return await fail("This target does not exist.");
        }

        if (await optOutChkSingle(guildMember)) {
            return await fail(
                "The target is already opted out. This command will not work."
            );
        }

        const ownInventory =
            guildMember.id === interaction.user.id;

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
            const [invResult, catalogResult] = await Promise.all([
                queryAPI("/currency/update/items", {
                    userId: guildMember.id
                }),
                getAPI("/currency/shop")
            ]);

            if (
                invResult.error ||
                !Array.isArray(invResult.content)
            ) {
                throw new Error("Could not get inventory.");
            }

            if (
                catalogResult.error ||
                !Array.isArray(catalogResult.content)
            ) {
                throw new Error("Could not get item catalog.");
            }

            const catalog = catalogResult.content;

            return invResult.content.map(owned => {
                const item = catalog.find(
                    item => String(item.id) === String(owned.name)
                );

                const title = item?.name ?? `Unknown Item #${owned.name}`;

                const desc = item?.desc ??
                    "This item no longer exists in the catalog.";

                let displayValue = `Quantity: ${format(owned.value)}`;

                if (item?.value > 0) {
                    const total = item.value * owned.value;

                    displayValue +=
                        `\nValue: ${format(total)} ${prefix(total)} ` +
                        `(${format(item.value)} x ${format(owned.value)})`;
                } else {
                    displayValue += "\nThis item has no set value!";
                }

                displayValue += `\n-# ID: ${owned.name}`;

                const canUse =
                    ownInventory &&
                    item?.effects?.consumable === true &&
                    owned.value > 0;

                return {
                    id: owned.name,
                    title,
                    desc,
                    displayValue,

                    value: canUse ? "action" : "carry",

                    content: `${desc}\n${displayValue}`,
                    type: item?.effects?.consumable
                        ? "Consumable"
                        : "Collectible",

                    item,
                    owned
                };
            });
        };

        const consumeItem = async function (selectedItem) {
            if (!ownInventory) {
                return await fail(
                    "You cannot use another user's items."
                );
            }

            const item = selectedItem.item;

            if (!item?.effects?.consumable) {
                return await fail("This item is non consumable.");
            }

            if (selectedItem.owned.value < qty) {
                return await fail(
                    "You do not have enough of this item."
                );
            }

            const prompt = await createContainer(
                "Inventory",
                [
                    `Are you sure you want to use ` +
                    `${format(qty)} ${item.name}${pluralValues(qty)}?`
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

            // Revalidate after confirmation.
            const itemResult = await queryAPI(
                "/currency/update/items/item",
                {
                    userId: interaction.user.id,
                    id: selectedItem.id
                }
            );

            if (itemResult.error) {
                return await fail(
                    itemResult.status === 404
                        ? "You no longer have enough of this item."
                        : "Could not get detailed items."
                );
            }

            const currentItem = itemResult.content;

            if (!currentItem || currentItem.value < qty) {
                return await fail(
                    "You no longer have enough of this item."
                );
            }

            const catalogResult = await getAPI("/currency/shop");

            if (
                catalogResult.error ||
                !Array.isArray(catalogResult.content)
            ) {
                return await fail("Could not get item catalog.");
            }

            const currentDefinition = catalogResult.content.find(
                item => String(item.id) === String(selectedItem.id)
            );

            if (!currentDefinition?.effects?.consumable) {
                return await fail(
                    "This item is no longer consumable."
                );
            }

            await useItem(
                currentItem,
                interaction,
                qty,
                guildMember,
                response
            );

            return { close: true };
        };

        let items;

        try {
            items = await updateValues();
        } catch (error) {
            return await fail(error.message);
        }

        const username =
            guildMember.displayName ??
            guildMember.globalName ??
            guildMember.username;

        const title = ownInventory
            ? "Your Inventory"
            : `${username}'s Inventory`;

        await pageMenu(
            interaction,
            response,
            title,
            items,
            null,
            updateValues,
            false,
            5,
            {
                advert: false,
                timeout: 120_000,

                onSelect: consumeItem,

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