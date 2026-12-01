const { User, MessageFlags } = require("discord.js");
const { notify } = require("#preload/db/funDBs");
const { createContainer, createAdvancedContainer } = require('#functions/discord/container/container');
const { assertString } = require("#functions/discord/core/assert");

/**
 * DMNotify lol
 * @param {User} user
 * @param {Array<String>} description
 * @param {{desc: String, url: String}} [thumbnail = null]
 * @param {Boolean} override
 * @returns
 */
const dmNotify = async function (user, description, thumbnail = null, override) {
    if (override) {
        const container = await createContainer(
            "Urgent Notification!",
            description,
            "warn",
            thumbnail,
            {
                checkNotif: false,
                advert: false
            }
        )
        try {
            await user.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
            });
            return 0;
        } catch (error) {
            return error;
        }
    }

    const container = await createContainer(
        "Notification!",
        description,
        "default",
        thumbnail,
        {
            checkNotif: false,
            advert: false
        }
    )
    try {
        const rowCount = await notify.findOne({ where: { userId: user.id } })
        if (rowCount === null && !user.bot) {
            await user.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
            });
        }
        return 0;
    } catch (error) {
        return error;
    }
}

const dmGifNotify = async function (user, description, url, shortURL, anime = null, provider = 'klipy') {

    assertString(url, "GIF Original URL");
    assertString(shortURL, "GIF Media URL");
    const components = [];
    components.push({
        type: "text",
        content: `### Notification!`
    })
    if (description) {
        components.push(
            {
                type: "text",
                content: description
            },
            {
                type: "separator",
                divider: true,
                spacing: 1
            })
    }
    components.push(
        {
            type: "image",
            url: shortURL
        },
    )
    components.push(
        {
            type: "separator",
            divider: true,
            spacing: 1
        },
    )
    let footer;

    if (provider === 'nexapi') {
        footer = `-# [View original GIF](${url})`;
    } else if (provider === 'klipy') {
        footer = `-# Powered by [KLIPY](https://klipy.com) | [View original GIF](${url})`;
    } else {
        footer = `-# Powered by [nekos.best](https://nekos.best) | [View original GIF](${url})`;

        if (anime) {
            footer += ` | Anime: ${anime}`;
        }
    }

    components.push({
        type: "text",
        content: footer
    })
    const container = await createAdvancedContainer({
        color: "default",
        components: components,
        advert: provider === 'klipy',
        copyright: provider === 'klipy'
    })
    try {
        const rowCount = await notify.findOne({ where: { userId: user.id } })
        if (rowCount === null && !user.bot) {
            await user.send({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
            });
        }
        return 0;
    } catch (error) {
        return error;
    }
}

module.exports = {
    dmNotify,
    dmGifNotify
};