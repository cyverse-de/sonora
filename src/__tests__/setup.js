import "@testing-library/jest-dom";

// Node environment tests do not render components, and do not need i18n.
if (typeof window !== "undefined") {
    require("__mocks__/i18nTestSetup");
}

// Tests render components outside of a Next.js page, so no router is mounted.
jest.mock("next/router", () => ({
    useRouter: () => ({ push: jest.fn() }),
}));
