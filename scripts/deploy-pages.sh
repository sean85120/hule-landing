#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
branch=gh-pages
domain=hule.kairosaitech.com

if [ -n "$(git status --porcelain)" ]; then
  echo "working tree is not clean" >&2
  exit 1
fi

npm run build
npm test

source_sha=$(git rev-parse --short HEAD)
work=$(mktemp -d)
git fetch -q origin
if git ls-remote --exit-code --heads origin "$branch" >/dev/null; then
  git worktree add -q -B "$branch" "$work" "origin/$branch"
else
  git worktree add -q --detach "$work"
  git -C "$work" checkout -q --orphan "$branch"
  git -C "$work" rm -rfq .
fi

find "$work" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$work"/
touch "$work/.nojekyll"
echo "$domain" > "$work/CNAME"

git -C "$work" add -A
if git -C "$work" diff --cached --quiet; then
  echo "nothing to deploy"
else
  git -C "$work" commit -q -m "deploy $source_sha"
  git -C "$work" push origin "$branch"
fi
git worktree remove "$work"
