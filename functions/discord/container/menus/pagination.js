/*
Pagination
This file helps you view Discord notifications
Version ID: 3.3
- Native modal selectors and explicit input parsing.
*/

const { ButtonBuilder, ButtonStyle, ActionRowBuilder, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags, StringSelectMenuBuilder, ChannelSelectMenuBuilder, RoleSelectMenuBuilder, UserSelectMenuBuilder, FileBuilder } = require('discord.js');
const { buildOptionsMenu, buildOptionSelectMenu } = require("#functions/discord/helpers/addRow")
const { handleInteractionError } = require("#functions/discord/helpers/handleInteractionError");
const { followUpNotif } = require('#functions/discord/notify/checkNotifs');
const { createContainer, createAdvancedContainer } = require('#functions/discord/container/container');
const { log } = require('#functions/core/log.mjs');

/**
 * A value accepted by the menu submission handler.
 *
 * null: input was omitted.
 * undefined: input was invalid and must not be submitted.
 *
 * @typedef {string|boolean|number|null} MenuValue
 */

/**
 * A field displayed inside a configuration modal.
 *
 * @typedef {Object} MenuField
 * @property {"bool"|"str"|"int"|"num"|"channel"|"role"|"user"} type
 * @property {string} label
 * @property {string} [desc]
 * @property {string} [id]
 * @property {boolean} [required=true]
 * @property {MenuValue} [currentValue] Existing raw value, not a formatted mention.
 * @property {import("discord.js").ChannelType[]} [channelTypes] Optional channel filter.
 */

/**
 * An editable item in a paginated menu.
 *
 * @typedef {Object} MenuConfigItem
 * @property {string} title
 * @property {string} desc
 * @property {string} [displayValue] Legacy overview value; ignored by configuration inspectors.
 * @property {string[]} [details]
 * @property {MenuField[]} value
 * @property {string} [id]
 * @property {string|Object<string, string>} [status]
 * @property {{desc: string, url: string}} [thumbnail]
 */

/**
 * A read-only item that opens a detail view instead of a modal.
 *
 * @typedef {Object} MenuCarryItem
 * @property {string} title
 * @property {string} desc
 * @property {string} content
 * @property {string} type
 * @property {"carry"} value
 * @property {string} [displayValue]
 * @property {{desc: string, url: string}} [thumbnail]
 */

/**
 * @typedef {Object} MenuActionItem
 * @property {string} title
 * @property {string} desc
 * @property {"action"} value
 * @property {string|number} id
 * @property {string} [displayValue]
 * @property {{desc: string, url: string}} [thumbnail]
 */

/**
 * @typedef {MenuConfigItem|MenuCarryItem|MenuActionItem} MenuItem
 */

/**
 * @typedef {Object} MenuOptions
 * @property {boolean} [advert]
 * @property {boolean} [inspectConfig]
 * @property {number} [timeout]
 * @property {string[]} [extraButtonIds]
 * @property {() => ButtonBuilder} [buildExtraButton]
 * @property {(interaction: import("discord.js").MessageComponentInteraction) => Promise<void>} [onExtraButton]
 * @property {(item: MenuActionItem, interaction: import("discord.js").StringSelectMenuInteraction) => Promise<{close?: boolean}|void>} [onSelect]
 */

/**
 * Resolves legacy string fields to native selectors without changing /config.
 * @param {MenuField} field
 * @returns {MenuField["type"]}
 */
const getModalFieldType = (field) => {
    if (field.type === "str") {
        if (field.id === "channel" || field.id === "role" || field.id === "user") {
            return field.id;
        }
    }
    return field.type;
};

/**
 * Builds a text input for a non-selector field.
 * @param {MenuField["type"]} type
 * @param {number} index
 * @returns {TextInputBuilder}
 */
const buildModalInput = (type, index) => {
    const input = new TextInputBuilder().setCustomId(`input_${index}`);

    switch (type) {
        case "int":
            input.setStyle(TextInputStyle.Short).setPlaceholder("Enter an integer");
            break;
        case "num":
            input.setStyle(TextInputStyle.Short).setPlaceholder("Enter a number");
            break;
        case "str":
            input.setStyle(TextInputStyle.Paragraph).setPlaceholder("Enter text");
            break;
        default:
            input.setStyle(TextInputStyle.Short).setPlaceholder("Enter a value");
    }
    return input;
};

