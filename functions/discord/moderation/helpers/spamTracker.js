const trackers = Object.create(null);

const trackSpam = function (msg, config) {
    const key = `${msg.guildId}:${msg.author.id}`;

    const now = Date.now();
    const window = config.window * 1000;

    if (!trackers[key]) {
        trackers[key] = {
            timestamps: [],
            lastSeen: now,
            lastWarn: null,
            logged: false
        };
    }

    const tracker = trackers[key];

    tracker.timestamps = tracker.timestamps.filter(
        timestamp => now - timestamp < window
    );

    if (tracker.timestamps.length === 0) {
        tracker.logged = false;
    }

    tracker.timestamps.push(now);
    tracker.lastSeen = now;

    const count = tracker.timestamps.length;

    const shouldLog =
        count > config.log &&
        !tracker.logged;

    const shouldDelete =
        count > config.delete;

    const shouldWarn =
        count > config.warn &&
        (
            tracker.lastWarn === null ||
            now - tracker.lastWarn >= 30000
        );

    if (shouldLog) {
        tracker.logged = true;
    }

    if (shouldWarn) {
        tracker.lastWarn = now;
    }

    // Retain only enough messages to detect
    // the highest configured threshold.
    if (tracker.timestamps.length > config.warn + 1) {
        tracker.timestamps = tracker.timestamps.slice(
            -(config.warn + 1)
        );
    }

    return {
        count,
        log: shouldLog,
        delete: shouldDelete,
        warn: shouldWarn
    };
};

const cleanupSpam = function () {
    const now = Date.now();

    for (const key of Object.keys(trackers)) {
        if (now - trackers[key].lastSeen > 120000) {
            delete trackers[key];
        }
    }
};

setInterval(cleanupSpam, 60000).unref();

module.exports = {
    trackSpam,
    cleanupSpam
};