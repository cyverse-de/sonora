/**
 * @author aramsey
 *
 * Instant launch listing page
 */
import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import Listing from "components/instantlaunches/listing";

export default function InstantLaunches() {
    return <Listing baseId="instantLaunches" />;
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            // "instantlaunches" already included by commonServerSideProps
            ...(await commonServerSideProps(locale, [], (t) =>
                t("instantLaunches")
            )),
        },
    };
}
