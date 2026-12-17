#!/bin/sh
set -eu
light="${1:?usage: import-screenshots.sh <light-dir> <dark-dir>}"
dark="${2:?usage: import-screenshots.sh <light-dir> <dark-dir>}"
out="$(cd "$(dirname "$0")/.." && pwd)/public/screens"
mkdir -p "$out"
for pair in home:01-home hand:03-hand round:04-round result:05-result rules:06-rules settings:07-settings sample-ping:s-ping-result sample-dragons:s-dragons-result; do
    name="${pair%%:*}"
    shot="${pair#*:}.png"
    sips --resampleWidth 600 -s format jpeg -s formatOptions 82 "$light/$shot" --out "$out/$name-light.jpg" >/dev/null
    sips --resampleWidth 600 -s format jpeg -s formatOptions 82 "$dark/$shot" --out "$out/$name-dark.jpg" >/dev/null
done