/**
 * Builds a modal using one component per field. Selectors accept one value.
 * Optional empty selections are interpreted as omitted values, not deletion.
 * Prefilled values are snapshots and may overwrite concurrent edits.
 * @param {import("discord.js").StringSelectMenuInteraction} confirmation
 * @param {MenuConfigItem} selectedItem
 * @returns {ModalBuilder}
 */
const buildConfigModal = (confirmation, selectedItem) => {
    const modal = new ModalBuilder()
        .setCustomId(`config_${confirmation.id}`)
        .setTitle(selectedItem.title);

    for (let i = 0; i < selectedItem.value.length; i++) {
        const field = selectedItem.value[i];
        const type = getModalFieldType(field);
        const required = field.required ?? true;
        const customId = `input_${i}`;
        const label = new LabelBuilder().setLabel(field.label);
        let minValues = 0;
        if (required) {
            minValues = 1;
        }

        switch (type) {
            case "bool": {
                const input = new StringSelectMenuBuilder()
                    .setCustomId(customId)
                    .setRequired(required)
                    .setMinValues(minValues)
                    .setMaxValues(1)
                    .addOptions(
                        { label: "True", value: "true", default: field.currentValue === true },
                        { label: "False", value: "false", default: field.currentValue === false }
                    );
                label.setStringSelectMenuComponent(input);
                break;
            }
            case "channel": {
                const input = new ChannelSelectMenuBuilder()
                    .setCustomId(customId)
                    .setRequired(required)
                    .setMinValues(minValues)
                    .setMaxValues(1);
                if (field.channelTypes) {
                    input.setChannelTypes(field.channelTypes);
                }
                if (typeof field.currentValue === "string" && field.currentValue) {
                    input.setDefaultChannels(field.currentValue);
                }
                label.setChannelSelectMenuComponent(input);
                break;
            }
            case "role": {
                const input = new RoleSelectMenuBuilder()
                    .setCustomId(customId)
                    .setRequired(required)
                    .setMinValues(minValues)
                    .setMaxValues(1);
                if (typeof field.currentValue === "string" && field.currentValue) {
                    input.setDefaultRoles(field.currentValue);
                }
                label.setRoleSelectMenuComponent(input);
                break;
            }
            case "user": {
                const input = new UserSelectMenuBuilder()
                    .setCustomId(customId)
                    .setRequired(required)
                    .setMinValues(minValues)
                    .setMaxValues(1);
                if (typeof field.currentValue === "string" && field.currentValue) {
                    input.setDefaultUsers(field.currentValue);
                }
                label.setUserSelectMenuComponent(input);
                break;
            }
            default: {
                const input = buildModalInput(type, i).setRequired(required);
                if (field.currentValue !== undefined && field.currentValue !== null) {
                    input.setValue(String(field.currentValue));
                }
                label.setTextInputComponent(input);
            }
        }

        if (field.desc) {
            label.setDescription(field.desc);
        }
        modal.addLabelComponents(label);
    }
    return modal;
};

/**
 * Parses a single raw value. Invalid input returns undefined.
 * @param {MenuField["type"]} type
 * @param {string} raw
 * @returns {MenuValue|undefined}
 */
const parseModalValue = (type, raw) => {
    switch (type) {
        case "bool": {
            const normalized = raw.trim().toLowerCase();
            if (normalized !== "true" && normalized !== "false") {
                return undefined;
            }
            return normalized === "true";
        }
        case "int": {
            const value = Number(raw);
            if (!raw.trim() || !Number.isSafeInteger(value)) {
                return undefined;
            }
            return value;
        }
        case "num": {
            const value = Number(raw);
            if (!raw.trim() || !Number.isFinite(value)) {
                return undefined;
            }
            return value;
        }
        case "channel":
        case "role":
        case "user":
            if (!/^\d{17,20}$/.test(raw)) {
                return undefined;
            }
            return raw;
        default:
            return raw;
    }
};

