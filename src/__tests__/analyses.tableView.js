import React from "react";

import { render, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";

import { mockAxios } from "../../stories/axiosMock";
import {
    runningVICEAnalysis,
    suspendedAgentAnalysis,
} from "../../stories/analyses/AnalysesMocks";
import { ConfigProvider } from "contexts/config";
import { EmotionCacheProvider } from "__mocks__/EmotionCacheProvider";
import { RQWrapper } from "../__mocks__/RQWrapper";
import theme from "components/theme/default";
import TableView from "components/analyses/listing/TableView";
import ids from "components/analyses/ids";
import buildID from "components/utils/DebugIDUtil";

const username = "ipcdev";
const running = { ...runningVICEAnalysis, username };
const suspended = { ...suspendedAgentAnalysis, username };
const listing = { analyses: [running, suspended], total: 2 };

const baseId = "analysesTable";
const tableId = buildID(baseId, ids.LISTING_TABLE);
const actionId = (analysis, ...parts) =>
    buildID(
        buildID(tableId, analysis.id) + ids.ANALYSIS_ACTIONS_CELL,
        ...parts
    );
const suspendBtnId = actionId(running, ids.ICONS.SUSPEND, ids.BUTTON);
const terminateBtnId = actionId(running, ids.TERMINATE_BTN, ids.BUTTON);
const resumeBtnId = actionId(suspended, ids.ICONS.RESUME, ids.BUTTON);

const renderTable = (props) =>
    render(
        <RQWrapper>
            <ConfigProvider>
                <EmotionCacheProvider>
                    <ThemeProvider theme={theme}>
                        <TableView
                            listing={listing}
                            username={username}
                            baseId={baseId}
                            order="desc"
                            orderBy="startdate"
                            selected={[]}
                            handleClick={() => {}}
                            handleSuspendClick={() => {}}
                            handleResumeClick={() => {}}
                            handleTerminateSelected={() => {}}
                            {...props}
                        />
                    </ThemeProvider>
                </EmotionCacheProvider>
            </ConfigProvider>
        </RQWrapper>
    );

beforeEach(() => {
    mockAxios.reset();
    mockAxios.onGet(/\/api\/analyses\/.*\/time-limit/).reply(200, {});
});

afterEach(() => {
    mockAxios.reset();
});

describe("analyses table while requests are in flight", () => {
    test.each`
        desc                                         | props                                                           | rowsShown | progressShown | runningDisabled | suspendedDisabled
        ${"first load shows placeholders"}           | ${{ loading: true }}                                            | ${false}  | ${false}      | ${null}         | ${null}
        ${"idle"}                                    | ${{}}                                                           | ${true}   | ${false}      | ${false}        | ${false}
        ${"a refetch keeps the rows"}                | ${{ refreshing: true }}                                         | ${true}   | ${true}       | ${false}        | ${false}
        ${"an action disables only its own buttons"} | ${{ refreshing: true, pendingIds: [running.id] }}               | ${true}   | ${true}       | ${true}         | ${false}
        ${"actions on both rows disable both"}       | ${{ refreshing: true, pendingIds: [running.id, suspended.id] }} | ${true}   | ${true}       | ${true}         | ${true}
    `(
        "$desc",
        async ({
            props,
            rowsShown,
            progressShown,
            runningDisabled,
            suspendedDisabled,
        }) => {
            const { unmount } = renderTable(props);
            const progressId = buildID(tableId, ids.LOADING);
            await waitFor(() =>
                expect(document.getElementById(progressId)).not.toBeNull()
            );

            expect(!!document.getElementById(suspendBtnId)).toBe(rowsShown);
            expect(
                window.getComputedStyle(document.getElementById(progressId))
                    .visibility
            ).toBe(progressShown ? "visible" : "hidden");

            if (rowsShown) {
                expect(document.getElementById(suspendBtnId).disabled).toBe(
                    runningDisabled
                );
                expect(document.getElementById(terminateBtnId).disabled).toBe(
                    runningDisabled
                );
                expect(document.getElementById(resumeBtnId).disabled).toBe(
                    suspendedDisabled
                );
            }

            unmount();
        }
    );
});
