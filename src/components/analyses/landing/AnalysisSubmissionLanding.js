import React from "react";

import { useTranslation } from "i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    ANALYSIS_HISTORY_QUERY_KEY,
    ANALYSES_LISTING_QUERY_KEY,
    cancelAnalysis,
    extendVICEAnalysisTimeLimit,
    getAnalysis,
    renameAnalysis,
    updateAnalysisComment,
    useAnalysisInfo,
    useAnalysisParameters,
    VICE_TIME_LIMIT_QUERY_KEY,
} from "serviceFacades/analyses";
import { getAnalysisShareWithSupportRequest } from "serviceFacades/sharing";
import {
    analysisSupportRequest,
    submitAnalysisSupportRequest,
} from "serviceFacades/support";
import BatchResults from "./BatchResults";
import DotMenuItems from "./DotMenuItems";
import AnalysisCommentDialog from "../AnalysisCommentDialog";
import ids from "../ids";
import RenameAnalysisDialog from "../RenameAnalysisDialog";
import { canShare } from "../utils";
import DetailsPanel from "../details/DetailsPanel";
import InfoPanel from "../details/InfoPanel";
import ParamsPanel from "../details/ParamsPanel";
import AnalysisStatusIcon from "../AnalysisStatusIcon";
import useAnalysisTimeLimitCountdown, {
    durationToCountdown,
    timeLimitExtendedMessage,
} from "../useAnalysisTimeLimitCountdown";
import useSuspendResume from "../useSuspendResume";

import ShareWithSupportDialog from "components/analyses/ShareWithSupportDialog";
import TerminateAnalysisDialog from "components/analyses/TerminateAnalysisDialog";
import NotificationCategory from "components/models/NotificationCategory";
import {
    allowAnalysesCancel,
    allowAnalysesRelaunch,
    allowAnalysisEdit,
    allowAnalysisResume,
    allowAnalysisSuspend,
    allowAnalysisTimeExtn,
    canOpenInteractive,
    getAnalysisUser,
    isBatchAnalysis,
    isTerminated,
} from "components/analyses/utils";

import { SUCCESS } from "components/announcer/AnnouncerConstants";
import { announce } from "components/announcer/CyVerseAnnouncer";
import DotMenu from "components/dotMenu/DotMenu";
import ErrorTypography from "components/error/ErrorTypography";
import WrappedErrorHandler from "components/error/WrappedErrorHandler";
import PageWrapper from "components/layout/PageWrapper";
import analysisStatus from "components/models/analysisStatus";
import Sharing from "components/sharing";
import { formatSharedAnalyses } from "components/sharing/util";
import ConfirmationDialog from "components/utils/ConfirmationDialog";
import { formatDate } from "components/utils/DateFormatter";
import buildID from "components/utils/DebugIDUtil";
import GridLoading from "components/utils/GridLoading";
import { useConfig } from "contexts/config";
import { useUserProfile } from "contexts/userProfile";
import { useNotifications } from "contexts/pushNotifications";
import useResourceUsageSummary from "common/useResourceUsageSummary";
import AnalysisSubheader from "components/dashboard/dashboardItem/AnalysisSubheader";
import { BATCH_DRILL_DOWN } from "pages/analyses/[analysisId]";

import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Button,
    Divider,
    Grid,
    LinearProgress,
    Typography,
    useTheme,
} from "@mui/material";
import {
    Cancel as CancelIcon,
    ExpandMore,
    HourglassEmptyRounded as HourGlassIcon,
    Pause as SuspendIcon,
    PlayArrow as ResumeIcon,
    Refresh,
    Launch,
} from "@mui/icons-material";
import BackButton from "components/utils/BackButton";
import PendingTerminationDlg from "components/analyses/PendingTerminationDlg";
import { openInteractiveUrl } from "../utils";
import useBreakpoints from "components/layout/useBreakpoints";

