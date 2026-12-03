
const { createCanvas } = require("@napi-rs/canvas");
const { Chart } = require("chart.js/auto");

const {
    background,
    text,
    font,
    width: defaultWidth,
    height: defaultHeight
} = require("#config/discord/visual/charts");

/**
 * Render a chart as a PNG buffer.
 * @param {Object} config
 * @param {Number} width
 * @param {Number} height
 * @returns {Promise<Buffer>}
 */
const renderChart = async function (
    config,
    width = defaultWidth,
    height = defaultHeight
) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    const backgroundPlugin = {
        id: "prismBackground",
        beforeDraw(chart) {
            const ctx = chart.ctx;

            ctx.save();
            ctx.globalCompositeOperation = "destination-over";
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, chart.width, chart.height);
            ctx.restore();
        }
    };

    const chart = new Chart(ctx, {
        ...config,

        plugins: [
            ...(config.plugins ?? []),
            backgroundPlugin
        ],

        options: {
            color: text,

            font: {
                family: font,
                size: 16
            },

            ...config.options,

            responsive: false,
            animation: false,
            devicePixelRatio: 1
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
