# YouTube to MP4: a link in, one MP4 with picture and sound out. Works on servers YouTube blocks.
FROM python:3.13-alpine

COPY pyproject.toml README.md LICENSE youtube_to_mp4_api.py /src/
RUN pip install --no-cache-dir /src && rm -r /src && adduser -D user && mkdir /videos && chown user /videos

USER user
WORKDIR /videos
ENTRYPOINT ["youtube-to-mp4-api"]
CMD ["--help"]
