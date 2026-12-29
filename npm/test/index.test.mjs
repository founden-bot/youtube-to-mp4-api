import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { mp4, videosOf } from "../index.js";

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

test("a long video is waited for and saved under its own name", async () => {
  const folder = await mkdtemp(join(tmpdir(), "mp4-"));
  const asked = [];
  globalThis.fetch = async (url, init) => {
    if (url === "https://files.test/talk") return new Response("the film");
    asked.push(JSON.parse(init.body));
    return json({ success: true, data: asked.length === 1
      ? { status: "processing", job_id: "vdl_1", retry_after_seconds: 0 }
      : { status: "done", download_url: "https://files.test/talk", filename: "../talk.mp4" } });
  };
  try {
    const path = await mp4("https://youtu.be/x", { folder, quality: "720", apiKey: "k" });
    assert.equal(path, join(folder, "talk.mp4")); // a name never leaves the folder
    assert.equal(await readFile(path, "utf8"), "the film");
    assert.deepEqual(await readdir(folder), ["talk.mp4"]);
    assert.deepEqual(asked, [{ url: "https://youtu.be/x", quality: "720", format: "mp4" }, { job_id: "vdl_1" }]);
  } finally {
    await rm(folder, { recursive: true });
  }
});

test("a refusal says why, with its code and where to pay", async () => {
  globalThis.fetch = async () => json({ success: false, error: { code: "insufficient_credits", message: "No credits left.", payment_url: "https://pay.test" } }, 402);
  await assert.rejects(mp4("https://youtu.be/x", { apiKey: "k" }), { message: "No credits left. https://pay.test", code: "insufficient_credits", status: 402 });
});

test("a playlist becomes its links", async () => {
  globalThis.fetch = async () => json({ success: true, data: { videos: [{ url: "https://youtu.be/a" }, { url: "https://youtu.be/b" }] } });
  assert.deepEqual(await videosOf("https://www.youtube.com/playlist?list=1", { apiKey: "k" }), ["https://youtu.be/a", "https://youtu.be/b"]);
});
