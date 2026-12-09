/**
 * @author sriram
 *
 * A page that display error to the user.
 *
 *
 */
import React from "react";

import { useRouter } from "next/router";
import { commonServerSideProps } from "common/getServerSideProps";

import ErrorHandler from "components/error/ErrorHandler";

export default function Error() {
    const router = useRouter();
    const errorInfo = router.query?.errorInfo;
    const errorObj = errorInfo ? JSON.parse(errorInfo) : null;
    return <ErrorHandler errorObject={errorObj} baseId="error" />;
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, [], (t) =>
                t("util:error")
            )),
        },
    };
}
