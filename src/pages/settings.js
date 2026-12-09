import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import Preferences from "../components/preferences/Preferences";

export default function Settings() {
    return <Preferences baseId="preferences" />;
}
export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, ["preferences"], (t) =>
                t("settings")
            )),
        },
    };
}
