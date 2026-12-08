/**
 * A wrapper component to provide i18n capabilities to jest tests.
 * Storybook uses .storybook/i18nProviderWrapper.js.
 */
import fs from "fs";
import path from "path";

import React from "react";

import I18NextClient from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";

import missingI18nKeys from "__mocks__/i18nMissingKeys";

import nextI18NextConfig from "../../next-i18next.config";

const localesDir = path.resolve(__dirname, "../../public/static/locales");
const resources = {};

for (const lngDir of fs.readdirSync(localesDir, { withFileTypes: true })) {
    if (!lngDir.isDirectory()) {
        continue;
    }

    const lng = lngDir.name;
    const files = fs
        .readdirSync(path.join(localesDir, lng))
        .filter((file) => file.endsWith(".json"));

    resources[lng] = {};

    for (const file of files) {
        resources[lng][path.basename(file, ".json")] = JSON.parse(
            fs.readFileSync(path.join(localesDir, lng, file), "utf8")
        );
    }
}

// With `resources`, init loads all translations immediately, so components
// do not suspend while translations load.
// eslint-disable-next-line react-hooks/rules-of-hooks -- I18NextClient.use() is an i18next chain call, not a React hook
I18NextClient.use(initReactI18next).init({
    ...nextI18NextConfig,
    lng: nextI18NextConfig.i18n.defaultLocale,
    resources,
    debug: false,
    // By default, next-i18next disables `escapeValue`.
    interpolation: { escapeValue: false },
    // i18next calls `missingKeyHandler` only when `saveMissing` is on.
    // i18nTestSetup.js fails a test that has missing keys.
    saveMissing: true,
    missingKeyHandler: (languages, namespace, key) =>
        missingI18nKeys.add(`${namespace}:${key}`),
});

export function I18nProviderWrapper({ children }) {
    return <I18nextProvider i18n={I18NextClient}>{children}</I18nextProvider>;
}
