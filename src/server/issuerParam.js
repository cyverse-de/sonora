/**
 * Keeps the OIDC `iss` response parameter out of browser-visible URLs.
 *
 * Keycloak appends `iss` to every authorization response. keycloak-connect
 * strips the other response parameters when it redirects back to the original
 * URL but leaves `iss` behind, and it builds the redirect_uri for the next
 * login or SSO check from the current URL. Keycloak rejects any redirect_uri
 * that already carries an OIDC response parameter, so a leftover `iss` turns
 * the next login attempt into an "invalid redirect_uri" error.
 *
 * @module issuerParam
 */

const ISSUER_PARAM = "iss";

// Placeholder origin for parsing the request's origin-relative URL.
const PARSE_BASE = "http://localhost";

/**
 * Express middleware that redirects GET requests carrying an `iss` query
 * parameter to the same path and query without it. Mount it after the
 * keycloak-connect middleware so that login callbacks are handled first.
 */
export const stripIssuerParam = (req, res, next) => {
    if (req.method !== "GET" || req.query?.[ISSUER_PARAM] === undefined) {
        return next();
    }

    const url = new URL(req.originalUrl || req.url, PARSE_BASE);
    url.searchParams.delete(ISSUER_PARAM);

    // Only the path and query are reused, and leading slashes are collapsed,
    // so the redirect can never leave this origin.
    res.redirect((url.pathname + url.search).replace(/^\/+/, "/"));
};
