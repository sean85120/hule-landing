#!/bin/sh
set -eu
src="${1:?usage: make-icons.sh <1024px AppIcon.png>}"
out="$(dirname "$0")/../public"
sips -z 180 180 "$src" --out "$out/apple-touch-icon.png" >/dev/null
sips -z 512 512 "$src" --out "$out/icon-512.png" >/dev/null
