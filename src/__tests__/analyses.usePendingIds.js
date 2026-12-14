import { act, renderHook } from "@testing-library/react";

import usePendingIds from "components/analyses/usePendingIds";

describe("usePendingIds", () => {
    test.each([
        {
            name: "tracks every request, not only the latest",
            steps: [
                ["add", ["a"]],
                ["add", ["b"]],
            ],
            expected: ["a", "b"],
        },
        {
            name: "releases only the settled request's IDs",
            steps: [
                ["add", ["a"]],
                ["add", ["b", "c"]],
                ["release", ["a"]],
            ],
            expected: ["b", "c"],
        },
        {
            name: "keeps an ID pending until each of its requests settles",
            steps: [
                ["add", ["a"]],
                ["add", ["a"]],
                ["release", ["a"]],
            ],
            expected: ["a"],
        },
        {
            name: "ignores the release of an ID that isn't pending",
            steps: [
                ["add", ["a"]],
                ["release", ["b"]],
            ],
            expected: ["a"],
        },
        {
            name: "is empty once everything settles",
            steps: [
                ["add", ["a", "b"]],
                ["release", ["a", "b"]],
            ],
            expected: [],
        },
    ])("$name", ({ steps, expected }) => {
        const { result } = renderHook(() => usePendingIds());
        steps.forEach(([action, ids]) => {
            act(() => result.current[action](ids));
        });
        expect(result.current.pendingIds).toEqual(expected);
    });
});