/**
 * Parses fields in definition order. Entity selectors return snowflake strings,
 * not resolved Discord objects. null means omitted; undefined means invalid.
 * @param {import("discord.js").ModalSubmitInteraction} submitted
 * @param {MenuField[]} fields
 * @returns {(MenuValue|undefined)[]}
 */
const parseModalValues = (submitted, fields) => {
    const values = [];
    for (let i = 0; i < fields.length; i++) {
        const field = fields[i];
        const type = getModalFieldType(field);
        const customId = `input_${i}`;
        let raw;

        if (type === "bool" || type === "channel" || type === "role" || type === "user") {
            // Read the submitted IDs directly; resolved objects are unnecessary.
            const component = submitted.fields.getField(customId);
            const selected = component.values;
            if (!Array.isArray(selected) || selected.length > 1) {
                values.push(undefined);
                continue;
            }
            raw = selected[0] ?? "";
        } else {
            raw = submitted.fields.getTextInputValue(customId);
        }

        if (!raw.trim()) {
            if (field.required === false) {
                values.push(null);
            } else {
                values.push(undefined);
            }
            continue;
        }
        values.push(parseModalValue(type, raw));
    }
    return values;
};

// Back arrow lol
const buildBackRow = () => new ActionRowBuilder().addComponents(
    new ButtonBuilder()
        .setCustomId("notif_back")
        .setLabel("<")
        .setStyle(ButtonStyle.Danger)
);

/**
 * @typedef {Object} MenuView
 * @property {Awaited<ReturnType<typeof createContainer>>|Awaited<ReturnType<typeof createAdvancedContainer>>} msg
 * @property {ActionRowBuilder} [row]
 * @property {ActionRowBuilder|null} [selectRow]
 * @property {Array} [files]
 */

/**
 * Builds the list view of menu items.
 * @param {string} title
 * @param {MenuItem[]} items
 * @param {number} page
 * @param {number} pageSize
 * @param {number} maxPage
 * @param {MenuOptions} [options]
 * @param {number} [revision]
 * @returns {Promise<MenuView>}
 */
const buildListView = async (title, items, page, pageSize, maxPage, options = {}, revision = 0) => {
    const components = [
        {
            type: "text",
            content: `### ${title}`
        }
    ];

    if (options.inspectConfig && items.length > 0) {
        components.push({
            type: "text",
            content: "Select an option to view or edit its configuration settings."
        });
    }

    const itemArray = [];
    const start = (page - 1) * pageSize;
    const end = Math.min(start + pageSize, items.length);

    for (let i = start; i < end; i++) {
        const item = items[i];

        let description = `${item.desc}\n`;

        // Inspector menus show values in the detail view instead.
        if (!(options.inspectConfig && Array.isArray(item.value))) {
            if (item.displayValue !== undefined) {
                if (Array.isArray(item.value)) {
                    description += `Current Value: ${item.displayValue}\n`;
                } else {
                    description += `${item.displayValue}\n`;
                }
            }
        }

        if (item.thumbnail) {
            components.push({
                type: "section",
                title: item.title,
                description,
                thumbnail: item.thumbnail
            });
        } else {
            components.push({
                type: "text",
                content: `**${item.title}**\n${description}`
            });
        }

        itemArray.push({
            label: item.title.slice(0, 100),
            value: `${revision}:${i}`,
            description: item.desc?.slice(0, 100)
        });
    }

    if (items.length === 0) {
        components.push({
            type: "text",
            content: "There are no items in this menu at this time."
        });
    } else {
        components.push({
            type: "separator",
        });
        components.push({
            type: "text",
            content: `-# Page ${page} / ${maxPage}`
        });
    }

    const msg = await createAdvancedContainer({
        color: "default",
        components,
        advert: options.advert ?? true,
        copyright: true
    });

    // Navigation buttons are unnecessary for single-page menus.
    let row;

    if (maxPage > 1) {
        row = await buildOptionsMenu();
    }

    let selectRow;
    if (itemArray.length > 0) {
        selectRow = await buildOptionSelectMenu(itemArray, "item_select", title);
    }

    if (options.buildExtraButton) {
        row ??= new ActionRowBuilder();

        row.addComponents(
            options.buildExtraButton()
        );
    }

    return { msg, row, selectRow };
};

