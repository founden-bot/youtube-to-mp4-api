#!/usr/bin/env bash
# A YouTube video as an MP4 file with curl and jq:  ./mp4.sh "https://www.youtube.com/watch?v=jNQXAC9IVRw" [360|480|720|1080|best]
set -euo pipefail
API=https://suprsonic.ai/v1/video/download
body=$(jq -n --arg url "$1" --arg quality "${2:-1080}" '{$url, $quality, format: "mp4"}')

while true; do
  answer=$(curl -sS --max-time 180 "$API" -H "Authorization: Bearer $SUPRSONIC_API_KEY" -H "Content-Type: application/json" -d "$body")
  if [ "$(jq -r .success <<<"$answer")" != true ]; then
    jq -r .error.message <<<"$answer" >&2
    exit 1
  fi
  [ "$(jq -r .data.status <<<"$answer")" = processing ] || break
  # A long one is still being made. Asking again is free.
  sleep "$(jq -r .data.retry_after_seconds <<<"$answer")"
  body=$(jq -c '{job_id: .data.job_id}' <<<"$answer")
done

file=$(jq -r .data.filename <<<"$answer")
curl -sS --fail -o "$file" "$(jq -r .data.download_url <<<"$answer")"
echo "$file, $(jq -r .credits_used <<<"$answer") credits"
