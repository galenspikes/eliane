/*
 * Core (non audio producing) utilities exposed to éliane scripts. Currently
 * just the a_z_rotate random generator. Registering happens once and pushes the
 * utility into the provided `utilities` array (the interpreter resolves utility
 * calls by name from that array). Single source for browser and Node.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.elianeCoreUtilities = api;
    }
})(function () {
    function registerCoreUtilities({ variables, utilities, getVariables }) {
        // the interpreter's transformer REBINDS the ambient `variables` object on
        // every compile, so utilities must write to the live object, not the one
        // captured at registration — callers pass getVariables for that; the
        // fallback covers wirings where the object is never rebound
        const resolveVariables = getVariables || (() => variables);

        function aZRotate({ min = 0, max = 10, integer = 1 }) {
            if (min > max) {
                throw new Error("invalid values for 'a_z_rotate', 'max' MUST be greater than 'min'");
            }
            if (integer < 0 || integer > 1 || integer - parseInt(integer) > 0) {
                throw new Error("invalid 'integer' value for 'a_z_rotate', allowed values -> 0 (no) or 1 (yes)");
            }
            const liveVariables = resolveVariables();
            if (integer) {
                liveVariables.random = Math.floor(Math.random() * (max - min + 1)) + min;
                return liveVariables.random;
            }
            const n = Math.random() * (max - min) + min;
            liveVariables.random = Math.random() > 0.9 ? max : n;
            return liveVariables.random;
        }

        utilities.push({ name: "a_z_rotate", function: aZRotate });
        return { aZRotate };
    }

    return { registerCoreUtilities };
});