/**
 * Builds a display-only page.
 * @param {String} title 
 * @param {Array<String>} items 
 * @param {Number} page 
 * @param {Number} pageSize 
 * @param {Number} maxPage 
 * @param {{desc: string, url: string}|null} [thumbnail=null]
 * @returns {Promise<MenuView>}
 */
const buildTextView = async (title, items, page, pageSize, maxPage, thumbnail = null) => {
    const start = (page - 1) * pageSize;
    const description = items.slice(start, start + pageSize).join("\n");

    return {
        msg: await createContainer(
            title,
            [`${description}`, `--- Page (${page}/${maxPage}) ---`],
            "default",
            thumbnail, // TODO: Replace later (thumbnail),
            { separate: true }
        ),
        row: await buildOptionsMenu(),
        selectRow: undefined
    };
};

/**
 * Builds the read-only notification detail view.
 * @param {MenuCarryItem} item
 * @param {{desc: string, url: string}|null} [thumbnail=null]
 * @returns {Promise<MenuView>}
 */
const buildNotificationView = async (item, thumbnail = null) => {

    let description = `${item.content}`;
    description += `\n-# Type: ${item.type}`;

    return {
        msg: await createContainer(
            item.title,
            [description],
            "default",
            thumbnail, // TODO: Replace later (thumbnail)
        ),
        row: buildBackRow(),
        selectRow: undefined
    };
};

/**
 * Edit Menu View
 * @param {import("discord.js").ChatInputCommandInteraction} interaction 
 * @param {MenuView} view 
 * @param {boolean} [initial=false]
 * @returns {Promise<void>} 
 */
const buildConfigView = async function (item) {
    const details = item.details ?? item.value.map(field => {
        let value = field.currentValue;
        if (value === null || value === undefined) {
            value = "Not configured";
        }
        return `${field.label}: ${value}`;
    });

    const fullText = details.join("\n\n");
    const description = [item.desc];
    const files = [];

    const totalLength = `### ${item.title}`.length + item.desc.length + fullText.length;

    if (fullText.trim()) {
        if (totalLength <= 4000) {
            description.push(fullText);
        } else {
            description.push("Full configuration values are attached as a text file.");

            files.push({
                attachment: Buffer.from(fullText, "utf8"),
                name: "configuration.txt"
            });
        }
    }

    const msg = await createContainer(
        item.title,
        description,
        "default",
        item.thumbnail ?? null,
        { separate: true, advert: false }
    );

    if (files.length) {
        msg.addFileComponents(new FileBuilder().setURL("attachment://configuration.txt"));
    }

    const row = buildBackRow();
    row.addComponents(
        new ButtonBuilder()
            .setCustomId("config_edit")
            .setLabel("Edit")
            .setStyle(ButtonStyle.Primary)
    );

    return { msg, row, files };
};

const editMenuView = async (interaction, view, initial = false) => {
    await interaction.editReply({
        components: [
            view.msg,
            view.row,
            view.selectRow
        ].filter(Boolean),
        attachments: [],
        files: view.files ?? [],
        allowedMentions: { parse: [], repliedUser: false },
        flags: MessageFlags.IsComponentsV2
    });

    if (initial) {
        await followUpNotif(interaction);
    }
};

