/**
 * The jest setup for i18n in jsdom tests. See src/__tests__/setup.js.
 */
import missingI18nKeys from "__mocks__/i18nMissingKeys";

afterEach(async () => {
    // Timers that a test starts, such as react-query notifications, can
    // request keys after the test ends. Let them run first, so that this test
    // fails, not the next test. Jest stops a file before the timers of its
    // last test run, so without this wait nothing reports those keys.
    await new Promise((resolve) => setTimeout(resolve, 0));

    if (missingI18nKeys.size > 0) {
        const keys = [...missingI18nKeys].sort();

        missingI18nKeys.clear();

        throw new Error(`Missing i18n keys:\n    ${keys.join("\n    ")}`);
    }
});
