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
