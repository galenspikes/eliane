const path = require("node:path");

/*
 * Without a paid Apple Developer ID, electron-builder finds no signing
 * identity and skips code signing entirely. macOS still requires arm64
 * binaries to carry some signature to run, so an unsigned build launches
 * under a kernel-applied blank ad-hoc signature. Sign explicitly here, with
 * hardened runtime and our entitlements, using @electron/osx-sign (the same
 * library electron-builder itself uses for real Developer ID builds) rather
 * than a flat `codesign --deep`, which Apple documents as unreliable for
 * bundles as complex as Electron's nested helper .apps.
 *
 * (Note: an early JIT SIGTRAP crash on this project turned out to be caused
 * by productName containing an accented character, not by signing at all —
 * see the productName comment in package.json. This hook's signing is still
 * correct/worth keeping: it's required for eventual notarization.)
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
