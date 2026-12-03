
const { renderChart } = require("#functions/discord/charts/renderChart");

const {
    palette,
    background,
    text
} = require("#config/discord/visual/charts");

/**
 * Creates a module usage chart.
 * @param {Object} analytics
 * @returns {Promise<Buffer>}
 */
const moduleChart = async function (analytics) {
    const labels = [];
    const values = [];
    const colors = [];

    let index = 0;

    for (const entry of analytics.modules) {
        const value = Number(entry.value);

        if (value <= 0) {
            continue;
        }

        const percentage = (
            value / analytics.total * 100
        ).toFixed(1);

        labels.push(
            `${entry.module} - ${percentage}%`
        );

        values.push(value);
        colors.push(palette[index % palette.length]);

        index++;
    }

    if (values.length === 0) {
        return null;
    }

    return await renderChart({
        type: "doughnut",

        data: {
            labels,

            datasets: [
                {
                    data: values,
                    backgroundColor: colors,
                    borderColor: background,
                    borderWidth: 4
                }
            ]
        },

        options: {
            cutout: "65%",

            layout: {
                padding: 20
            },

            plugins: {
                title: {
                    display: true,
                    text: "Command Usage by Module",
                    color: text,

                    font: {
                        size: 24
                    },

                    padding: {
                        bottom: 20
                    }
                },

                legend: {
                    position: "right",

                    labels: {
                        color: text,
                        padding: 20,
                        usePointStyle: true,

                        font: {
                            size: 17
                        }
                    }
                }
            }
        }
    }, 1000, 450);
};

module.exports = {
    moduleChart
};
