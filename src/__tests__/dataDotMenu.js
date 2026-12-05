import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import DataDotMenu from "components/data/toolbar/DataDotMenu";
import ResourceTypes from "components/models/ResourceTypes";

import { EmotionCacheProvider } from "__mocks__/EmotionCacheProvider";
import { I18nProviderWrapper } from "__mocks__/i18nProviderWrapper";
import { RQWrapper } from "__mocks__/RQWrapper";
import { ConfigProvider } from "contexts/config";

import { ThemeProvider } from "@mui/material/styles";
import theme from "components/theme/default";

import { mockAxios } from "../../stories/axiosMock";
import { fileTypesResp } from "../../stories/data/DataMocks";

beforeEach(() => {
    mockAxios.onGet(/\/api\/filetypes\/type-list/).reply(200, fileTypesResp);
});

afterEach(() => {
    mockAxios.reset();
});

const TestProviderWrapper = ({ children }) => (
    <RQWrapper>
        <I18nProviderWrapper>
            <EmotionCacheProvider>
                <ThemeProvider theme={theme}>
                    <ConfigProvider>{children}</ConfigProvider>
                </ThemeProvider>
            </EmotionCacheProvider>
        </I18nProviderWrapper>
    </RQWrapper>
);

const folder = {
    id: "folder-id",
    path: "/cyverse/home/wregglej/grr",
    type: ResourceTypes.FOLDER,
    permission: "own",
};

// Moving or deleting the selected item out of the folder being viewed leaves
// its ID in `selected` while the refreshed listing no longer resolves it, so
// `selected` can be longer than the resources it maps to.
const cases = [
    { name: "an empty selection", selected: [], resources: [] },
    { name: "a selected folder", selected: [folder.id], resources: [folder] },
    {
        name: "a selection that is no longer listed",
        selected: [folder.id],
        resources: [],
    },
    {
        name: "more selected IDs than resolved resources",
        selected: [folder.id, "also-gone"],
        resources: [folder],
    },
];

test.each(cases)(
    "DataDotMenu renders with $name",
    ({ selected, resources }) => {
        render(
            <TestProviderWrapper>
                <DataDotMenu
                    baseId="data.toolbar"
                    selected={selected}
                    getSelectedResources={() => resources}
                    uploadEnabled={true}
                    sharingEnabled={true}
                    bagEnabled={true}
                    planCanShare={true}
                    detailsEnabled={selected.length === 1}
                />
            </TestProviderWrapper>
        );

        // The closed menu does not render its items, so open it to check the
        // i18n keys of the items too.
        fireEvent.click(screen.getByRole("button", { name: "More Actions" }));

        expect(screen.getAllByRole("menuitem").length).toBeGreaterThan(0);
    }
);
