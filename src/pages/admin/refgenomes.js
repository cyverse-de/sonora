import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import ReferenceGenomes from "../../components/apps/admin/referenceGenomes/ReferenceGenomes";
import { useUserProfile } from "contexts/userProfile";
import NotAuthorized from "components/error/NotAuthorized";

export default function RefGenome() {
    const profile = useUserProfile()[0];
    if (!profile?.admin) {
        return <NotAuthorized />;
    } else {
        return <ReferenceGenomes baseId="adminReferenceGenomes" />;
    }
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, ["referenceGenomes"], (t) =>
                t("referenceGenomes:referenceGenomes")
            )),
        },
    };
}
