import analysisStatus from "components/models/analysisStatus";
import { isInteractiveToolType } from "components/models/ToolTypes";
import {
    allowAnalysesCancel,
    allowAnalysisResume,
    allowAnalysisSuspend,
    allowAnalysisTimeExtn,
    canOpenInteractive,
    getAnalysisContextLine,
    hasInteractiveUrls,
    isAnalysisPayload,
    isInteractive,
    updateRunningViceJobs,
} from "components/analyses/utils";
import { durationToCountdown } from "components/analyses/useAnalysisTimeLimitCountdown";
import { suspendResumeErrorKey } from "components/analyses/useSuspendResume";
import { formatDate } from "components/utils/DateFormatter";

const owner = "ipcdev";
const config = {};
const vice = (status, username = owner) => ({
    id: "a1",
    status,
    username,
    interactive_urls: ["https://a1.example.org"],
});
const batch = (status) => ({ id: "b1", status, username: owner });

describe("isInteractiveToolType", () => {
    test.each`
        type             | expected
        ${"interactive"} | ${true}
        ${"agent"}       | ${true}
        ${"executable"}  | ${false}
        ${"osg"}         | ${false}
        ${undefined}     | ${false}
    `("$type is interactive: $expected", ({ type, expected }) => {
        expect(isInteractiveToolType(type)).toBe(expected);
    });
});

describe("suspended analysis permissions", () => {
    const { RUNNING, SUSPENDED, COMPLETED, SUBMITTED } = analysisStatus;

    test.each`
        desc                              | analysis                      | suspend  | resume   | extend   | cancel
        ${"a running VICE analysis"}      | ${vice(RUNNING)}              | ${true}  | ${false} | ${true}  | ${true}
        ${"a suspended VICE analysis"}    | ${vice(SUSPENDED)}            | ${false} | ${true}  | ${true}  | ${true}
        ${"a submitted VICE analysis"}    | ${vice(SUBMITTED)}            | ${false} | ${false} | ${false} | ${true}
        ${"a completed VICE analysis"}    | ${vice(COMPLETED)}            | ${false} | ${false} | ${false} | ${false}
        ${"someone else's suspended one"} | ${vice(SUSPENDED, "someone")} | ${false} | ${false} | ${false} | ${false}
        ${"a running batch analysis"}     | ${batch(RUNNING)}             | ${false} | ${false} | ${false} | ${true}
    `(
        "$desc: suspend $suspend, resume $resume, extend $extend, cancel $cancel",
        ({ analysis, suspend, resume, extend, cancel }) => {
            expect(allowAnalysisSuspend(analysis, owner, config)).toBe(suspend);
            expect(allowAnalysisResume(analysis, owner, config)).toBe(resume);
            expect(allowAnalysisTimeExtn(analysis, owner, config)).toBe(extend);
            expect(allowAnalysesCancel([analysis], owner, config)).toBe(cancel);
        }
    );

    test.each`
        desc                           | analysis           | open
        ${"a running VICE analysis"}   | ${vice(RUNNING)}   | ${true}
        ${"a submitted VICE analysis"} | ${vice(SUBMITTED)} | ${true}
        ${"a suspended VICE analysis"} | ${vice(SUSPENDED)} | ${true}
        ${"a completed VICE analysis"} | ${vice(COMPLETED)} | ${false}
        ${"a running batch analysis"}  | ${batch(RUNNING)}  | ${false}
    `("$desc can be opened: $open", ({ analysis, open }) => {
        expect(canOpenInteractive(analysis)).toBe(open);
    });

    test("a suspended VICE analysis isn't treated as running but is still saved on termination", () => {
        const analysis = vice(SUSPENDED);
        expect(isInteractive(analysis)).toBe(false);
        expect(hasInteractiveUrls(analysis)).toBe(true);
    });
});

describe("updateRunningViceJobs", () => {
    const running = { id: "a1", analysisstatus: analysisStatus.RUNNING };
    const other = { id: "a2", analysisstatus: analysisStatus.RUNNING };

    test.each`
        desc                                 | list                | update                                                    | expected
        ${"a new running analysis is added"} | ${[other]}          | ${running}                                                | ${["a1", "a2"]}
        ${"a resume doesn't duplicate"}      | ${[running, other]} | ${running}                                                | ${["a1", "a2"]}
        ${"a suspension removes it"}         | ${[running, other]} | ${{ id: "a1", analysisstatus: analysisStatus.SUSPENDED }} | ${["a2"]}
        ${"a failure removes it"}            | ${[running]}        | ${{ id: "a1", analysisstatus: analysisStatus.FAILED }}    | ${[]}
        ${"an empty list is handled"}        | ${undefined}        | ${running}                                                | ${["a1"]}
    `("$desc", ({ list, update, expected }) => {
        expect(updateRunningViceJobs(list, update).map(({ id }) => id)).toEqual(
            expected
        );
    });
});

