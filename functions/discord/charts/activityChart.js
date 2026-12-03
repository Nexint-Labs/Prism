const { renderChart } = require("#functions/discord/charts/renderChart");

const {
    primary,
    secondary,
    grid,
    text,
    palette
} = require("#config/discord/visual/charts");

/**
 * Creates a command activity chart.
 * Supports combined, per-module and per-bot activity.
 * @param {Object} analytics
 * @returns {Promise<Buffer>}
 */
const activityChart = async function (analytics) {
    const labels = [];
    const values = [];
    const datasets = [];

    for (const entry of analytics.history) {
        const date = new Date(entry.date);

        if (analytics.period === "24h") {
            labels.push(
                date.toISOString().slice(11, 16)
            );
        } else {
            labels.push(
                date.toISOString().slice(5, 10)
            );
        }

        values.push(Number(entry.value));
    }

    // Grouped activity
    if (
        Array.isArray(analytics.series) &&
        analytics.series.length > 0
    ) {
        let index = 0;

        for (const series of analytics.series) {
            const color = palette[index % palette.length];
            const seriesValues = [];

            for (const entry of series.history) {
                seriesValues.push(Number(entry.value));
            }

            datasets.push({
                label: series.label ?? series.key,
                data: seriesValues,

                borderColor: color,
                backgroundColor: `${color}25`,

                borderWidth: 3,
                pointRadius: 3,

                tension: 0.25,
                fill: false
            });

            index++;
        }
    } else {
        // Combined activity
        datasets.push({
            label: "Commands",
            data: values,

            borderColor: primary,
            backgroundColor: `${primary}25`,

            borderWidth: 3,
            pointRadius: 3,

            tension: 0.25,
            fill: true
        });
    }

    let title = "Command Activity";

    switch (analytics.period) {
        case "24h":
            title += " - 24 Hours";
            break;

        case "7d":
            title += " - 7 Days";
            break;

        case "30d":
            title += " - 30 Days";
            break;
    }

    switch (analytics.groupBy) {
        case "module":
            title += " (By Module)";
            break;

        case "bot":
            title += " (By Bot)";
            break;
    }

    return await renderChart({
        type: "line",

        data: {
            labels,
            datasets
        },

        options: {
            layout: {
                padding: 20
            },

            plugins: {
                legend: {
                    display: analytics.groupBy === "module" ||
                        analytics.groupBy === "bot",

                    position: "bottom",

                    labels: {
                        color: text,
                        usePointStyle: true,
                        padding: 16,

                        font: {
                            size: 14
                        }
                    }
                },

                title: {
                    display: true,
                    text: title,
                    color: text,

                    font: {
                        size: 24
                    },

                    padding: {
                        bottom: 20
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        color: secondary,
                        maxTicksLimit: 12,
                        maxRotation: 0
                    },

                    title: {
                        display: true,
                        text: "Time (UTC)",
                        color: secondary
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: grid
                    },

                    ticks: {
                        color: secondary,
                        precision: 0
                    }
                }
            }
        }
    });
};

module.exports = {
    activityChart
};