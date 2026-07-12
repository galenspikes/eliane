const { execFileSync } = require("node:child_process");
const path = require("node:path");

/*
 * Without a paid Apple Developer ID, electron-builder finds no signing
 * identity and skips code signing entirely. macOS still requires arm64
 * binaries to carry some signature to run, so sign explicitly here, with
 * hardened runtime and our entitlements.
 *
 * A first version of this hook used @electron/osx-sign (the library
 * electron-builder itself uses for real Developer ID builds). It resolved
 * the JIT SIGTRAP crash this project hit (that turned out to be caused by
 * an accented productName, not signing at all -- see package.json), but on
 * a clean rebuild it left the app unable to launch at all: dyld refused to
 * load the nested Electron Framework, reporting "different Team IDs"
 * between the outer app's ad-hoc signature and the framework's own
 * original signature -- osx-sign signed the outer .app but didn't
 * consistently re-sign everything nested inside it. `codesign --deep
 * --force` forcibly re-signs every nested binary (frameworks, helpers)
 * with the identical ad-hoc identity, guaranteeing every Mach-O image in
 * the bundle carries the same (empty) team ID.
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
