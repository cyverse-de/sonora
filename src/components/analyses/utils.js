import analysisStatus from "../models/analysisStatus";
import constants from "../../constants";
import NavigationConstants from "common/NavigationConstants";
import { getUserName } from "components/utils/getUserName";
import { formatDate } from "components/utils/DateFormatter";

/**
 * Get the user who ran this analysis
 * @param {object} analysis
 * @param {object} config
 * @returns {boolean}
 */
const getAnalysisUser = (analysis, config) => {
    if (!analysis) {
        return null;
    }
    return getUserName(analysis.username, config);
};

/**
 * Check if the analysis is a VICE or agent analysis, whatever its status.
 * @param {object} analysis
 * @returns {boolean}
 */
const hasInteractiveUrls = (analysis) => analysis?.interactive_urls?.length > 0;

/**
 * Check if the analysis of type VICE
 * @param {object} analysis
 * @returns {boolean}
 */
const isInteractive = (analysis) => {
    if (!analysis) {
        return false;
    }
    const status = analysis.status;
    const interactiveUrls = analysis.interactive_urls;
    return (
        (status === analysisStatus.SUBMITTED ||
            status === analysisStatus.RUNNING) &&
        interactiveUrls?.length > 0
    );
};

/**
 * Check if the analysis of type VICE
 * @param {object} analysis
 * @returns {boolean}
 */
const isInteractiveRunning = (analysis) => {
    if (!analysis) {
        return false;
    }

    return (
        analysis.interactive_urls?.length > 0 &&
        analysis.status === analysisStatus.RUNNING
    );
};

/**
 * Check if the analysis is a suspended VICE analysis, which can be resumed.
 * @param {object} analysis
 * @returns {boolean}
 */
const isInteractiveSuspended = (analysis) =>
    hasInteractiveUrls(analysis) &&
    analysis.status === analysisStatus.SUSPENDED;

/**
 * Check if the analysis's URL can be opened. Opening a suspended analysis
 * resumes it.
 * @param {object} analysis
 * @returns {boolean}
 */
const canOpenInteractive = (analysis) =>
    isInteractive(analysis) || isInteractiveSuspended(analysis);

/**
 * Check if the user can extend the time limit
 * @param {object} analysis
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean}
 */
const allowAnalysisTimeExtn = (analysis, currentUser, config) => {
    return (
        (isInteractiveRunning(analysis) || isInteractiveSuspended(analysis)) &&
        currentUser === getAnalysisUser(analysis, config)
    );
};

/**
 * Check if the user can suspend the analysis. Whether its operator can
 * suspend analyses is only known when the request is made.
 * @param {object} analysis
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean}
 */
const allowAnalysisSuspend = (analysis, currentUser, config) =>
    isInteractiveRunning(analysis) &&
    currentUser === getAnalysisUser(analysis, config);

/**
 * Check if the user can resume the analysis.
 * @param {object} analysis
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean}
 */
const allowAnalysisResume = (analysis, currentUser, config) =>
    isInteractiveSuspended(analysis) &&
    currentUser === getAnalysisUser(analysis, config);

/**
 * Check if the analysis is Batch
 * @param {object} analysis
 * @returns {boolean}
 */
const isBatchAnalysis = (analysis) => {
    return analysis?.batch;
};

/**
 * Checks if the user can cancel all of the given analyses.
 *
 * @param {array} analyses
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean} false if any analysis does not belong to the current user
 *  or is not in the running, suspended, idle, or submitted status.
 */
const allowAnalysesCancel = (analyses, currentUser, config) => {
    return (
        analyses &&
        analyses.length > 0 &&
        !analyses.find(
            (analysis) =>
                currentUser !== getAnalysisUser(analysis, config) ||
                (analysis?.status !== analysisStatus.RUNNING &&
                    analysis?.status !== analysisStatus.SUSPENDED &&
                    analysis?.status !== analysisStatus.IDLE &&
                    analysis?.status !== analysisStatus.SUBMITTED)
        )
    );
};

