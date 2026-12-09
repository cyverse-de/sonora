/**
 * @author aramsey
 *
 * A page for creating a new team
 */

import React from "react";

import { useRouter } from "next/router";
import { commonServerSideProps } from "common/getServerSideProps";

import NavigationConstants from "common/NavigationConstants";
import TeamForm from "components/teams/form/";

export default function CreateTeam() {
    const router = useRouter();
    const goBackToTeamView = () => {
        router.push(`/${NavigationConstants.TEAMS}`);
    };

    return (
        <TeamForm parentId="createTeam" goBackToTeamView={goBackToTeamView} />
    );
}

export async function getServerSideProps({ locale }) {
    return {
        props: {
            ...(await commonServerSideProps(locale, ["teams"], (t) =>
                t("teams:createTeam")
            )),
        },
    };
}
