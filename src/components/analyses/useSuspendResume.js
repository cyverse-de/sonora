/**
 * Mutations to suspend and resume an interactive analysis.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "i18n";
import { announce } from "components/announcer/CyVerseAnnouncer";
import { SUCCESS } from "components/announcer/AnnouncerConstants";
import {
    VICE_TIME_LIMIT_QUERY_KEY,
    resumeVICEAnalysis,
    suspendVICEAnalysis,
} from "serviceFacades/analyses";

import usePendingIds from "./usePendingIds";

/**
 * Picks the error message for a failed suspend or resume, so the user learns
 * why when the reason is one they can act on.
 * @param {string} action - "suspend" or "resume".
 * @param {object} error - The request error.
 * @returns {string} An analyses i18n key.
 */
export const suspendResumeErrorKey = (action, error) => {
    const status = error?.response?.status;
    if (status === 501) {
        return "suspendNotSupported";
    }
    if (action === "resume" && status === 409) {
        return "resumeTimeLimitReached";
    }
    return action === "suspend" ? "suspendError" : "resumeError";
};

function useAnalysisAction(
    action,
    request,
    successKey,
    showErrorAnnouncer,
    pending
) {
    const { t } = useTranslation("analyses");
    const queryClient = useQueryClient();

    return useMutation((analysis) => request({ id: analysis.id }), {
        onMutate: (analysis) => pending.add([analysis.id]),
        onSettled: (_resp, _error, analysis) => pending.release([analysis.id]),
        onSuccess: (_resp, analysis) => {
            announce({
                text: t(successKey, { name: analysis.name }),
                variant: SUCCESS,
            });
            // The new status arrives as a notification once the operator is
            // done, so listings update without being fetched again.
            queryClient.invalidateQueries([
                VICE_TIME_LIMIT_QUERY_KEY,
                analysis.id,
            ]);
        },
        onError: (error, analysis) => {
            showErrorAnnouncer(
                t(suspendResumeErrorKey(action, error), {
                    name: analysis.name,
                }),
                error
            );
        },
    });
}

/**
 * @param {function} showErrorAnnouncer - From withErrorAnnouncer.
 * @returns {object} suspend and resume mutate functions, called with the
 *  analysis, whether either request is in flight, and the IDs of the analyses
 *  with a request in flight.
 */
export default function useSuspendResume(showErrorAnnouncer) {
    const pending = usePendingIds();
    const { mutate: suspend } = useAnalysisAction(
        "suspend",
        suspendVICEAnalysis,
        "suspendRequested",
        showErrorAnnouncer,
        pending
    );
    const { mutate: resume } = useAnalysisAction(
        "resume",
        resumeVICEAnalysis,
        "resumeRequested",
        showErrorAnnouncer,
        pending
    );

    return {
        suspend,
        resume,
        isLoading: pending.pendingIds.length > 0,
        pendingIds: pending.pendingIds,
    };
}
