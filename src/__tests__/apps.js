import React from "react";
import { render } from "@testing-library/react";

import { AppsTableViewTest } from "../../stories/apps/TableView.stories";
import { mockAxios } from "../../stories/axiosMock";
import { NormalListing } from "../../stories/apps/Listing.stories";
import { I18nProviderWrapper } from "__mocks__/i18nProviderWrapper";
import { UserProfileProvider } from "contexts/userProfile";
import { ConfigProvider } from "contexts/config";
import { RQWrapper } from "../__mocks__/RQWrapper";
import { BagInfoProvider } from "../contexts/bagInfo";

beforeEach(() => {
    mockAxios.reset();
});

afterEach(() => {
    mockAxios.reset();
});

test("App Table view renders", () => {
    const { unmount } = render(
        <RQWrapper>
            <I18nProviderWrapper>
                <UserProfileProvider>
                    <ConfigProvider>
                        <AppsTableViewTest />
                    </ConfigProvider>
                </UserProfileProvider>
            </I18nProviderWrapper>
        </RQWrapper>
    );
    unmount();
});

test("App Listing view", () => {
    const { unmount } = render(
        <RQWrapper>
            <I18nProviderWrapper>
                <ConfigProvider>
                    <BagInfoProvider>
                        <NormalListing />
                    </BagInfoProvider>
                </ConfigProvider>
            </I18nProviderWrapper>
        </RQWrapper>
    );
    unmount();
});
