/**
 *
 * @author sriram
 *
 * A page to access the DE Help center.
 *
 */

import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import HelpTopics from "components/help/HelpTopics";

export default function Help() {
    return <HelpTopics baseId="help" />;
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, ["help", "intro"], (t) =>
                t("help")
            )),
        },
    };
}
