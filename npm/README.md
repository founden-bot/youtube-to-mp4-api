# YouTube to MP4 for Node.js

Give it a YouTube link, get one MP4 file with picture and sound, from 360p to 1080p or the best there is. No dependencies, no FFmpeg, no
proxy to rent, and it works from a cloud server, where YouTube answers most downloaders with "Sign in to confirm you're not a bot".

```bash
npm install youtube-to-mp4-api
npx suprsonic login     # once: opens the sign-in page. Or: export SUPRSONIC_API_KEY=omk_...
```

```js
import { mp4 } from "youtube-to-mp4-api";

const path = await mp4("https://www.youtube.com/watch?v=jNQXAC9IVRw", { folder: "videos", quality: "1080" });
```

[Get a key](https://suprsonic.ai/get-api-key?utm_source=youtube-to-mp4-api&utm_medium=npm): 25 free credits once your email is confirmed,
enough for 8 videos, and no card. After that $9 buys 500 credits once, 166 videos at $0.054 each, whatever their length or quality. A
video that does not come costs nothing.

## From the command line

```bash
npx youtube-to-mp4-api "https://www.youtube.com/watch?v=jNQXAC9IVRw"
npx youtube-to-mp4-api links.txt --quality 720 --folder videos
npx youtube-to-mp4-api "https://www.youtube.com/playlist?list=PLUl4u3cNGP63EdVPNLG3ToM6LaEUuStEY" --first 10
```

It takes links, text files with one link a line, playlists and channels, three videos at a time.

## In your code

| | |
|---|---|
| `mp4(url, { folder, quality, start, end })` | Saves the video and gives its path. |
| `mp4Link(url, { quality, start, end })` | Gives the file as `download_url`, a link that works for an hour: for a browser, a queue or your own storage. |
| `videosOf(url, { first })` | The links of a playlist or channel, up to 200, for 1 credit. |

`quality` is `360`, `480`, `720`, `1080` (default) or `best`. `start` and `end` take only that part, in seconds, up to 180 of them.
A long video takes a while to make; the functions wait for it, and videos of up to 12 hours work. A refusal throws an `Error` whose
`message` says why and whose `code` names it: `video_private`, `video_not_found`, `age_restricted`, `insufficient_credits` and
[the others](https://suprsonic.ai/apis/video-download?utm_source=youtube-to-mp4-api&utm_medium=npm).

TikTok, Instagram, Facebook, X, Vimeo and more than 1,000 other sites work with the same call.

## Questions

**Why is a 1080p file from ytdl-core silent?** YouTube keeps the picture and the sound of anything sharper than 360p in two separate
streams, and ytdl-core gives you one of them. This package asks an API that joins the two and hands back one file: H.264 with AAC up to
1080p wherever YouTube has them, which phones, browsers and editors all open.

**Can I do this for free?** On your own computer, yes: `yt-dlp` with FFmpeg installed. On a server YouTube often refuses the address, and
that is what this is for.

**I need only the sound.** [youtube-to-mp3-api](https://www.npmjs.com/package/youtube-to-mp3-api) saves MP3 and M4A.

**May I download any video?** Only what you have the right to: your own videos, those under a free licence, or those whose owner agreed.
YouTube's terms apply to you. Private, members-only, paid and copy-protected videos are not delivered.

The same for Python, PHP, curl and Docker is on [GitHub](https://github.com/founden-bot/youtube-to-mp4-api). More on
[the API's own page](https://suprsonic.ai/compare/youtube-to-mp4-api?utm_source=youtube-to-mp4-api&utm_medium=npm). Made by
[Suprsonic](https://suprsonic.ai/?utm_source=youtube-to-mp4-api&utm_medium=npm), not affiliated with YouTube or Google. MIT license.
