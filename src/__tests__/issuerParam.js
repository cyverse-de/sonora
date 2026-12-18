/**
 * @jest-environment node
 */
import { stripIssuerParam } from "../server/issuerParam";

const ISS = "iss=https%3A%2F%2Fauth.example.org%2Frealms%2FTest";

// Runs the middleware against a request double, parsing the query the way
// Express does, and reports whether it redirected or passed the request on.
const run = (originalUrl, method = "GET") => {
    const query = Object.fromEntries(
        new URL(originalUrl, "http://localhost").searchParams
    );
    const result = { redirect: null, nexted: false };
    stripIssuerParam(
        { method, originalUrl, query },
        { redirect: (url) => (result.redirect = url) },
        () => (result.nexted = true)
    );
    return result;
};

describe("stripIssuerParam", () => {
    test.each([
        ["only parameter", `/login?${ISS}`, "/login"],
        ["first parameter", `/data/ds?${ISS}&page=2`, "/data/ds?page=2"],
        ["last parameter", `/data/ds?page=2&${ISS}`, "/data/ds?page=2"],
        [
            "pending SSO callback",
            `/?auth_callback=1&error=login_required&state=abc&${ISS}`,
            "/?auth_callback=1&error=login_required&state=abc",
        ],
        ["repeated parameter", `/login?${ISS}&${ISS}`, "/login"],
        ["protocol-relative URL", `//evil.example/x?${ISS}`, "/x"],
        ["backslash URL", `/\\evil.example/x?${ISS}`, "/x"],
    ])("redirects without iss: %s", (_, url, expected) => {
        expect(run(url)).toEqual({ redirect: expected, nexted: false });
    });

    test.each([
        ["no query string", "/login", "GET"],
        ["unrelated parameters", "/apps?tab=mine&issue=1", "GET"],
        ["non-GET request", `/api/apps?${ISS}`, "POST"],
    ])("passes through: %s", (_, url, method) => {
        expect(run(url, method)).toEqual({ redirect: null, nexted: true });
    });
});
