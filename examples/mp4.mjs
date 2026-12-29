// A YouTube video as an MP4 file, in Node.js 18 or newer, with nothing to install:
//   node mp4.mjs "https://www.youtube.com/watch?v=jNQXAC9IVRw" 1080
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

async function call(body) {
  const response = await fetch("https://suprsonic.ai/v1/video/download", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.SUPRSONIC_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const answer = await response.json();
  if (!answer.success) throw new Error(answer.error?.message ?? `HTTP ${response.status}`);
  return answer.data;
}

export async function mp4(url, quality = "1080") {
  let data = await call({ url, quality, format: "mp4" });
  while (data.status === "processing") { // a long one: asking again is free
    await new Promise((done) => setTimeout(done, data.retry_after_seconds * 1000));
    data = await call({ job_id: data.job_id });
  }
  const file = await fetch(data.download_url);
  if (!file.ok) throw new Error(`The file answered HTTP ${file.status}`);
  await pipeline(Readable.fromWeb(file.body), createWriteStream(data.filename));
  return data;
}

const [url, quality] = process.argv.slice(2);
if (url) {
  const { filename, duration_seconds } = await mp4(url, quality);
  console.log(`${filename}, ${duration_seconds} s`);
}
