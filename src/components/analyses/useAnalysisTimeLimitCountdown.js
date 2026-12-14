/**
 * @author psarando
 *
 * A hook to return a running VICE analysis' time limit and formatted countdown.
 *
 * The time limit is based on the value returned by the
 * `/analyses/${id}/time-limit` endpoint, and converted into milliseconds.
 *
 * The countdown timer value is calculated from this time limit value,
 * and formatted as `HH:MM`.
 *
 * Updates the countdown timer value every minute. While a suspension pauses
 * the time limit, the countdown holds the time left instead, and
 * `timeLimitPaused` is set.
 */

import { useEffect, useState } from "react";

import { millisecondsToHours, millisecondsToMinutes, toDate } from "date-fns";
import { useQuery } from "@tanstack/react-query";

import { useTranslation } from "i18n";
import { formatDate } from "components/utils/DateFormatter";

import {
    VICE_TIME_LIMIT_QUERY_KEY,
    getTimeLimitForVICEAnalysis,
} from "serviceFacades/analyses";

import { isInteractiveRunning, isInteractiveSuspended } from "./utils";

/**
 * Formats a duration as `HH:MM`, or null when it's under a minute.
 * @param {number} millisRemaining
 * @returns {string|null}
 */
export const durationToCountdown = (millisRemaining) => {
    if (millisRemaining > 0) {
        const hours = millisecondsToHours(millisRemaining);
        const mins = millisecondsToMinutes(millisRemaining) - hours * 60;
        if (mins > 0 || hours > 0) {
            return [hours, mins]
                .map((n) => String(n).padStart(2, "0"))
                .join(":");
        }
    }

    return null;
};

/**
 * Builds the message announcing a time limit extension.
 * @param {function} t - The analyses translation function.
 * @param {object} resp - The time-limit extension response.
 * @param {string} analysisName
 * @returns {string}
 */
export const timeLimitExtendedMessage = (t, resp, analysisName) =>
    resp?.paused
        ? t("timeLimitExtendedPaused", {
              analysisName,
              timeLimitCountdown: durationToCountdown(
                  resp.remaining_seconds * 1000
              ),
          })
        : t("timeLimitExtended", {
              analysisName,
              newTimeLimit: formatDate(resp?.time_limit * 1000),
          });

const timeLimitToCountdown = (timeLimitMS) =>
    timeLimitMS > 0
        ? durationToCountdown(toDate(timeLimitMS) - new Date())
        : null;

function useAnalysisTimeLimitCountdown(analysis, showErrorAnnouncer) {
    const [timeLimit, setTimeLimit] = useState();
    const [pausedRemaining, setPausedRemaining] = useState(null);
    const [timeLimitCountdown, setTimeLimitCountdown] = useState();

    const { t } = useTranslation("analyses");

    const runningVICE = isInteractiveRunning(analysis);
    const suspendedVICE = isInteractiveSuspended(analysis);

    useQuery({
        // The status is part of the key so a suspension or resume refetches it.
        queryKey: [VICE_TIME_LIMIT_QUERY_KEY, analysis?.id, analysis?.status],
        queryFn: () => getTimeLimitForVICEAnalysis(analysis?.id),
        enabled: !!analysis?.id && (runningVICE || suspendedVICE),
        onSuccess: (resp) => {
            //convert the response from seconds to milliseconds
            setTimeLimit(resp?.time_limit * 1000 || null);
            setPausedRemaining(
                resp?.paused ? resp.remaining_seconds * 1000 : null
            );
        },
        onError: (error) => {
            if (showErrorAnnouncer) {
                showErrorAnnouncer(t("timeLimitError"), error);
            } else {
                console.error(t("timeLimitError"), error);
            }
        },
    });

    useEffect(() => {
        const handleUpdateRunningTime = () => {
            setTimeLimitCountdown(timeLimitToCountdown(timeLimit));
        };

        let interval;
        if (suspendedVICE) {
            setTimeLimitCountdown(durationToCountdown(pausedRemaining));
        } else if (runningVICE) {
            interval = setInterval(handleUpdateRunningTime, 60 * 1000);
            handleUpdateRunningTime();
        } else {
            setTimeLimitCountdown(null);
        }

        return () => clearInterval(interval);
    }, [analysis, runningVICE, suspendedVICE, timeLimit, pausedRemaining]);

    // A fetch from while the analysis was suspended can outlive its resume.
    const timeLimitPaused = suspendedVICE && pausedRemaining !== null;

    return {
        timeLimit,
        timeLimitCountdown,
        timeLimitPaused,
        pausedRemaining: timeLimitPaused ? pausedRemaining : null,
    };
}

export default useAnalysisTimeLimitCountdown;
