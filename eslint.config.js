const js = require("@eslint/js");
const globals = require("globals");
const prettier = require("eslint-config-prettier");

/*
 * Flat ESLint config. The engine library, CLIs and tests are plain Node
 * CommonJS and get the full recommended rule set with no-undef on. The browser
 * UI glue and the two big shared scripts (interpreter.js / functions_register.js)
 * intentionally resolve ambient globals shared across <script> tags / the vm
 * context — static no-undef analysis can't model that, so it's disabled for
 * those files only.
 */
module.exports = [
    {
        ignores: ["node_modules/**", "samples/**", "research/**", "desktop/node_modules/**", "desktop/dist/**", "desktop/build/**"]
    },
    js.configs.recommended,
    {
        // Node CommonJS: engine internals, CLIs, tests, scripts, the desktop shell, root config files
        files: ["engine/**/*.js", "cli/**/*.js", "tests/**/*.js", "scripts/**/*.js", "desktop/**/*.js", "*.config.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "commonjs",
            globals: { ...globals.node }
        },
        rules: {
            "no-unused-vars": "warn"
        }
    },
    {
        // UMD shared modules guard module/window with typeof — allow both worlds
        files: [
            "engine/shared/timeline.js",
            "engine/shared/audio-helpers.js",
            "engine/shared/core-utilities.js",
            "engine/shared/render-plan.js",
            "engine/shared/wav-encode.js",
            "engine/runtime/browser-runtime.js"
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "script",
            globals: { ...globals.node, ...globals.browser }
        }
    },
    {
        // Browser global scripts + vm/script-loaded shared files use ambient globals
        files: [
            "ui/js/**/*.js",
            "engine/shared/interpreter.js",
            "engine/shared/functions_register.js"
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "script",
            globals: { ...globals.browser }
        },
        rules: {
            // these files share state via ambient globals across scripts / the vm context,
            // and intentionally define helpers (e.g. reportError) that shadow Web API builtins.
            // interpreter.js / functions_register.js are kept verbatim, so we don't fight their style.
            "no-undef": "off",
            "no-redeclare": "off",
            "no-useless-escape": "off",
            "no-unused-vars": "warn"
        }
    },
    prettier
];
