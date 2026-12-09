/**
 * Notifications listing page
 *
 * @author psarando
 */
import React from "react";

import { commonServerSideProps } from "common/getServerSideProps";

import NotificationsListing from "components/notifications/listing";

export default function Notifications() {
    return <NotificationsListing baseDebugId="notifications" />;
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            // "notifications" already included by commonServerSideProps
            ...(await commonServerSideProps(locale, [], (t) =>
                t("notifications")
            )),
        },
    };
}