describe("durationToCountdown", () => {
    test.each`
        millis                   | expected
        ${2 * 3600 * 1000}       | ${"02:00"}
        ${(90 * 60 + 30) * 1000} | ${"01:30"}
        ${30 * 1000}             | ${null}
        ${0}                     | ${null}
        ${null}                  | ${null}
    `("$millis ms is $expected", ({ millis, expected }) => {
        expect(durationToCountdown(millis)).toBe(expected);
    });
});

describe("suspendResumeErrorKey", () => {
    const error = (status) => ({ response: { status } });

    test.each`
        action       | err           | expected
        ${"suspend"} | ${error(501)} | ${"suspendNotSupported"}
        ${"resume"}  | ${error(501)} | ${"suspendNotSupported"}
        ${"resume"}  | ${error(409)} | ${"resumeTimeLimitReached"}
        ${"suspend"} | ${error(409)} | ${"suspendError"}
        ${"suspend"} | ${error(500)} | ${"suspendError"}
        ${"resume"}  | ${{}}         | ${"resumeError"}
    `(
        "$action failing with $err.response.status",
        ({ action, err, expected }) => {
            expect(suspendResumeErrorKey(action, err)).toBe(expected);
        }
    );
});

describe("isAnalysisPayload", () => {
    test.each`
        desc                                  | payload                                                                     | expected
        ${"a status change"}                  | ${{ id: "a1", name: "jupyter", status: "Running" }}                         | ${true}
        ${"a time limit warning"}             | ${{ analysisid: "a1", analysisname: "jupyter", analysisstatus: "Running" }} | ${false}
        ${"a payload without a status"}       | ${{ id: "a1" }}                                                             | ${false}
        ${"a notification without a payload"} | ${undefined}                                                                | ${false}
    `("$desc: $expected", ({ payload, expected }) => {
        expect(isAnalysisPayload(payload)).toBe(expected);
    });
});

describe("getAnalysisContextLine", () => {
    const { RUNNING, SUSPENDED, SUBMITTED, COMPLETED, FAILED } = analysisStatus;
    const ended = "1796834616976";
    const withApp = (analysis) => ({ ...analysis, app_name: "Word Count" });
    const app = { key: "analysisApp", values: { name: "Word Count" } };
    const past = Date.now() - 60 * 1000;
    const future = Date.now() + 60 * 60 * 1000;
    const reached = { key: "timeLimitReached", values: {} };
    const endedLine = {
        key: "analysisEnded",
        values: { date: formatDate(ended) },
    };

    test.each`
        desc                                          | analysis                                            | countdown  | paused   | limit        | expected
        ${"a running VICE analysis"}                  | ${vice(RUNNING)}                                    | ${"23:32"} | ${false} | ${future}    | ${{ key: "timeLimitCountdown", values: { timeLimitCountdown: "23:32" } }}
        ${"a suspended VICE analysis"}                | ${vice(SUSPENDED)}                                  | ${"23:32"} | ${true}  | ${future}    | ${{ key: "timeLimitPausedCountdown", values: { timeLimitCountdown: "23:32" } }}
        ${"a VICE analysis whose limit is loading"}   | ${withApp(vice(RUNNING))}                           | ${""}      | ${false} | ${undefined} | ${null}
        ${"a suspended VICE analysis past its limit"} | ${withApp(vice(SUSPENDED))}                         | ${""}      | ${false} | ${past}      | ${reached}
        ${"a running VICE analysis past its limit"}   | ${withApp(vice(RUNNING))}                           | ${""}      | ${false} | ${past}      | ${reached}
        ${"a paused VICE analysis with no countdown"} | ${withApp(vice(SUSPENDED))}                         | ${""}      | ${true}  | ${past}      | ${null}
        ${"a completed VICE analysis"}                | ${withApp({ ...vice(COMPLETED), enddate: ended })}  | ${""}      | ${false} | ${past}      | ${endedLine}
        ${"a completed batch analysis"}               | ${withApp({ ...batch(COMPLETED), enddate: ended })} | ${""}      | ${false} | ${undefined} | ${endedLine}
        ${"a failed analysis with no end date"}       | ${withApp({ ...batch(FAILED), enddate: "0" })}      | ${""}      | ${false} | ${undefined} | ${app}
        ${"a running batch analysis"}                 | ${withApp(batch(RUNNING))}                          | ${""}      | ${false} | ${undefined} | ${app}
        ${"a submitted batch analysis"}               | ${withApp(batch(SUBMITTED))}                        | ${""}      | ${false} | ${undefined} | ${app}
        ${"an analysis without an app name"}          | ${batch(RUNNING)}                                   | ${""}      | ${false} | ${undefined} | ${null}
    `("$desc", ({ analysis, countdown, paused, limit, expected }) => {
        expect(
            getAnalysisContextLine(analysis, countdown, paused, limit)
        ).toEqual(expected);
    });
});
