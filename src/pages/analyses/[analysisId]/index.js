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

/**
 *
 * Handle routing an individual analysis by id
 *
 */

export const BATCH_DRILL_DOWN = "batchDrillDown";
export default function Analysis() {
    const router = useRouter();

    return (
        <AnalysisSubmissionLanding
            baseId="analysesLanding"
            id={router.query?.analysisId}
            view={router.query?.view}
        />
    );
}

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
