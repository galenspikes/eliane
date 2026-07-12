const { execFileSync } = require("node:child_process");
const path = require("node:path");

/*
 * Without a paid Apple Developer ID, electron-builder finds no signing
 * identity and skips code signing entirely (logged as "skipped macOS
 * application code signing"). The hardenedRuntime/entitlements config in
 * package.json only takes effect *during* that signing step, so skipping it
 * means those settings are silently inert. macOS still requires arm64
 * binaries to carry some signature to execute, so the kernel applies its own
 * blank ad-hoc signature at first launch — zero entitlements, hardened
 * runtime off — and V8's JIT then crashes with SIGTRAP trying to allocate
 * executable memory (codeSigningTeamID shows up empty in the crash report).
 * Ad-hoc sign explicitly here, with hardened runtime and our entitlements,
 * so local/unsigned builds actually launch.
 */
module.exports = async function afterSign(context) {
    if (context.electronPlatformName !== "darwin") {
        return;
    }

    const appPath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
    const entitlementsPath = path.join(__dirname, "entitlements.mac.plist");

    execFileSync("codesign", [
        "--force",
        "--deep",
        "--sign", "-",
        "--options", "runtime",
        "--entitlements", entitlementsPath,
        appPath
    ], { stdio: "inherit" });
};
