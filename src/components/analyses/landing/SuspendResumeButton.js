import React from "react";

import { useTranslation } from "i18n";
import buildID from "components/utils/DebugIDUtil";

import ids from "../ids";

import { Box, Button } from "@mui/material";
import {
    Pause as SuspendIcon,
    PlayArrow as ResumeIcon,
} from "@mui/icons-material";

/**
 * Suspends a running analysis or resumes a suspended one. It's sized to fit
 * either label, so switching between them doesn't move the buttons beside it.
 */
export default function SuspendResumeButton(props) {
    const { baseId, allowResume, disabled, showLabel, onSuspend, onResume } =
        props;
    const { t } = useTranslation("analyses");

    const label = t(allowResume ? "resume" : "suspend");
    const otherLabel = t(allowResume ? "suspend" : "resume");

    return (
        <Button
            id={buildID(
                baseId,
                allowResume ? ids.MENUITEM_RESUME : ids.MENUITEM_SUSPEND
            )}
            variant="outlined"
            size="small"
            disableElevation
            color="primary"
            disabled={disabled}
            onClick={allowResume ? onResume : onSuspend}
            startIcon={allowResume ? <ResumeIcon /> : <SuspendIcon />}
        >
            {showLabel && (
                // Both labels share one grid cell, so the button fits the wider.
                <Box component="span" sx={{ display: "inline-grid" }}>
                    <Box component="span" sx={{ gridArea: "1 / 1" }}>
                        {label}
                    </Box>
                    <Box
                        component="span"
                        aria-hidden="true"
                        sx={{ gridArea: "1 / 1", visibility: "hidden" }}
                    >
                        {otherLabel}
                    </Box>
                </Box>
            )}
        </Button>
    );
}
