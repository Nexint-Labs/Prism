const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder
} = require("discord.js");

const createInfoFooter = function (state, hasCurrency, disabled = false) {
    const rows = [];

    const navigation = new ActionRowBuilder();

    const pages = [
        { id: "overview", label: "Overview" },
        { id: "activity", label: "Activity" },
        { id: "modules", label: "Modules" },
        { id: "economy", label: "Economy" },
        { id: "system", label: "System" }
    ];

    for (const page of pages) {
        if (page.id === "economy" && !hasCurrency) {
            continue;
        }

        let style = ButtonStyle.Secondary;

        if (state.page === page.id) {
            style = ButtonStyle.Primary;
        }

        navigation.addComponents(
            new ButtonBuilder()
                .setCustomId(`info:page:${page.id}`)
                .setLabel(page.label)
                .setStyle(style)
                .setDisabled(disabled)
        );
    }

    rows.push(navigation);

    if (state.page === "activity") {
        const periods = new ActionRowBuilder();

        for (const period of ["24h", "7d", "30d"]) {
            let style = ButtonStyle.Secondary;

            if (state.period === period) {
                style = ButtonStyle.Primary;
            }

            periods.addComponents(
                new ButtonBuilder()
                    .setCustomId(`info:period:${period}`)
                    .setLabel(period)
                    .setStyle(style)
                    .setDisabled(disabled)
            );
        }

        rows.push(periods);

        rows.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("info:view")
                    .setPlaceholder("Activity breakdown")
                    .setDisabled(disabled)
                    .addOptions(
                        {
                            label: "Combined Activity",
                            value: "total",
                            default: state.view === "total"
                        },
                        {
                            label: "Overlay by Module",
                            value: "module",
                            default: state.view === "module"
                        },
                        {
                            label: "Overlay by Bot",
                            value: "bot",
                            default: state.view === "bot"
                        }
                    )
            )
        );
    }

    let currentStyle = ButtonStyle.Secondary;
    let allStyle = ButtonStyle.Secondary;

    if (state.scope === "current") {
        currentStyle = ButtonStyle.Primary;
    } else {
        allStyle = ButtonStyle.Primary;
    }

    rows.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("info:scope:current")
                .setLabel("Current Bot")
                .setStyle(currentStyle)
                .setDisabled(disabled),

            new ButtonBuilder()
                .setCustomId("info:scope:all")
                .setLabel("All Nexint Bots")
                .setStyle(allStyle)
                .setDisabled(disabled),

            new ButtonBuilder()
                .setCustomId("info:refresh")
                .setLabel("Refresh")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(disabled)
        )
    );

    return rows;
};

module.exports = {
    createInfoFooter
};