/**
 * Checks if the user can delete all the given analyses.
 *
 * @param {array} analyses
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean} false if any analysis does not belong to the current user
 */
const allowAnalysesDelete = (analyses, currentUser, config) =>
    analyses &&
    analyses.length > 0 &&
    !analyses.find(
        (analysis) => currentUser !== getAnalysisUser(analysis, config)
    );

/**
 * Check if selected analyses can be relaunched
 * @param {array} selectedAnalyses
 * @returns {boolean}
 */
const allowAnalysesRelaunch = (selectedAnalyses) => {
    if (!selectedAnalyses || selectedAnalyses.length === 0) {
        return false;
    }

    const filteredAnalyses = selectedAnalyses?.filter(
        (analysis) => analysis?.app_disabled === true
    );

    return filteredAnalyses.length === 0;
};

/**
 * Checks if the user can rename or update comments for the given analysis.
 *
 * @param {array} analysis
 * @param {string} currentUser
 * @param {object} config
 * @returns {boolean} true if the analysis belongs to the current user
 */
const allowAnalysisEdit = (analysis, currentUser, config) =>
    currentUser === getAnalysisUser(analysis, config);

/**
 * Builds `href` and `as` paths for use in an analysis details next/link
 *
 * @param {string} analysisId - analysis ID
 *
 * @return {array} [href, as] to be used in next/link
 */
const getAnalysisDetailsLinkRefs = (analysisId) => {
    const href = `/${NavigationConstants.ANALYSES}/[analysisId]`;
    const as = `/${NavigationConstants.ANALYSES}/${analysisId}`;

    return [href, as];
};

/**
 * Builds a path to the Analysis Relaunch page for the given analysis ID.
 *
 * @param {string} analysisId The analysis ID.
 */
const getAnalysisRelaunchPage = (analysisId) =>
    `/${NavigationConstants.ANALYSES}/${analysisId}/relaunch`;

/**
 *
 * @param {string} order The analyses listing sort order, asc or desc.
 * @param {string} orderBy The analyses listing sort field.
 * @param {string} page The analyses listing page.
 * @param {string} rowsPerPage The analyses listing page size.
 * @param {string} permFilter The permission filter used to filter the analyses listing
 * @param {string} appTypeFilter The app type filter used to filter the analyses listing
 */

const getListingPath = (
    order,
    orderBy,
    page,
    rowsPerPage,
    permFilter,
    appTypeFilter,
    idFilter
) => {
    return {
        pathname: `/${NavigationConstants.ANALYSES}`,
        query: {
            selectedOrder: order,
            selectedOrderBy: orderBy,
            selectedPage: page,
            selectedRowsPerPage: rowsPerPage,
            selectedPermFilter: permFilter,
            selectedTypeFilter: appTypeFilter,
            selectedIdFilter: idFilter,
        },
    };
};

/**
 * Open a new tab / window with VICE access url is clicked
 * @param {*} url
 */
const openInteractiveUrl = (url) => {
    window.open(url, "_blank");
};

/**
 * A custom hook to get `href` and `as` for using with analysis relaunch next/link
 *
 * @param {object} analysis - selected analysis for relaunch
 *
 * @return {array} href and as to be used in next/link
 */
const useRelaunchLink = (analysis) => {
    const href = `/${NavigationConstants.ANALYSES}/[analysisId]/relaunch`;
    const as = `/${NavigationConstants.ANALYSES}/${analysis?.id}/relaunch`;
    return [href, as];
};

const useGotoOutputFolderLink = (resultfolderid) => {
    const href = `/${NavigationConstants.DATA}/${constants.DATA_STORE_STORAGE_ID}/[...pathItems]`;
    const as = `/${NavigationConstants.DATA}/${constants.DATA_STORE_STORAGE_ID}${resultfolderid}`;
    return [href, as];
};

