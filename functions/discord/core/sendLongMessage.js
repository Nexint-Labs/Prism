const sendLongMessage = async function (channel, text, replyTo = null) {
    const maxLength = 2000;
    const splitText = text.split('\n');

    let msg = '';
    let insideCodeBlock = false;
    let language = '';
    let firstChunk = true;

    async function sendChunk() {
        if (!msg.trim()) return;

        let actualMsg = msg;

        if (insideCodeBlock) {
            actualMsg += '\n```';
        }

        const payload = {
            content: actualMsg,
            allowedMentions: {
                parse: [],
                repliedUser: false
            }
        };

        if (firstChunk && replyTo) {
            await replyTo.reply(payload);
        } else {
            await channel.send(payload);
        }

        firstChunk = false;
        msg = '';

        if (insideCodeBlock) {
            msg = '```' + language + '\n';
        }
    }

    for (let chunk of splitText) {
        const fence = chunk.match(/^\s*```([^`]*)$/);

        // Handle Markdown code fences
        if (fence) {
            const nextLength = msg.length + chunk.length + 1;

            if (nextLength > maxLength - 4) {
                await sendChunk();
            }

            if (insideCodeBlock) {
                insideCodeBlock = false;
                language = '';
            } else {
                insideCodeBlock = true;
                language = fence[1].trim().slice(0, 100);
                chunk = '```' + language;
            }

            msg += (msg ? '\n' : '') + chunk;
            continue;
        }

        // Handle lines that exceed the character limit
        while (chunk.length > 0) {
            const separator = msg && !msg.endsWith('\n') ? '\n' : '';
            const reserved = insideCodeBlock ? 4 : 0;
            const available = maxLength - msg.length
                - separator.length - reserved;

            if (available <= 0) {
                await sendChunk();
                continue;
            }

            if (chunk.length <= available) {
                msg += separator + chunk;
                chunk = '';
            } else {
                let split = chunk.lastIndexOf(' ', available);

                if (split <= 0) {
                    split = available;
                }

                // Avoid splitting UTF-16 surrogate pairs
                if (/[\uD800-\uDBFF]/.test(chunk[split - 1])) {
                    split--;
                }

                if (split <= 0) {
                    await sendChunk();
                    continue;
                }

                msg += separator + chunk.slice(0, split);
                chunk = chunk.slice(split);

                await sendChunk();
            }
        }

        // Preserve empty lines
        if (chunk === '' && splitText.length > 0) {
            // Non-empty lines receive their separator
            // when the next line is appended.
        }
    }

    // Send the remaining message
    await sendChunk();
}

module.exports = { sendLongMessage };