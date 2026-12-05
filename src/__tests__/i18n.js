import fs from "fs";
import path from "path";

import React from "react";
import { render, screen } from "@testing-library/react";

import { I18nProviderWrapper } from "__mocks__/i18nProviderWrapper";
import missingI18nKeys from "__mocks__/i18nMissingKeys";
import { Trans, useTranslation } from "i18n";

function Translated({ ns, i18nKey, options }) {
    const { t } = useTranslation(ns);

    return <span data-testid="translated">{t(i18nKey, options)}</span>;
}

const renderTranslated = (props) =>
    render(
        <I18nProviderWrapper>
            <Translated {...props} />
        </I18nProviderWrapper>
    );

test("Translations load from the locale files", () => {
    renderTranslated({ ns: "apps", i18nKey: "manageTools" });

    expect(screen.getByTestId("translated")).toHaveTextContent("Manage Tools");
});

test("Keys with a namespace prefix use that namespace", () => {
    renderTranslated({ ns: "apps", i18nKey: "collections:featureName" });

    expect(screen.getByTestId("translated")).toHaveTextContent("Collection");
});

test("Interpolation", () => {
    renderTranslated({
        ns: "common",
        i18nKey: "dePageTitle",
        options: { title: "Apps" },
    });

    expect(screen.getByTestId("translated")).toHaveTextContent(
        "Apps - Discovery Environment"
    );
});

test("Nesting", () => {
    renderTranslated({ ns: "collections", i18nKey: "collectionAdmins" });

    expect(screen.getByTestId("translated")).toHaveTextContent(
        "Collection Admins"
    );
});

test.each([
    {
        ns: "analyses",
        i18nKey: "analysisCancelError",
        options: { count: 1 },
        expected: "Unable to stop execution of analysis. Please try again.",
    },
    {
        ns: "analyses",
        i18nKey: "analysisCancelError",
        options: { count: 2 },
        expected: "1 or more analyses could not be stopped. Please try again.",
    },
    {
        ns: "data",
        i18nKey: "uploadFailed",
        options: { count: 1 },
        expected: "1 file failed to upload",
    },
    {
        ns: "data",
        i18nKey: "uploadFailed",
        options: { count: 3 },
        expected: "3 files failed to upload",
    },
    {
        ns: "data",
        i18nKey: "selectionSuggestion",
        options: { context: "file", count: 1 },
        expected: "Select a file",
    },
    {
        ns: "data",
        i18nKey: "selectionSuggestion",
        options: { context: "file", count: 0 },
        expected: "Select files",
    },
    {
        ns: "data",
        i18nKey: "selectionSuggestion",
        options: { context: "any", count: 1 },
        expected: "Select a resource",
    },
    {
        ns: "data",
        i18nKey: "selectionSuggestion",
        options: { context: "any", count: 0 },
        expected: "Select resources",
    },
    {
        ns: "collections",
        i18nKey: "allCollections",
        options: {},
        expected: "All Collections",
    },
])("Plurals: $ns:$i18nKey with $options", ({ expected, ...props }) => {
    renderTranslated(props);

    expect(screen.getByTestId("translated").textContent).toBe(expected);
});

test("Locale files do not use the i18next v3 `_plural` key suffix", () => {
    // i18next v21+ does not use `_plural` keys, and does not report them.
    const localesDir = path.resolve(__dirname, "../../public/static/locales");
    const pluralKeys = [];
    const languages = fs
        .readdirSync(localesDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);

    for (const lng of languages) {
        const lngDir = path.join(localesDir, lng);
        const files = fs
            .readdirSync(lngDir)
            .filter((file) => file.endsWith(".json"));

        for (const file of files) {
            const translations = JSON.parse(
                fs.readFileSync(path.join(lngDir, file), "utf8")
            );

            for (const key of Object.keys(translations)) {
                if (key.endsWith("_plural")) {
                    pluralKeys.push(`${lng}/${file}: ${key}`);
                }
            }
        }
    }

    expect(pluralKeys).toEqual([]);
});

function TransComponents() {
    const { t } = useTranslation("dashboard");

    return (
        <Trans
            t={t}
            i18nKey="analysisOrigination"
            values={{ status: "Completed", date: "2026-01-02" }}
            components={{
                status: <span data-testid="status" />,
                bold: <b />,
            }}
        />
    );
}

test("Trans with named components", () => {
    render(
        <I18nProviderWrapper>
            <TransComponents />
        </I18nProviderWrapper>
    );

    const status = screen.getByTestId("status");

    expect(status).toHaveTextContent("Completed");
    expect(status.querySelector("b")).toHaveTextContent("Completed");
    expect(status.parentElement).toHaveTextContent("Completed - 2026-01-02");
});

test("Missing keys are reported", () => {
    renderTranslated({ ns: "apps", i18nKey: "noSuchKeyForThisTest" });

    expect(missingI18nKeys).toContain("apps:noSuchKeyForThisTest");

    // Clear the expected missing key, so that the setup `afterEach` passes.
    missingI18nKeys.clear();
});