// Independent modal submission handler.
// Uses the same revision checks and database-update behavior as before.
const handleConfigContainer = async ({
    interaction,
    confirmation,
    modal,
    selectedItem,
    modalRevision,
    state,
    onSubmit,
    updateItems,
    options
}) => {
    const submitted = await confirmation.awaitModalSubmit({
        time: 300000,
        filter: i =>
            i.user.id === interaction.user.id &&
            i.customId === modal.data.custom_id
    }).catch(() => null);

    if (!submitted) return;

    const values = parseModalValues(submitted, selectedItem.value);

    await submitted.deferUpdate();

    if (modalRevision !== state.uiRevision) return;

    let description;
    let type;

    if (values.some(value => value === undefined)) {
        description = "One or more inputs are invalid. No changes have been made.";
        type = "Error";
    } else {
        const result = await onSubmit(selectedItem, values);

        description = result.desc;
        type = selectedItem.value.map(field => field.type).join(", ");

        state.items = await updateItems();
        state.maxPage = Math.max(1, Math.ceil(state.items.length / state.pageSize));
        state.page = Math.min(state.page, state.maxPage);

        if (options.inspectConfig && !result.error && modalRevision === state.uiRevision) {
            const updated = state.items.find(item => item.id === selectedItem.id);
            if (updated) {
                await editMenuView(interaction, await buildConfigView(updated));
                return;
            }
        }
    }

    const resultContainer = await createContainer(
        selectedItem.title,
        [`${description}\n-# Type: ${type}`],
        "default"
    );

    const resultRow = buildBackRow();

    if (modalRevision !== state.uiRevision) return;

    await interaction.editReply({
        components: [
            resultContainer,
            resultRow
        ],
        attachments: [],
        allowedMentions: { parse: [], repliedUser: false },
        flags: MessageFlags.IsComponentsV2
    });
};

/**
 * Displays an interactive paginated menu.
 *
 * @param {import("discord.js").ChatInputCommandInteraction} interaction
 * @param {import("discord.js").InteractionCallbackResponse} response
 * @param {string} title
 * @param {(MenuItem|string)[]} items
 * @param {((item: MenuConfigItem, values: MenuValue[]) => Promise<{error: boolean, desc: string}>)|null} onSubmit
 * @param {() => Promise<(MenuItem|string)[]>} updateItems
 * @param {boolean} [displayOnly=false]
 * @param {number|null} [pageSize=null]
 * @param {MenuOptions} [options]
 * @returns {Promise<void>}
 */
