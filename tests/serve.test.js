const test = require("node:test");
const assert = require("node:assert/strict");
const { createRepoServer } = require("../scripts/serve");

async function withServer(run) {
    const server = createRepoServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
        await run(base);
    } finally {
        server.close();
    }
}

test("serves the UI with the right content type", async () => {
    await withServer(async (base) => {
        const res = await fetch(`${base}/ui/`);
        assert.equal(res.status, 200);
        assert.match(res.headers.get("content-type"), /text\/html/);
        assert.match(await res.text(), /éliane/);
    });
});

test("serves engine scripts and the sample index", async () => {
    await withServer(async (base) => {
        const engine = await fetch(`${base}/engine/shared/timeline.js`);
        assert.equal(engine.status, 200);
        assert.match(engine.headers.get("content-type"), /javascript/);
        const samples = await fetch(`${base}/samples/samples.json`);
        assert.equal(samples.status, 200);
        assert.ok(Array.isArray((await samples.json()).urls));
    });
});

test("missing files 404 and path traversal is refused", async () => {
    await withServer(async (base) => {
        assert.equal((await fetch(`${base}/no/such/thing.js`)).status, 404);
        // plain ../ segments are normalized away by URL parsing before the
        // handler runs; the vector that reaches the guard is encoded slashes,
        // which only expand at the handler's decodeURIComponent
        assert.equal((await fetch(`${base}/ui%2F..%2F..%2F..%2Fetc%2Fpasswd`)).status, 403);
    });
});
