/**
 *
 * A page to access the admin resource presets interface.
 *
 */

import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import { useUserProfile } from "contexts/userProfile";
import NotAuthorized from "components/error/NotAuthorized";
import Listing from "components/resourcePresets/Listing";

export default function ResourcePresets() {
    const profile = useUserProfile()[0];
    const isAdmin = profile?.admin;

    if (!isAdmin) {
        return <NotAuthorized />;
    }

    return <Listing baseId="adminResourcePresets" />;
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, ["resourcePresets"], (t) =>
                t("resourcePresets:pageTitle")
            )),
        },
    };
}
