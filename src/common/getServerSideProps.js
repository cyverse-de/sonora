import { createInstance } from "i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

import { RequiredNamespaces } from "i18n";
import publicConfig from "server/publicConfig";
import nextI18NextConfig from "../../next-i18next.config";

/**
 * Builds a translation function from a page's server-side translations. The
 * global `i18n` from next-i18next only exists once a page has rendered, so it
 * can't be used in getServerSideProps.
 */
function getServerSideT(translations, locale) {
    const instance = createInstance();
    instance.init({
        lng: locale,
        fallbackLng: nextI18NextConfig.fallbackLng,
        defaultNS: "common",
        resources: translations._nextI18Next.initialI18nStore,
        initImmediate: false,
        interpolation: { escapeValue: false },
    });
    return instance.getFixedT(locale);
}

/**
 * Loads the props every page needs. When `getTitle` is given, it's called with
 * a translation function for the loaded namespaces and its result becomes the
 * page's `title` prop.
 */
export async function commonServerSideProps(
    locale,
    namespaces = [],
    getTitle = null
) {
    const translations = await serverSideTranslations(locale, [
        ...namespaces,
        ...RequiredNamespaces,
    ]);

    return {
        ...(getTitle && {
            title: getTitle(getServerSideT(translations, locale)),
        }),
        ...translations,
        publicConfig,
    };
}
