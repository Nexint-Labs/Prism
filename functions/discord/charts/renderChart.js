const { createCanvas } = require("@napi-rs/canvas");
const { Chart } = require("chart.js/auto");

const renderChart = async function (config, width = 1000, height = 400) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    const chart = new Chart(ctx, {
        ...config,
        options: {
            ...config.options,
            responsive: false,
            animation: false
        }
    });

    try {
        return await canvas.encode("png");
    } finally {
        chart.destroy();
    }
};

module.exports = {
    renderChart
};