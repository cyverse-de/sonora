import React from "react";

import { fireEvent, render } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";

import { EmotionCacheProvider } from "__mocks__/EmotionCacheProvider";
import theme from "components/theme/default";
import SuspendResumeButton from "components/analyses/landing/SuspendResumeButton";
import ids from "components/analyses/ids";
import buildID from "components/utils/DebugIDUtil";

const baseId = "analysisLanding";

const renderButton = (props) =>
    render(
        <EmotionCacheProvider>
            <ThemeProvider theme={theme}>
                <SuspendResumeButton baseId={baseId} showLabel {...props} />
            </ThemeProvider>
        </EmotionCacheProvider>
    );

describe("SuspendResumeButton", () => {
    test.each`
        desc           | allowResume | id                      | label        | hiddenLabel  | called
        ${"running"}   | ${false}    | ${ids.MENUITEM_SUSPEND} | ${"suspend"} | ${"resume"}  | ${"onSuspend"}
        ${"suspended"} | ${true}     | ${ids.MENUITEM_RESUME}  | ${"resume"}  | ${"suspend"} | ${"onResume"}
    `(
        "$desc: shows $label, reserves $hiddenLabel, calls $called",
        ({ allowResume, id, label, hiddenLabel, called }) => {
            const handlers = { onSuspend: jest.fn(), onResume: jest.fn() };
            const { unmount } = renderButton({ allowResume, ...handlers });

            const button = document.getElementById(buildID(baseId, id));
            const reserved = button.querySelector('span[aria-hidden="true"]');
            const shown = reserved.previousElementSibling;
            expect(shown.textContent).toBe(label);
            expect(reserved.textContent).toBe(hiddenLabel);
            expect(window.getComputedStyle(reserved).visibility).toBe("hidden");

            fireEvent.click(button);
            expect(handlers[called]).toHaveBeenCalledTimes(1);
            expect(
                Object.entries(handlers)
                    .filter(([name]) => name !== called)
                    .every(([, fn]) => fn.mock.calls.length === 0)
            ).toBe(true);

            unmount();
        }
    );

    test("a disabled button calls nothing", () => {
        const onSuspend = jest.fn();
        const { unmount } = renderButton({ disabled: true, onSuspend });
        fireEvent.click(
            document.getElementById(buildID(baseId, ids.MENUITEM_SUSPEND))
        );
        expect(onSuspend).not.toHaveBeenCalled();
        unmount();
    });
});
