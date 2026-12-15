#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
branch=gh-pages
domain=hule.kairosaitech.com

if [ -n "$(git status --porcelain)" ] || [ -n "$(git status --porcelain --ignored -- public src)" ]; then
  echo "working tree is not clean" >&2
  exit 1
fi

npm run build
npm test

source_sha=$(git rev-parse --short HEAD)
work=$(mktemp -d)
cleanup() {
  git worktree remove --force "$work" 2>/dev/null || true
  rm -rf "$work"
  git worktree prune
  git branch -qD "deploy-$$" 2>/dev/null || true
}
trap cleanup EXIT

git fetch -q --prune origin
if git rev-parse -q --verify "refs/remotes/origin/$branch" >/dev/null; then
  git worktree add -q --detach "$work" "origin/$branch"
else
  git worktree add -q --detach "$work"
  git -C "$work" checkout -q --orphan "deploy-$$"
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
  git -C "$work" push origin "HEAD:refs/heads/$branch"
fi
