const path = require("node:path");

/*
 * Without a paid Apple Developer ID, electron-builder finds no signing
 * identity and skips code signing entirely ("skipped macOS application code
 * signing"). The hardenedRuntime/entitlements config in package.json only
 * takes effect *during* that signing step, so skipping it left those
 * settings inert and the app crashed with a JIT SIGTRAP under Gatekeeper.
 *
 * A first fix here used a flat `codesign --deep --sign -`, which did apply
 * hardened runtime (confirmed via the crash report's codeSigningFlags) but
 * the app still crashed identically. `--deep` is documented by Apple as
 * unreliable for bundles as complex as Electron's — it ships several nested
 * helper .apps (GPU/Renderer/Plugin, under Contents/Frameworks) that need
 * signing inside-out in a specific order, which a single flat pass doesn't
 * guarantee. `npm start` (Electron's own official, already-signed binary,
 * untouched) launches fine, confirming the break is specifically in how the
 * packaged/rebranded/re-signed bundle is signed. Use @electron/osx-sign —
 * the same library electron-builder itself uses for real Developer ID
 * builds — so nested content signs correctly, just with an ad-hoc identity.
 */
module.exports = async function afterSign(context) {
    if (context.electronPlatformName !== "darwin") {
        return;
    }

    const { signAsync } = require("@electron/osx-sign");
    const appPath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
    const entitlementsPath = path.join(__dirname, "entitlements.mac.plist");

    await signAsync({
        app: appPath,
        identity: "-",
        "identity-validation": false,
        hardenedRuntime: true,
        entitlements: entitlementsPath,
        entitlementsInherit: entitlementsPath
    });
};
