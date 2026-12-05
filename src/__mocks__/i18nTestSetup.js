/**
 * The jest setup for i18n in jsdom tests. See src/__tests__/setup.js.
 */
import fs from "fs";
import path from "path";

import i18next from "i18next";

import missingI18nKeys from "__mocks__/i18nMissingKeys";

const localesDir = path.resolve(__dirname, "../../public/static/locales");
const localeNamespaces = fs
    .readdirSync(path.join(localesDir, "en"))
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.basename(file, ".json"));

// The jsdom environment has no `fetch` and no server for the locale files, so
// i18next-http-backend cannot load translations. This `fetch` reads the
// locale files from the disk.
if (typeof global.fetch === "undefined") {
    global.fetch = async (url) => {
        const match = String(url).match(
            /^\/static\/locales\/([^/]+)\/([^/]+)\.json$/
        );

        if (!match) {
            throw new Error(`fetch is not available in jsdom tests: ${url}`);
        }

        const file = path.join(localesDir, match[1], `${match[2]}.json`);

        if (!fs.existsSync(file)) {
            return {
                ok: false,
                status: 404,
                statusText: `Not Found: ${url}`,
                text: async () => "",
            };
        }

        return {
            ok: true,
            status: 200,
            text: async () => fs.readFileSync(file, "utf8"),
        };
    };
}

i18next.on("missingKey", (lngs, namespace, key) => {
    missingI18nKeys.add(`${namespace}:${key}`);
});

// Load all namespaces before the tests render components. Then components
// do not suspend while translations load, and render their translated text.
beforeAll(async () => {
    if (!i18next.isInitialized && !i18next.isInitializing) {
        return;
    }

    // `loadNamespaces` does nothing before init sets the language.
    if (!i18next.isInitialized) {
        await new Promise((resolve) => i18next.on("initialized", resolve));
    }

    await i18next.loadNamespaces(localeNamespaces);
});

afterEach(async () => {
    // Timers that a test starts, such as react-query notifications, can
    // request keys after the test ends. Let them run first, so that this test
    // fails, not the next test. Jest stops a file before the timers of its
    // last test run, so without this wait nothing reports those keys.
    await new Promise((resolve) => setTimeout(resolve, 0));

    if (missingI18nKeys.size > 0) {
        const keys = [...missingI18nKeys].sort();

        missingI18nKeys.clear();

        throw new Error(`Missing i18n keys:\n    ${keys.join("\n    ")}`);
    }
});
