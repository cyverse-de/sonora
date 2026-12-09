/**
 * @jest-environment node
 */
import { commonServerSideProps } from "common/getServerSideProps";

describe("commonServerSideProps titles", () => {
    test.each`
        namespaces   | getTitle                                               | expected
        ${[]}        | ${(t) => t("settings")}                                | ${"Settings"}
        ${[]}        | ${(t) => t("search:pageTitle", { searchTerm: "a<b" })} | ${"Search - a<b"}
        ${["teams"]} | ${(t) => t("teams:pageTitle", { name: "my-team" })}    | ${"Team - my-team"}
    `("translates $expected", async ({ namespaces, getTitle, expected }) => {
        const props = await commonServerSideProps("en", namespaces, getTitle);
        expect(props.title).toBe(expected);
    });

    test("omits the title when no getTitle is given", async () => {
        const props = await commonServerSideProps("en", []);
        expect(props).not.toHaveProperty("title");
        expect(props).toHaveProperty("_nextI18Next");
    });
});
