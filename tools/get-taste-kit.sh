#!/bin/sh
# Taste Skill（Leonxlnx/taste-skill、MIT）の 重い 道具と 素材（約40MB）を、使う 時だけ 取りこむ。
# リポジトリには 本文と 資料だけ 入れて ある（.claude/skills/design-taste-frontend）。先生向けページ（sensei.html）などを
# この スキルの 検査つきで 作り直す 時に 走らせる。取りこんだ 物は コミットしない（.gitignore ずみ）。
set -eu
cd "$(dirname "$0")/.."
PIN=952435f63acece7d2fcb4b4d3c1786c1c43603e0
D=.claude/skills/design-taste-frontend
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
git clone -q https://github.com/Leonxlnx/taste-skill "$T/r"
git -C "$T/r" checkout -q "$PIN"
cp -r "$T/r/skills/taste-skill/assets" "$T/r/skills/taste-skill/scripts" "$D/"
echo "入れました: $D/assets と $D/scripts（$PIN）"