const pageMenu = async function (interaction, response, title, items, onSubmit, updateItems, displayOnly = false, pageSize = null, options = {}) {

    // Preserve the default page sizes for existing callers.
    if (pageSize === null) {
        if (displayOnly) {
            pageSize = 10;
        } else {
            pageSize = 2;
        }
    }

    if (
        !displayOnly &&
        items.some(item =>
            typeof item !== "string" &&
            item.value === "action"
        ) &&
        typeof options.onSelect !== "function"
    ) {
        throw new TypeError(
            "Action menu items require an onSelect handler."
        );
    }

    // Discord string select menus support up to 25 options.
    if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 25) {
        throw new RangeError("Invalid pagination page size.");
    }

    const state = {
        page: 1,
        pageSize,
        maxPage: Math.max(1, Math.ceil(items.length / pageSize)),
        uiRevision: 0,
        items,
        selectedId: null
    };

    const refreshItems = async () => {
        const refreshed = await updateItems();
        if (!Array.isArray(refreshed)) return;

        state.items = refreshed;
        state.maxPage = Math.max(1, Math.ceil(state.items.length / state.pageSize));
        state.page = Math.min(state.page, state.maxPage);
    };

    const renderList = () => {
        if (displayOnly) {
            return buildTextView(
                title,
            /** @type {string[]} */(state.items),
                state.page,
                state.pageSize,
                state.maxPage
            );
        }

        return buildListView(
            title,
        /** @type {MenuItem[]} */(state.items),
            state.page,
            state.pageSize,
            state.maxPage,
            options,
            state.uiRevision
        );
    };

    await editMenuView(interaction, await renderList(), true);

    const collectorFilter = i =>
        i.user.id === interaction.user.id &&
        [
            "back",
            "prev",
            "next",
            "max",
            "notif_back",
            "item_select",
            "config_edit",
            ...(options.extraButtonIds ?? [])
        ].includes(i.customId);

    while (true) {
        try {
            const confirmation = await response.resource.message.awaitMessageComponent({
                filter: collectorFilter,
                time: options.timeout ?? 300_000
            });

            if (options.extraButtonIds?.includes(confirmation.customId)) {
                await confirmation.deferUpdate();

                state.uiRevision++;

                await options.onExtraButton?.(confirmation);

                await refreshItems();
                await editMenuView(interaction, await renderList());

                continue;
            }

            // Pagination buttons
            if (confirmation.customId == "back") {
                state.page = 1;
            }

            if (confirmation.customId == "prev") {
                state.page -= 1;
                if (state.page < 1) {
                    state.page = state.maxPage;
                }
                if (state.maxPage <= 0) {
                    state.page = 1;
                }
            }

            if (confirmation.customId == "next") {
                state.page += 1;
                if (state.page > state.maxPage) {
                    state.page = 1;
                }
            }

            if (confirmation.customId == "max") {
                state.page = state.maxPage;
            }

            if (confirmation.customId !== "item_select") {
                state.uiRevision++;
            }

            if (confirmation.customId === "notif_back") {
                await confirmation.deferUpdate();
                state.selectedId = null;
                await refreshItems();
                await editMenuView(interaction, await renderList());
                continue;
            }

            let view;

            if (
                (confirmation.customId === "item_select" && confirmation.isStringSelectMenu()) ||
                (confirmation.customId === "config_edit" && options.inspectConfig)
            ) {
                let selectedItem;

                if (confirmation.customId === "config_edit") {
                    await refreshItems();
                    selectedItem = state.items.find(item => item.id === state.selectedId);
                    if (!selectedItem || !Array.isArray(selectedItem.value)) {
                        await confirmation.deferUpdate();
                        await editMenuView(interaction, await renderList());
                        continue;
                    }
                } else {
                    const [revision, selectedValue] =
                        confirmation.values[0].split(":").map(Number);

                    selectedItem = state.items[selectedValue];

                    const start = (state.page - 1) * state.pageSize;
                    const end = start + state.pageSize;

                    if (
                        revision !== state.uiRevision ||
                        !Number.isSafeInteger(selectedValue) ||
                        selectedValue < start ||
                        selectedValue >= end ||
                        !selectedItem ||
                        typeof selectedItem === "string"
                    ) {
                        await confirmation.deferUpdate();
                        continue;
                    }

                    if (options.inspectConfig && Array.isArray(selectedItem.value)) {
                        await confirmation.deferUpdate();
                        state.uiRevision++;
                        state.selectedId = selectedItem.id;
                        await editMenuView(interaction, await buildConfigView(selectedItem));
                        continue;
                    }
                }

                if (selectedItem.value === "action") {
                    await confirmation.deferUpdate();

                    state.uiRevision++;

                    if (!options.onSelect) {
                        throw new TypeError("Missing action handler.");
                    }

                    const result = await options.onSelect(
                        selectedItem,
                        confirmation
                    );

                    if (result?.close) {
                        return;
                    }

                    await refreshItems();
                    await editMenuView(interaction, await renderList());

                    continue;
                }

                if (selectedItem.value !== "carry") {
                    if (!onSubmit) {
                        await confirmation.deferUpdate();
                        throw new TypeError("Missing configuration handler.");
                    }
                    const modal = buildConfigModal(confirmation, selectedItem);
                    const modalRevision = ++state.uiRevision;

                    await confirmation.showModal(modal);

                    // Rebuild the menu to clear its selected state.
                    if (options.inspectConfig) {
                        await editMenuView(interaction, await buildConfigView(selectedItem));
                    } else {
                        await editMenuView(interaction, await renderList());
                    }

                    // Do not block the pagination loop while a modal is open.
                    void handleConfigContainer({
                        interaction,
                        confirmation,
                        modal,
                        selectedItem,
                        modalRevision,
                        state,
                        onSubmit,
                        updateItems,
                        options
                    }).catch(err => {
                        log.error("An unexpected error has occurred in the pagination", err);
                    });

                    continue;
                } else if (selectedItem.value === "carry") {
                    await confirmation.deferUpdate();

                    view = await buildNotificationView(
                        selectedItem,
                        selectedItem.thumbnail
                    );
                } else {
                    await confirmation.deferUpdate();
                    continue;
                }
            } else {
                await confirmation.deferUpdate();

                if (!displayOnly) {
                    await refreshItems();
                }

                view = await renderList();
            }

            await editMenuView(interaction, view);
        } catch (error) {
            await handleInteractionError(interaction, response, error);
            break;
        }
    }
};

module.exports = {
    pageMenu
};
