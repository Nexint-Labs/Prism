
const { renderChart } = require("#functions/discord/charts/renderChart");
const { abbrevBalance } = require("#functions/discord/helpers/abbrevValues");

const {
    palette,
    text
} = require("#config/discord/visual/charts");

/**
 * Creates an economy distribution chart.
 * @param {Number} balance
 * @param {Number} bank
 * @returns {Promise<Buffer>}
 */
const economyChart = async function (balance, bank) {
    const total = balance + bank;

    if (total <= 0) {
        return null;
    }

    return await renderChart({
        type: "bar",

        data: {
            labels: ["Currency"],

            datasets: [
                {
                    label: `Wallets - ${abbrevBalance(balance).displayValue}`,
                    data: [balance],
                    backgroundColor: palette[0],
                    borderSkipped: false,
                    barThickness: 55
                },
                {
                    label: `Banks - ${abbrevBalance(bank).displayValue}`,
                    data: [bank],
                    backgroundColor: palette[1],
                    borderSkipped: false,
                    barThickness: 55
                }
            ]
        },

        options: {
            indexAxis: "y",

            layout: {
                padding: 25
            },

            scales: {
                x: {
                    stacked: true,
                    display: false,
                    beginAtZero: true
                },

                y: {
                    stacked: true,
                    display: false
                }
            },

            plugins: {
                title: {
                    display: true,
                    text: "Currency Distribution",
                    color: text,

                    font: {
                        size: 24
                    }
                },

                legend: {
                    position: "bottom",

                    labels: {
                        color: text,
                        padding: 20,

                        font: {
                            size: 18
                        }
                    }
                }
            }
        }
    }, 1000, 230);
};

module.exports = {
    economyChart
};
