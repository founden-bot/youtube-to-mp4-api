"""YouTube videos as MP4 files, from Python or the command line. This one file needs nothing but Python:

    youtube-to-mp4-api "https://www.youtube.com/watch?v=jNQXAC9IVRw"
    youtube-to-mp4-api links.txt --quality 720 --folder videos
    youtube-to-mp4-api "https://www.youtube.com/playlist?list=PLUl4u3cNGP63EdVPNLG3ToM6LaEUuStEY" --first 10

    from youtube_to_mp4_api import mp4
    path = mp4("https://www.youtube.com/watch?v=jNQXAC9IVRw", folder="videos", quality="1080")

It takes links, text files with one link a line, playlists and channels (listing one costs 1 credit). Run it again for a list that
grew: what the folder has already is not asked for twice.
"""

import argparse
import json
import os
import shutil
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

API = "https://suprsonic.ai/v1/video"
KEY_PAGE = "https://suprsonic.ai/get-api-key?utm_source=youtube-to-mp4-api&utm_medium=cli"


def key() -> str:
    """The key in SUPRSONIC_API_KEY, or the one `uvx suprsonic login` keeps on this machine."""
    if given := os.environ.get("SUPRSONIC_API_KEY", "").strip():
        return given
    try:
        root = Path(os.environ.get("XDG_CONFIG_HOME") or Path.home() / ".config")
        return (root / "suprsonic" / "key").read_text(encoding="utf-8").strip()
    except (OSError, ValueError, RuntimeError):
        return ""


def call(what: str, body: dict) -> dict:
    """One request to the API. A refusal raises with the reason it gives."""
    request = urllib.request.Request(f"{API}/{what}", json.dumps(body).encode(), {
        "Authorization": f"Bearer {key()}",
        "Content-Type": "application/json",
        "User-Agent": "youtube-to-mp4-api/python",
    })
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            return json.load(response)["data"]
    except urllib.error.HTTPError as refused:
        error = (json.load(refused).get("error") or {}) if "json" in refused.headers.get("Content-Type", "") else {}
        said = error.get("message") or f"HTTP {refused.code}"
        raise RuntimeError(f"{said} {error['payment_url']}" if error.get("payment_url") else said) from None


def mp4(url: str, folder: str | Path = ".", quality: str = "1080") -> Path:
    """Saves one video and returns where. The file has its own name until it is whole."""
    Path(folder).mkdir(parents=True, exist_ok=True)  # before the call: a folder that cannot be made costs nothing
    data = call("download", {"url": url, "quality": quality, "format": "mp4"})
    while data["status"] == "processing":  # a long video: asking again is free
        time.sleep(data["retry_after_seconds"])
        data = call("download", {"job_id": data["job_id"]})
    path = Path(folder) / data["filename"]
    part = path.with_suffix(".part")
    with urllib.request.urlopen(data["download_url"], timeout=120) as response, part.open("wb") as file:
        shutil.copyfileobj(response, file)
    part.replace(path)
    return path


def links_of(asked: str, first: int) -> list[str]:
    if Path(asked).is_file():
        return [line.strip() for line in Path(asked).read_text(encoding="utf-8").splitlines() if line.strip().startswith("http")]
    if "playlist?" in asked or "/@" in asked or "/channel/" in asked:
        return [video["url"] for video in call("info", {"url": asked, "max_videos": first})["videos"]]
    return [asked]


def main() -> int:
    parser = argparse.ArgumentParser(prog="youtube-to-mp4-api", description="YouTube videos as MP4 files")
    parser.add_argument("what", nargs="+", help="links, files with one link a line, playlists or channels")
    parser.add_argument("--quality", default="1080", choices=["360", "480", "720", "1080", "best"])
    parser.add_argument("--folder", default=".")
    parser.add_argument("--first", type=int, default=50, help="how many videos of a playlist or channel, up to 200")
    options = parser.parse_args()
    if not key():
        parser.error(f"sign in with `uvx suprsonic login`, or set SUPRSONIC_API_KEY. A free key gives 8 videos: {KEY_PAGE}")

    folder = Path(options.folder)
    folder.mkdir(parents=True, exist_ok=True)
    kept = folder / ".saved.json"
    saved = json.loads(kept.read_text()) if kept.exists() else {}
    links = [link for link in dict.fromkeys(link for asked in options.what for link in links_of(asked, options.first))
             if not (folder / saved.get(f"{link} {options.quality}", "/")).is_file()]

    def one(link: str) -> bool:
        try:
            path = mp4(link, folder, options.quality)
        except (RuntimeError, OSError) as refused:  # private, deleted, not started yet: it costs nothing
            print(f"did not come: {link}: {refused}", file=sys.stderr, flush=True)
            return False
        saved[f"{link} {options.quality}"] = path.name
        print(f"{path}  {path.stat().st_size / 1e6:.1f} MB", flush=True)
        return True

    with ThreadPoolExecutor(3) as at_once:
        came = list(at_once.map(one, links))
    kept.write_text(json.dumps(saved, indent=1))
    return 0 if all(came) else 1


if __name__ == "__main__":
    sys.exit(main())
