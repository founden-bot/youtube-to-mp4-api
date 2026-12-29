/** YouTube videos as MP4 files, with picture and sound. Nothing to install beside Node 18. */
import { createWriteStream, readFileSync } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const API = "https://suprsonic.ai/v1/video";
const AGENT = "youtube-to-mp4-api/node";
export const KEY_URL = "https://suprsonic.ai/get-api-key?utm_source=youtube-to-mp4-api&utm_medium=npm";

/** The key in SUPRSONIC_API_KEY, or the one `npx suprsonic login` keeps on this machine. */
export function savedKey() {
  const given = (process.env.SUPRSONIC_API_KEY ?? "").trim();
  if (given) return given;
  try {
    const root = (process.env.XDG_CONFIG_HOME ?? "").trim() || join(homedir(), ".config");
    return readFileSync(join(root, "suprsonic", "key"), "utf8").trim();
  } catch {
    return "";
  }
}

/** One request to the API. A refusal throws with the reason it gives, its `code` and its `status`. */
async function call(what, body, apiKey = savedKey()) {
  if (!apiKey) throw new Error(`Sign in with \`npx suprsonic login\`, or set SUPRSONIC_API_KEY. A free key gives 8 videos: ${KEY_URL}`);
  const response = await fetch(`${API}/${what}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "User-Agent": AGENT },
    body: JSON.stringify(body),
  });
  const answer = await response.json().catch(() => ({}));
  if (response.ok && answer.success) return answer.data;
  const error = answer.error ?? {};
  const said = [error.message ?? `HTTP ${response.status}`, error.payment_url].filter(Boolean).join(" ");
  throw Object.assign(new Error(said), { code: error.code ?? null, status: response.status });
}

/** The MP4 behind a link that works for an hour. */
export async function mp4Link(url, { quality = "1080", start, end, apiKey } = {}) {
  let data = await call("download", { url, quality, format: "mp4", start_seconds: start, end_seconds: end }, apiKey);
  while (data.status === "processing") {
    // A long video is still being made: asking again is free.
    await new Promise((again) => setTimeout(again, data.retry_after_seconds * 1000));
    data = await call("download", { job_id: data.job_id }, apiKey);
  }
  return data;
}

/** Saves one video and gives its path. The file has its own name only once it is whole. */
export async function mp4(url, { folder = ".", ...options } = {}) {
  const data = await mp4Link(url, options);
  const file = await fetch(data.download_url);
  if (!file.ok || !file.body) throw new Error(`The file did not come: HTTP ${file.status}`);
  await mkdir(folder, { recursive: true });
  const path = join(folder, basename(data.filename));
  try {
    await pipeline(Readable.fromWeb(file.body), createWriteStream(`${path}.part`));
  } catch (broken) {
    await rm(`${path}.part`, { force: true });
    throw broken;
  }
  await rename(`${path}.part`, path);
  return path;
}

/** The links of a playlist or channel, newest first for a channel. Costs 1 credit. */
export async function videosOf(url, { first = 50, apiKey } = {}) {
  return (await call("info", { url, max_videos: first }, apiKey)).videos.map((video) => video.url);
}
