/**
 * Tracks the IDs of analyses with a request in flight, for every request
 * rather than only the latest one a mutation remembers.
 */
import { useCallback, useState } from "react";

/**
 * @returns {object} The pending IDs, without duplicates, and functions that
 *  add and release IDs. An ID added twice stays pending until both of its
 *  requests are released.
 */
export default function usePendingIds() {
    const [pending, setPending] = useState([]);

    const add = useCallback(
        (ids) => setPending((current) => [...current, ...ids]),
        []
    );

    const release = useCallback(
        (ids) =>
            setPending((current) => {
                const remaining = [...current];
                ids.forEach((id) => {
                    const index = remaining.indexOf(id);
                    if (index >= 0) {
                        remaining.splice(index, 1);
                    }
                });
                return remaining;
            }),
        []
    );

    return { pendingIds: [...new Set(pending)], add, release };
}
