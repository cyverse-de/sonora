import { suspendedAgentAnalysis } from "./AnalysesMocks";

const pausedTimeLimit = {
    time_limit: "1765224000",
    paused: true,
    remaining_seconds: 2 * 60 * 60 + 15 * 60,
};

/**
 * Mocks the time-limit endpoint, reporting a paused limit for the suspended
 * agent analysis and the given time limit for every other analysis.
 */
export const mockTimeLimits = (mockAxios, timeLimit) =>
    mockAxios
        .onGet(new RegExp("/api/analyses/.*/time-limit"))
        .reply((config) => [
            200,
            config.url.includes(suspendedAgentAnalysis.id)
                ? pausedTimeLimit
                : { time_limit: timeLimit },
        ]);

/**
 * Mocks suspend and resume. The first suspend fails as if the analysis's
 * operator couldn't suspend analyses, and the first resume as if the
 * analysis had reached its time limit.
 */
export const mockSuspendResume = (mockAxios) => {
    mockAxios
        .onPost(/\/api\/vice\/analyses\/.*\/suspend/)
        .replyOnce(501, { message: "the operator can't suspend analyses" });
    mockAxios.onPost(/\/api\/vice\/analyses\/.*\/suspend/).reply((config) => {
        console.log("Suspend analysis", config.url);
        return [200, {}];
    });
    mockAxios
        .onPost(/\/api\/vice\/analyses\/.*\/resume/)
        .replyOnce(409, { message: "the analysis has reached its time limit" });
    mockAxios.onPost(/\/api\/vice\/analyses\/.*\/resume/).reply((config) => {
        console.log("Resume analysis", config.url);
        return [200, {}];
    });
};
