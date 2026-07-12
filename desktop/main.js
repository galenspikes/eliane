/*
 * éliane desktop shell. Pure packaging — no engine/UI code lives here or gets
 * forked. It reuses the exact same static server as `npm start`
 * (scripts/serve.js) and points a BrowserWindow at it, so the desktop app and
 * the browser studio are always byte-for-byte the same app.
 */
const { app, BrowserWindow, Menu, shell } = require("electron");
const { resolveServeJsPath } = require("./resolve-serve-path");

const serveJsPath = resolveServeJsPath({
    isPackaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    dirname: __dirname
});
const { createRepoServer } = require(serveJsPath);

let server = null;
let mainWindow = null;

function startServer() {
    return new Promise((resolve, reject) => {
        server = createRepoServer();
        server.on("error", reject);
        server.listen(0, "127.0.0.1", () => resolve(server.address().port));
    });
}

function buildMenu() {
    const isMac = process.platform === "darwin";
    const template = [
        ...(isMac ? [{ role: "appMenu" }] : []),
        {
            label: "File",
            submenu: [isMac ? { role: "close" } : { role: "quit" }]
        },
        {
            label: "Edit",
            submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }]
        },
        {
            label: "View",
            submenu: [{ role: "reload" }, { role: "toggleDevTools" }, { type: "separator" }, { role: "resetZoom" }, { role: "togglefullscreen" }]
        },
        {
            label: "Help",
            submenu: [
                {
                    label: "éliane on GitHub",
                    click: () => shell.openExternal("https://github.com/galenspikes/eliane")
                }
            ]
        }
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow() {
    const port = await startServer();
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        title: "éliane",
        backgroundColor: "#111111",
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });
    mainWindow.setMenuBarVisibility(true);
    await mainWindow.loadURL(`http://127.0.0.1:${port}/ui/`);
}

app.whenReady().then(() => {
    buildMenu();
    createWindow();
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.on("before-quit", () => {
    if (server) {
        server.close();
    }
});

// surface renderer crashes/failed loads instead of a silent blank window
app.on("render-process-gone", (event, webContents, details) => {
    console.error("renderer process gone:", details.reason);
});
