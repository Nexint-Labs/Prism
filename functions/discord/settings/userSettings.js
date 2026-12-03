const {
    queryAPI,
    requestAPI,
    delAPI
} = require("#functions/discord/api/fetch");

const getSettingsDefinitions = async function () {
    return await queryAPI("/settings/definitions", {});
};

const getUserSettings = async function (userId) {
    return await queryAPI("/settings/user", {
        userId
    });
};

const setUserSettings = async function (userId, settings) {
    return await requestAPI("/settings/user", {
        userId,
        settings
    }, "PATCH");
};

const delUserSettings = async function (userId) {
    return await delAPI("/settings/user", {
        userId
    });
};

module.exports = {
    getSettingsDefinitions,
    getUserSettings,
    setUserSettings,
    delUserSettings
};