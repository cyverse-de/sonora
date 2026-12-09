/**
 *
 * @author sriram
 *
 *
 */
import React from "react";

import { useRouter } from "next/router";
import { commonServerSideProps } from "common/getServerSideProps";

import AnalysisSubmissionLanding from "components/analyses/landing/AnalysisSubmissionLanding";
import withErrorAnnouncer from "components/error/withErrorAnnouncer";

/**
 *
 * Handle routing an individual analysis by id
 *
 */

export const BATCH_DRILL_DOWN = "batchDrillDown";
function Analysis({ showErrorAnnouncer }) {
    const router = useRouter();

    return (
        <AnalysisSubmissionLanding
            baseId="analysesLanding"
            id={router.query?.analysisId}
            view={router.query?.view}
            showErrorAnnouncer={showErrorAnnouncer}
        />
    );
}

export default withErrorAnnouncer(Analysis);

export async function getServerSideProps({ locale }) {
    return {
        props: {
            // "analyses" already included by commonServerSideProps
            ...(await commonServerSideProps(locale, ["dashboard"], (t) =>
                t("analyses:analysis")
            )),
        },
    };
}
