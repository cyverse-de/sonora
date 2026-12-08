const TOOL_TYPES = {
    AGENT: "agent",
    EXECUTABLE: "executable",
    FAPI: "fAPI",
    INTERACTIVE: "interactive",
    INTERNAL: "internal",
    OSG: "osg",
};

/**
 * Agent tools run as interactive analyses, so they share VICE's ports and
 * networking settings.
 */
export const isInteractiveToolType = (type) =>
    type === TOOL_TYPES.INTERACTIVE || type === TOOL_TYPES.AGENT;

export default TOOL_TYPES;
