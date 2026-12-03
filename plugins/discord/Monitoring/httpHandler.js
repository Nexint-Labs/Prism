const {
    services,
    interval,
    timeout,
    failureThreshold,
    guildId
} = require("#config/monitoring/services");

const { recordStatus } = require("#functions/monitoring/journal");
const { notify } = require("#functions/monitoring/notify");
const { log } = require("#functions/core/log.mjs");

const failures = {};

const checkService = async function (service) {
    try {
        const response = await fetch(service.url, {
            signal: AbortSignal.timeout(timeout),
            cache: "no-store",
            redirect: "follow"
        });

        log.info(
            `[Monitoring] ${service.name}: HTTP ${response.status}`
        );

        await response.body?.cancel();

        return response.ok;
    } catch (error) {
        log.error(
            `[Monitoring] ${service.name}: Request failed.`,
            error
        );

        return false;
    }
};

const checkServices = async function (client) {
    for (const service of services) {
        try {
            const online = await checkService(service);

            let status = "online";

            if (online) {
                failures[service.url] = 0;
            } else {
                failures[service.url] =
                    (failures[service.url] || 0) + 1;

                if (failures[service.url] < failureThreshold) {
                    continue;
                }

                status = "offline";
            }

            const transition = recordStatus(
                `http:${service.url}`,
                service.name,
                status
            );

            await notify(client, transition);
        } catch (error) {
            log.error("HTTP monitoring failed.", error);
        }
    }
};

module.exports = {
    module: "monitoring",

    async execute(client) {
        if (!client) return;

        if (!client.guilds.cache.has(guildId)) {
            log.warn("Monitoring guild not found.");
            return;
        }

        if (client.monitoringHTTPStarted) return;

        client.monitoringHTTPStarted = true;

        log.success("HTTP monitoring started.");

        const monitor = async function () {
            await checkServices(client);
            setTimeout(monitor, interval);
        };

        void monitor();
    }
};