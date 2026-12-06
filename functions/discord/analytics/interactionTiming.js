const { performance } = require("node:perf_hooks");

const trackInteraction = function (interaction) {
    const start = performance.now();

    let acknowledgedAt = null;
    let respondedAt = null;

    const wrap = function (method, response) {
        const original = interaction[method];

        if (typeof original !== "function") return;

        interaction[method] = async function (...args) {
            const result = await original.apply(this, args);

            const now = performance.now();

            if (acknowledgedAt === null) {
                acknowledgedAt = now;
            }

            if (response && respondedAt === null) {
                respondedAt = now;
            }

            return result;
        };
    };

    wrap("deferReply", false);
    wrap("reply", true);
    wrap("editReply", true);
    wrap("followUp", true);

    return {
        getAcknowledgementDuration() {
            if (acknowledgedAt === null) return null;

            return Math.round(acknowledgedAt - start);
        },

        getResponseDuration() {
            if (respondedAt === null) return null;

            return Math.round(respondedAt - start);
        },

        getExecutionDuration() {
            return Math.round(performance.now() - start);
        }
    };
};

module.exports = {
    trackInteraction
};