export default function AnalysisSubmissionLanding(props) {
    const { id, baseId, view, showErrorAnnouncer } = props;
    const { t } = useTranslation(["analyses", "common"]);
    const theme = useTheme();
    const [userProfile] = useUserProfile();
    const [config] = useConfig();
    const { currentNotification } = useNotifications();

    const [analysis, setAnalysis] = React.useState();
    const [helpOpen, setHelpOpen] = React.useState(false);
    const [history, setHistory] = React.useState(null);
    const [parameters, setParameters] = React.useState(null);
    const [sharingDlgOpen, setSharingDlgOpen] = React.useState(false);
    const [terminateAnalysisDlgOpen, setTerminateAnalysisDlgOpen] =
        React.useState(false);
    const [renameDialogOpen, setRenameDialogOpen] = React.useState(false);
    const [commentDialogOpen, setCommentDialogOpen] = React.useState(false);

    const [confirmExtendTimeLimitDlgOpen, setConfirmExtendTimeLimitDlgOpen] =
        React.useState(false);
    const [pendingTerminationDlgOpen, setPendingTerminationDlgOpen] =
        React.useState(false);

    const { timeLimit, timeLimitCountdown, timeLimitPaused, pausedRemaining } =
        useAnalysisTimeLimitCountdown(analysis, showErrorAnnouncer);

    const {
        suspend,
        resume,
        isLoading: suspendResumeLoading,
    } = useSuspendResume(showErrorAnnouncer);

    const { isFetchingUsageSummary, planCanShare } =
        useResourceUsageSummary(showErrorAnnouncer);

    const username = getAnalysisUser(analysis, config);
    const isBatch = isBatchAnalysis(analysis);
    const isVICE = canOpenInteractive(analysis);
    const allowTimeExtn =
        timeLimit && allowAnalysisTimeExtn(analysis, username, config);
    const allowSuspend = allowAnalysisSuspend(
        analysis,
        userProfile?.id,
        config
    );
    const allowResume = allowAnalysisResume(analysis, userProfile?.id, config);
    const allowCancel = allowAnalysesCancel([analysis], username, config);
    const allowRelaunch = allowAnalysesRelaunch([analysis]);
    const allowEdit = allowAnalysisEdit(analysis, username, config);
    const allowShareWithSupport = [
        analysisStatus.SUBMITTED,
        analysisStatus.RUNNING,
        analysisStatus.SUSPENDED,
        analysisStatus.COMPLETED,
        analysisStatus.FAILED,
    ].includes(analysis?.status);

    const handleTerminateSelected = () => setTerminateAnalysisDlgOpen(true);
    const isTerminatedAnalysis = isTerminated(analysis);
    const sharable = analysis ? canShare([analysis]) : false;
    const interactiveUrls = analysis?.interactive_urls;
    const queryClient = useQueryClient();

    const { isMdDown, isSmDown } = useBreakpoints();

    React.useEffect(() => {
        const message = currentNotification?.message;
        if (message) {
            const category = message.type;
            if (
                category?.toLowerCase() ===
                NotificationCategory.ANALYSIS.toLowerCase()
            ) {
                const analysisId = message.payload?.id;
                const status = message.payload?.status;
                const resultfolderid = message.payload?.analysisresultsfolder;
                const enddate = message.payload?.enddate;

                if (analysisId === id && analysis?.status !== status) {
                    setAnalysis({
                        ...analysis,
                        resultfolderid,
                        status,
                        enddate,
                    });
                    queryClient.invalidateQueries([
                        ANALYSIS_HISTORY_QUERY_KEY,
                        id,
                    ]);
                }
            }
        }
    }, [analysis, currentNotification, id, queryClient]);

    const refreshAnalysis = () => {
        queryClient.invalidateQueries([ANALYSES_LISTING_QUERY_KEY, id]);
        queryClient.invalidateQueries([ANALYSIS_HISTORY_QUERY_KEY, id]);
    };

    const {
        isInitialLoading,
        isFetching,
        error: analysisFetchError,
    } = useQuery({
        queryKey: [ANALYSES_LISTING_QUERY_KEY, id],
        queryFn: () => getAnalysis(id),
        enabled: !!id,
        onSuccess: (data) => {
            //if the analysis not found a give id, an empty list is returned.
            if (data?.analyses?.length > 0) {
                setAnalysis(data?.analyses[0]);
            }
        },
    });

    const { isFetching: isInfoFetching, error: infoFetchError } =
        useAnalysisInfo({
            id,
            enabled: !!id,
            onSuccess: setHistory,
        });

    const { isFetching: isParamsFetching, error: paramsFetchError } =
        useAnalysisParameters({
            id,
            enabled: !!id,
            onSuccess: setParameters,
        });

    const { mutate: shareAnalysesMutation, isLoading: shareLoading } =
        useMutation(submitAnalysisSupportRequest, {
            onSuccess: (responses) => {
                announce({
                    text: t("statusHelpShareSuccess"),
                    variant: SUCCESS,
                });
                setHelpOpen(false);
            },
            onError: (error) => {
                showErrorAnnouncer(t("statusHelpShareError"), error);
            },
        });

    const { mutate: analysesCancelMutation, isLoading: analysisLoading } =
        useMutation(cancelAnalysis, {
            onSuccess: () => {
                queryClient.invalidateQueries([
                    ANALYSES_LISTING_QUERY_KEY,
                    analysis?.id,
                ]);
                setTerminateAnalysisDlgOpen(false);
            },
            onError: (error) => {
                showErrorAnnouncer(
                    t("analysisCancelError", { count: 1 }),
                    error
                );
            },
        });
    const {
        mutate: renameAnalysisMutation,
        isLoading: renameLoading,
        error: renameError,
    } = useMutation(renameAnalysis, {
        onSuccess: (analysis) => {
            refreshAnalysis();
            setRenameDialogOpen(false);
        },
    });

    const {
        mutate: analysisCommentMutation,
        isLoading: commentLoading,
        error: commentError,
    } = useMutation(updateAnalysisComment, {
        onSuccess: (analysis) => {
            refreshAnalysis();
            setCommentDialogOpen(false);
        },
    });

    const onShareWithSupport = (analysis, comment) => {
        shareAnalysesMutation({
            ...getAnalysisShareWithSupportRequest(
                config?.analysis?.supportUser,
                analysis.id
            ),
            supportRequest: analysisSupportRequest(
                userProfile?.id,
                userProfile?.attributes.email,
                t("statusHelpRequestSubject", {
                    name: userProfile?.attributes.name,
                }),
                comment,
                analysis
            ),
        });
    };

    const { mutate: doTimeLimitExtension, isLoading: extensionLoading } =
        useMutation(extendVICEAnalysisTimeLimit, {
            onSuccess: (resp) => {
                setConfirmExtendTimeLimitDlgOpen(false);
                //convert the response from seconds to milliseconds
                announce({
                    text: timeLimitExtendedMessage(t, resp, analysis?.name),
                    variant: SUCCESS,
                });
                queryClient.invalidateQueries([VICE_TIME_LIMIT_QUERY_KEY, id]);
            },
            onError: (error) => {
                showErrorAnnouncer(t("analysesRelaunchError"), error);
            },
        });

    const handleCancel = () => {
        analysesCancelMutation({ id: analysis?.id });
    };

    const handleSaveAndComplete = () => {
        const id = analysis?.id;
        analysesCancelMutation({
            id,
            job_status: analysisStatus.COMPLETED,
        });
    };

    // Only the first load replaces the page with placeholders. Refetches and
    // actions keep it visible, and an action disables the buttons that would
    // start another request.
    const busy = isInitialLoading || isFetchingUsageSummary;
    const actionPending =
        analysisLoading || extensionLoading || suspendResumeLoading;

    if (busy) {
        return <GridLoading rows={25} baseId={baseId} />;
    }

    if (analysisFetchError) {
        return (
            <WrappedErrorHandler
                errorObject={analysisFetchError}
                baseId={baseId}
            />
        );
    }

    //if the analysis not found for a give id, analysis will be null/undefined.
    if (!analysis && !busy) {
        return <ErrorTypography errorMessage={t("analysisNotFound")} />;
    }

    return (
        <PageWrapper appBarHeight={75}>
            {/* Kept in the layout while hidden so the page doesn't shift. */}
            <LinearProgress
                id={buildID(baseId, ids.LOADING)}
                sx={{
                    visibility:
                        isFetching || actionPending ? "visible" : "hidden",
                }}
            />
            <div
                style={{
                    margin: theme.spacing(0.2),
                    padding: theme.spacing(0.2),
                }}
            >
                {view === BATCH_DRILL_DOWN && <BackButton />}
                <Grid container spacing={1}>
                    <Grid>
                        <Grid container spacing={1}>
                            <Grid>
                                <AnalysisStatusIcon status={analysis?.status} />
                            </Grid>
                            <Grid>
                                <Typography
                                    variant={"subtitle2"}
                                    color="primary"
                                >
                                    {analysis?.name}
                                </Typography>
                                <AnalysisSubheader
                                    analysis={analysis}
                                    date={formatDate(analysis?.startdate)}
                                />
                                {timeLimitCountdown && (
                                    <Typography
                                        color="primary"
                                        variant="subtitle2"
                                    >
                                        {t(
                                            timeLimitPaused
                                                ? "timeLimitPausedCountdown"
                                                : "timeLimitCountdown",
                                            { timeLimitCountdown }
                                        )}
                                    </Typography>
                                )}
                            </Grid>
                        </Grid>
                    </Grid>
                    <Grid>
                        <Grid container spacing={1}>
                            {!isMdDown && (
                                <>
                                    {isVICE && !isTerminatedAnalysis && (
                                        <Grid>
                                            <Button
                                                id={buildID(
                                                    baseId,
                                                    ids.REFRESH_BTN
                                                )}
                                                variant="outlined"
                                                size="small"
                                                disableElevation
                                                color="primary"
                                                onClick={() =>
                                                    openInteractiveUrl(
                                                        interactiveUrls[0]
                                                    )
                                                }
                                                startIcon={<Launch />}
                                            >
                                                {!isSmDown && (
                                                    <>{t("goToVice")}</>
                                                )}
                                            </Button>
                                        </Grid>
                                    )}
                                    <Grid>
                                        <Button
                                            id={buildID(
                                                baseId,
                                                ids.REFRESH_BTN
                                            )}
                                            variant="outlined"
                                            size="small"
                                            disableElevation
                                            color="primary"
                                            onClick={refreshAnalysis}
                                            startIcon={<Refresh />}
                                        >
                                            {!isSmDown && <>{t("refresh")}</>}
                                        </Button>
                                    </Grid>
                                    {allowSuspend && (
                                        <Grid>
                                            <Button
                                                id={buildID(
                                                    baseId,
                                                    ids.MENUITEM_SUSPEND
                                                )}
                                                variant="outlined"
                                                size="small"
                                                disableElevation
                                                color="primary"
                                                disabled={actionPending}
                                                onClick={() =>
                                                    suspend(analysis)
                                                }
                                                startIcon={<SuspendIcon />}
                                            >
                                                {!isSmDown && (
                                                    <>{t("suspend")}</>
                                                )}
                                            </Button>
                                        </Grid>
                                    )}
                                    {allowResume && (
                                        <Grid>
                                            <Button
                                                id={buildID(
                                                    baseId,
                                                    ids.MENUITEM_RESUME
                                                )}
                                                variant="outlined"
                                                size="small"
                                                disableElevation
                                                color="primary"
                                                disabled={actionPending}
                                                onClick={() => resume(analysis)}
                                                startIcon={<ResumeIcon />}
                                            >
                                                {!isSmDown && (
                                                    <>{t("resume")}</>
                                                )}
                                            </Button>
                                        </Grid>
                                    )}
                                    {allowTimeExtn && (
                                        <Grid>
                                            <Button
                                                id={buildID(
                                                    baseId,
                                                    ids.MENUITEM_EXTEND_TIME_LIMIT
                                                )}
                                                variant="outlined"
                                                size="small"
                                                disableElevation
                                                color="primary"
                                                disabled={actionPending}
                                                onClick={() => {
                                                    setConfirmExtendTimeLimitDlgOpen(
                                                        true
                                                    );
                                                }}
                                                startIcon={<HourGlassIcon />}
                                            >
                                                {!isSmDown && (
                                                    <>{t("extendTime")}</>
                                                )}
                                            </Button>
                                        </Grid>
                                    )}
                                    {allowCancel && (
                                        <Grid>
                                            <Button
                                                id={buildID(
                                                    baseId,
                                                    ids.MENUITEM_CANCEL
                                                )}
                                                variant="outlined"
                                                size="small"
                                                disableElevation
                                                color="primary"
                                                disabled={actionPending}
                                                onClick={() => {
                                                    handleTerminateSelected();
                                                }}
                                                startIcon={
                                                    <CancelIcon
                                                        color={
                                                            actionPending
                                                                ? "disabled"
                                                                : "error"
                                                        }
                                                    />
                                                }
                                            >
                                                {!isSmDown && (
                                                    <>{t("terminate")}</>
                                                )}
                                            </Button>
                                        </Grid>
                                    )}
                                </>
                            )}

                            <Grid>
                                <DotMenu
                                    baseId={buildID(
                                        baseId,
                                        ids.ANALYSIS_DOT_MENU
                                    )}
                                    buttonText={t("common:dotMenuText")}
                                    render={(onClose) => (
                                        <DotMenuItems
                                            isBatch={isBatch}
                                            isVICE={isVICE}
                                            allowTimeExtn={
                                                allowTimeExtn && !actionPending
                                            }
                                            allowSuspend={
                                                allowSuspend && !actionPending
                                            }
                                            allowResume={
                                                allowResume && !actionPending
                                            }
                                            handleSuspendClick={() =>
                                                suspend(analysis)
                                            }
                                            handleResumeClick={() =>
                                                resume(analysis)
                                            }
                                            allowCancel={
                                                allowCancel && !actionPending
                                            }
                                            allowRelaunch={allowRelaunch}
                                            allowEdit={allowEdit}
                                            onClose={onClose}
                                            analysis={analysis}
                                            canShare={sharable}
                                            planCanShare={planCanShare}
                                            setSharingDlgOpen={
                                                setSharingDlgOpen
                                            }
                                            handleTerminateSelected={
                                                handleTerminateSelected
                                            }
                                            handleComments={() =>
                                                setCommentDialogOpen(true)
                                            }
                                            handleRename={() =>
                                                setRenameDialogOpen(true)
                                            }
                                            isTerminatedAnalysis={
                                                isTerminatedAnalysis
                                            }
                                            handleRefresh={refreshAnalysis}
                                            handleTimeLimitExtnClick={() => {
                                                setConfirmExtendTimeLimitDlgOpen(
                                                    true
                                                );
                                            }}
                                            handleShareWithSupport={() =>
                                                setHelpOpen(true)
                                            }
                                            allowShareWithSupport={
                                                allowShareWithSupport
                                            }
                                            setPendingTerminationDlgOpen={
                                                setPendingTerminationDlgOpen
                                            }
                                        />
                                    )}
                                />
                            </Grid>
                        </Grid>
                    </Grid>
                </Grid>
                <Divider />
                <DetailsPanel baseId={baseId} analysis={analysis} />
                <Accordion defaultExpanded={true}>
                    <AccordionSummary
                        expandIcon={<ExpandMore />}
                        aria-controls={buildID(
                            baseId,
                            ids.STATUS_HISTORY_PANEL
                        )}
                        id={buildID(baseId, ids.STATUS_HISTORY_PANEL_HEADER)}
                    >
                        <Typography variant="subtitle2" color="primary">
                            {t("statusHistory")}
                        </Typography>
                    </AccordionSummary>
                    <div
                        style={{ padding: theme.spacing(1) }}
                        id={buildID(baseId, ids.STATUS_HISTORY_PANEL)}
                    >
                        <InfoPanel
                            info={history}
                            isInfoFetching={isInfoFetching}
                            infoFetchError={infoFetchError}
                            baseId={baseId}
                        />
                    </div>
                </Accordion>
                <Accordion defaultExpanded={true}>
                    <AccordionSummary
                        expandIcon={<ExpandMore />}
                        aria-controls={buildID(baseId, ids.PARAMETERS_PANEL)}
                        id={buildID(baseId, ids.PARAMETERS_PANEL_HEADER)}
                    >
                        <Typography variant="subtitle2" color="primary">
                            {t("analysisParams")}
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <ParamsPanel
                            parameters={parameters}
                            isParamsFetching={isParamsFetching}
                            paramsFetchError={paramsFetchError}
                            baseId={baseId}
                        />
                    </AccordionDetails>
                </Accordion>

                {isBatch && (
                    <BatchResults
                        baseId={baseId}
                        parentId={id}
                        enabled={isBatch}
                    />
                )}
                <Typography variant="caption">
                    {t("landingPageFootNote")}
                </Typography>
            </div>
            {sharable && (
                <Sharing
                    open={sharingDlgOpen}
                    onClose={() => setSharingDlgOpen(false)}
                    resources={formatSharedAnalyses([analysis])}
                />
            )}
            {helpOpen && (
                <ShareWithSupportDialog
                    baseId={baseId}
                    open={helpOpen}
                    analysis={analysis}
                    name={userProfile?.attributes.name}
                    email={userProfile?.attributes.email}
                    loading={shareLoading}
                    onClose={() => setHelpOpen(false)}
                    onShareWithSupport={onShareWithSupport}
                />
            )}
            <TerminateAnalysisDialog
                open={terminateAnalysisDlgOpen}
                onClose={() => setTerminateAnalysisDlgOpen(false)}
                getSelectedAnalyses={() => [analysis]}
                handleSaveAndComplete={handleSaveAndComplete}
                handleCancel={handleCancel}
            />
            <PendingTerminationDlg
                open={pendingTerminationDlgOpen}
                onClose={() => setPendingTerminationDlgOpen(false)}
                analysisName={analysis?.name}
                analysisStatus={analysis?.status}
            />
            <RenameAnalysisDialog
                open={renameDialogOpen}
                selectedAnalysis={analysis}
                isLoading={renameLoading}
                submissionError={renameError}
                onClose={() => setRenameDialogOpen(false)}
                handleRename={renameAnalysisMutation}
            />

            <AnalysisCommentDialog
                open={commentDialogOpen}
                selectedAnalysis={analysis}
                isLoading={commentLoading}
                submissionError={commentError}
                onClose={() => setCommentDialogOpen(false)}
                handleUpdateComment={analysisCommentMutation}
            />
            <ConfirmationDialog
                open={confirmExtendTimeLimitDlgOpen}
                onClose={() => setConfirmExtendTimeLimitDlgOpen(false)}
                onConfirm={() => doTimeLimitExtension({ id })}
                confirmButtonText={t("extend")}
                title={t("extendTime")}
                contentText={
                    timeLimitPaused
                        ? t("extendPausedTimeLimitMessage", {
                              timeLimitCountdown:
                                  durationToCountdown(pausedRemaining),
                          })
                        : t("extendTimeLimitMessage", {
                              timeLimit: formatDate(timeLimit),
                          })
                }
            />
        </PageWrapper>
    );
}
