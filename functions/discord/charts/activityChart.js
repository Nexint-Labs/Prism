
const { renderChart } = require("#functions/discord/charts/renderChart");

const {
    primary,
    secondary,
    grid,
    text
} = require("#config/discord/visual/charts");

/**
 * Creates a command activity chart.
 * @param {Object} analytics
 * @returns {Promise<Buffer>}
 */
const activityChart = async function (analytics) {
    const labels = [];
    const values = [];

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

    return await renderChart({
        type: "line",

        data: {
            labels,
            datasets: [
                {
                    label: "Commands",
                    data: values,

                    borderColor: primary,
                    backgroundColor: `${primary}25`,

                    borderWidth: 3,
                    pointRadius: 3,

                    tension: 0.25,
                    fill: true
                }
            ]
        },

        options: {
            layout: {
                padding: 20
            },

            plugins: {
                legend: {
                    display: false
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
