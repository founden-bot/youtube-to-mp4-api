# YouTube to MP4 API

Send a YouTube link, get one MP4 file with picture and sound, from 360p to 1080p or the best there is. A hosted REST API with ready
code for Python, Node.js, PHP and curl. There is no FFmpeg to install and no proxy to rent, and it works from a cloud server, where
YouTube answers most downloaders with "Sign in to confirm you're not a bot".

```python
import os
import requests

video = requests.post(
    "https://suprsonic.ai/v1/video/download",
    headers={"Authorization": f"Bearer {os.environ['SUPRSONIC_API_KEY']}"},
    json={"url": "https://www.youtube.com/watch?v=jNQXAC9IVRw", "quality": "1080", "format": "mp4"},
    timeout=180,
).json()["data"]
print(video["filename"], video["download_url"])  # the MP4, behind a link that works for an hour
```

[Get a key](https://suprsonic.ai/get-api-key?utm_source=youtube-to-mp4-api&utm_medium=readme): 25 free credits once your email is
confirmed, enough for 8 videos, and no card. After that $9 buys 500 credits once, 166 videos at $0.054 each, whatever their length or
quality. A video that does not come costs nothing.

## Save the files

```bash
pip install youtube-to-mp4-api
uvx suprsonic login     # once: opens the sign-in page. Or: export SUPRSONIC_API_KEY=omk_...

youtube-to-mp4-api "https://www.youtube.com/watch?v=jNQXAC9IVRw"
youtube-to-mp4-api links.txt --quality 720 --folder videos
youtube-to-mp4-api "https://www.youtube.com/playlist?list=PLUl4u3cNGP63EdVPNLG3ToM6LaEUuStEY" --first 10
```

It takes links, text files with one link a line, playlists and channels, three videos at a time. Run it again and it takes only what is new. The
same in your own code:

```python
from youtube_to_mp4_api import mp4

path = mp4("https://www.youtube.com/watch?v=jNQXAC9IVRw", folder="videos", quality="1080")
```

In Node.js the same tool is on [npm](https://www.npmjs.com/package/youtube-to-mp4-api):

```bash
npx youtube-to-mp4-api links.txt --folder videos
```

```js
import { mp4 } from "youtube-to-mp4-api";

const path = await mp4("https://www.youtube.com/watch?v=jNQXAC9IVRw", { folder: "videos", quality: "1080" });
```

In a container, with the files in the folder you are in:

```bash
docker run --rm --user "$(id -u)" -e SUPRSONIC_API_KEY -v "$PWD:/videos" suprsonicai/youtube-to-mp4-api "https://www.youtube.com/watch?v=jNQXAC9IVRw"
```

Neither package has a dependency. One video in [Node.js](https://github.com/founden-bot/youtube-to-mp4-api/blob/main/examples/mp4.mjs), [PHP](https://github.com/founden-bot/youtube-to-mp4-api/blob/main/examples/mp4.php) and [curl](https://github.com/founden-bot/youtube-to-mp4-api/blob/main/examples/mp4.sh) needs nothing but the language.

## Which quality?

<!-- sizes -->
The same 14-minute [talk](https://www.youtube.com/watch?v=arj7oStGLkU) at each, on 2026-12-29:

| You ask for | You get | Size | Ready after |
|---|---|---|---|
| `360` | 640 x 360 | 37.2 MB | 38 s |
| `480` | 854 x 480 | 40.1 MB | 75 s |
| `720` | 1280 x 720 | 81.6 MB | 58 s |
| `1080` | 1280 x 720, the best this video has | 81.6 MB | 85 s |
<!-- /sizes -->

All four are H.264 with AAC sound. Times differ from video to video, and `best` goes above 1080p where YouTube has it.

## One MP4 that plays everywhere

YouTube keeps the picture and the sound of anything sharper than 360p in two separate streams. That is why `pytube` hands you a
silent 1080p file and why `yt-dlp` asks for FFmpeg. This API joins them and answers with one file.

Up to 1080p it holds H.264 video and AAC sound wherever YouTube has them, which phones, browsers, PowerPoint and video editors all open. Above
1080p YouTube has only newer codecs, so `best` can bring VP9 or AV1. Ask for `1080` when the file has to open anywhere.

## The request

`POST https://suprsonic.ai/v1/video/download`

| Field | |
|---|---|
| `url` | A YouTube video, a Short or the recording of a live stream. TikTok, Instagram, Facebook, X, Vimeo and more than 1,000 other sites work the same way. |
| `quality` | `360`, `480`, `720` (default), `1080` or `best`. |
| `format` | `mp4` (default). `mp3` and `m4a` give the sound alone, for 2 credits. |
| `start_seconds`, `end_seconds` | Only this part, up to 180 seconds, exact. |
| `webhook_url` | An https address of yours that gets the file's link when it is ready, so nothing has to wait. |
| `job_id` | In place of `url`: collects a file that was still being made. |

A long video can take longer than the first answer does. It then says `"status": "processing"` with a `job_id` and
`retry_after_seconds`: send the `job_id` after that many seconds until it says `done`. Asking is free. Videos of up to 12 hours and
files of up to 2 GB work.

When there is no file, `error.message` says why in a sentence and `error.code` names it for your program: `video_not_found`,
`video_private`, `age_restricted`, `not_ready` (still live) and
[the others](https://suprsonic.ai/apis/video-download?utm_source=youtube-to-mp4-api&utm_medium=readme).

## Questions

**Does the official YouTube Data API give the MP4?** No. It has titles, statistics and playlists, and no method that returns a video.

**Can I do this for free?** On your own computer, yes: `yt-dlp -S vcodec:h264,res:1080,acodec:aac --merge-output-format mp4 <link>` with FFmpeg installed. On
a server YouTube often refuses the address. [yt-dlp-suprsonic](https://github.com/founden-bot/yt-dlp-suprsonic) keeps that same
command, free where YouTube answers, and takes only the refused videos through this API.

**I need only the sound.** [youtube-to-mp3-api](https://github.com/founden-bot/youtube-to-mp3-api) is the same call for MP3 and M4A.

**May I download any video?** Only what you have the right to: your own videos, those under a free licence, or those whose owner
agreed. YouTube's terms apply to you. Private, members-only, paid and copy-protected videos are not delivered.

More on [the API's own page](https://suprsonic.ai/compare/youtube-to-mp4-api?utm_source=youtube-to-mp4-api&utm_medium=readme), with a
video to try before you sign up. Made by [Suprsonic](https://suprsonic.ai/?utm_source=youtube-to-mp4-api&utm_medium=readme), not
affiliated with YouTube or Google. Questions: support@suprsonic.ai or the
[issues](https://github.com/founden-bot/youtube-to-mp4-api/issues). The examples are under the MIT license.

## Direct S3 / R2 Delivery, 50 Clips for 3 Credits & Credit Packs

- **Direct S3 / Cloudflare R2 / GCS upload (`upload_url`):** Stream finished MP4, MP3, or M4A files straight into your bucket (`npm install youtube-to-s3 youtube-to-r2` or `pip install youtube-to-s3`).
- **Frame-accurate clipping (`start_seconds` / `end_seconds`):** Cut up to **50 clips from one video within 24 hours for 3 credits total** (`npm install video-clip-suprsonic`).
- **Hosted Video MCP (Claude, Codex, Cursor, ChatGPT):** `https://suprsonic.ai/v1/mcp/video` ([Setup](https://suprsonic.ai/mcp?utm_source=github&utm_medium=readme&utm_campaign=yt-mp4-gh)).
- **Prepaid packs (valid 12 months, no subscription) & Pro plan (failed calls cost 0 credits):**
  - [Starter Pack ($9 once, 500 credits)](https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=github&utm_medium=readme&utm_campaign=yt-mp4-gh)
  - [Builder Pack ($25 once, 2,000 credits)](https://suprsonic.ai/get-api-key?buy_pack=builder_2000&utm_source=github&utm_medium=readme&utm_campaign=yt-mp4-gh)
  - [Pro Plan ($29/mo, 2,000 credits/mo, 7-day free trial)](https://suprsonic.ai/plans?plan=pro&utm_source=github&utm_medium=readme&utm_campaign=yt-mp4-gh)