const canShare = (selectedAnalyses) => {
    return (
        selectedAnalyses &&
        selectedAnalyses.length > 0 &&
        !selectedAnalyses.find((analysis) => !analysis?.can_share)
    );
};

const ANALYSIS_TERMINAL_STATES = [
    analysisStatus.CANCELED,
    analysisStatus.COMPLETED,
    analysisStatus.FAILED,
    analysisStatus.REMOVED,
];

/**
 * Checks if the analysis is in one of the terminal states
 * @param {object} analysis
 * @returns {boolean}
 */
const isTerminated = (analysis) => {
    const status = analysis?.status || analysis?.analysisstatus;
    return ANALYSIS_TERMINAL_STATES.includes(status);
};

/**
 * Applies a VICE analysis status notification to the list of running VICE
 * analyses. Only running analyses can be opened, so anything else, including
 * a suspension, takes the analysis off the list; resuming puts it back once.
 * @param {array} runningViceJobs
 * @param {object} analysis - The notification payload.
 * @returns {array} The updated list.
 */
const updateRunningViceJobs = (runningViceJobs, analysis) => {
    const others = (runningViceJobs || []).filter(
        (running) => running.id !== analysis.id
    );
    return analysis.analysisstatus === analysisStatus.RUNNING
        ? [analysis, ...others]
        : others;
};

/**
 * Picks the line under an analysis's status on its page, so every analysis
 * shows three lines: its time remaining while it has a time limit, that the
 * limit was reached once it's past it, when it ended once it has, and
 * otherwise its app.
 * @param {object} analysis
 * @param {string} timeLimitCountdown - Empty until the time limit loads, and
 *  once it has passed.
 * @param {boolean} timeLimitPaused
 * @param {number} timeLimit - The planned end in milliseconds, once loaded.
 * @returns {object|null} An analyses i18n key and its values, or null while
 *  an interactive analysis's time limit loads.
 */
const getAnalysisContextLine = (
    analysis,
    timeLimitCountdown,
    timeLimitPaused,
    timeLimit
) => {
    if (timeLimitCountdown) {
        return {
            key: timeLimitPaused
                ? "timeLimitPausedCountdown"
                : "timeLimitCountdown",
            values: { timeLimitCountdown },
        };
    }
    if (isTerminated(analysis) && parseInt(analysis.enddate, 10) > 0) {
        return {
            key: "analysisEnded",
            values: { date: formatDate(analysis.enddate) },
        };
    }
    if (canOpenInteractive(analysis)) {
        return !timeLimitPaused && timeLimit > 0 && timeLimit <= Date.now()
            ? { key: "timeLimitReached", values: {} }
            : null;
    }
    return analysis?.app_name
        ? { key: "analysisApp", values: { name: analysis.app_name } }
        : null;
};

/**
 * Check if an analysis notification's payload is a whole analysis, as status
 * changes send. Other analysis notifications, such as time limit warnings,
 * only identify the analysis.
 * @param {object} payload - The notification payload.
 * @returns {boolean}
 */
const isAnalysisPayload = (payload) => !!(payload?.id && payload?.status);

export {
    canOpenInteractive,
    getAnalysisContextLine,
    getAnalysisUser,
    hasInteractiveUrls,
    isAnalysisPayload,
    isInteractive,
    isInteractiveRunning,
    isInteractiveSuspended,
    allowAnalysisTimeExtn,
    allowAnalysisSuspend,
    allowAnalysisResume,
    isBatchAnalysis,
    allowAnalysesCancel,
    allowAnalysesDelete,
    allowAnalysesRelaunch,
    allowAnalysisEdit,
    canShare,
    getAnalysisDetailsLinkRefs,
    getAnalysisRelaunchPage,
    getListingPath,
    isTerminated,
    openInteractiveUrl,
    useRelaunchLink,
    useGotoOutputFolderLink,
    ANALYSIS_TERMINAL_STATES,
    updateRunningViceJobs,
};
