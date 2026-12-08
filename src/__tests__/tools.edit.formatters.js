import {
    formatSubmission,
    mapPropsToValues,
} from "components/tools/edit/formatters";

describe("tools edit formatters GPU fields", () => {
    test("mapPropsToValues initializes GPU fields for non-admin tool editing", () => {
        const values = mapPropsToValues(null, false);

        expect(values.container.min_gpus).toBe("");
        expect(values.container.max_gpus).toBe("");
        expect(values.container.gpu_models).toEqual([]);
    });

    test("formatSubmission includes GPU fields for non-admin tool editing", () => {
        const submission = formatSubmission(
            {
                name: "Tool",
                description: "Desc",
                version: "1.0",
                type: "executable",
                container: {
                    image: { name: "image-name" },
                    entrypoint: "",
                    working_directory: "",
                    uid: "",
                    min_gpus: 1,
                    max_gpus: 2,
                    max_cpu_cores: "",
                    memory_limit: "",
                    min_disk_space: "",
                    pids_limit: "",
                    network_mode: "",
                    gpu_models: ["A100"],
                    container_ports: [],
                    container_devices: [],
                    container_volumes: [],
                    container_volumes_from: [],
                },
            },
            { vice: {} },
            false
        );

        expect(submission.container.min_gpus).toBe(1);
        expect(submission.container.max_gpus).toBe(2);
        expect(submission.container.gpu_models).toEqual(["A100"]);
    });
});

describe("tools edit formatters interactive tool types", () => {
    const values = (type) => ({
        name: "Tool",
        description: "Desc",
        version: "1.0",
        type,
        container: {
            image: { name: "image-name" },
            container_ports: [{ container_port: 8888, bind_to_host: false }],
            container_devices: [],
            container_volumes: [],
            container_volumes_from: [],
        },
    });
    const config = { vice: { defaultCasUrl: "https://cas.example.org" } };

    test.each`
        type             | interactive | ports | casSettings
        ${"executable"}  | ${false}    | ${0}  | ${false}
        ${"interactive"} | ${true}     | ${1}  | ${true}
        ${"agent"}       | ${true}     | ${1}  | ${false}
    `(
        "a $type tool is interactive: $interactive, with $ports ports and CAS settings: $casSettings",
        ({ type, interactive, ports, casSettings }) => {
            const submission = formatSubmission(values(type), config, false);

            expect(submission.interactive).toBe(interactive);
            expect(submission.container.container_ports?.length || 0).toBe(
                ports
            );
            expect(!!submission.container.interactive_apps).toBe(casSettings);
        }
    );
});
