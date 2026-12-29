#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { KEY_URL, mp4, savedKey, videosOf } from "../index.js";

const USAGE = `youtube-to-mp4-api <link, playlist, channel or file with one link a line>...
  --quality  360, 480, 720, 1080 (default) or best
  --folder   where the files go (default: here)
  --first    how many videos of a playlist or channel, up to 200 (default 50)

Sign in with \`npx suprsonic login\`, or set SUPRSONIC_API_KEY. A free key gives 8 videos: ${KEY_URL}`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    quality: { type: "string", default: "1080" },
    folder: { type: "string", default: "." },
    first: { type: "string", default: "50" },
    help: { type: "boolean", short: "h" },
  },
});
if (values.help || !positionals.length || !savedKey()) {
  (values.help ? console.log : console.error)(USAGE);
  process.exit(values.help ? 0 : 2);
}

async function linksOf(asked) {
  if (existsSync(asked)) return readFileSync(asked, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("http"));
  if (/playlist\?|\/@|\/channel\//.test(asked)) return videosOf(asked, { first: Number(values.first) });
  return [asked];
}

const waiting = [];
for (const asked of positionals) waiting.push(...(await linksOf(asked).catch((refused) => fail(asked, refused))));
const links = [...new Set(waiting)];

function fail(link, refused) {
  // Private, deleted, not started yet: it costs nothing.
  console.error(`did not come: ${link}: ${refused.message}`);
  process.exitCode = 1;
  return [];
}

async function worker() {
  for (let link = links.shift(); link; link = links.shift()) {
    await mp4(link, { folder: values.folder, quality: values.quality }).then((path) => console.log(path), (refused) => fail(link, refused));
  }
}
await Promise.all([worker(), worker(), worker()]);
