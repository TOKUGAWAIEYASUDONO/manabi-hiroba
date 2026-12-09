#!/bin/sh
# ぼうけんたいの 効果音を 1つ 足す／入れかえる。
# Lumina SFX（https://github.com/LuminaBench/lumina-sfx）は この リポジトリの 外に 置く（音の 素材集そのものは 再配布 禁止のため、ここには 入れない）。
#   git clone --depth 1 https://github.com/LuminaBench/lumina-sfx.git ../lumina-sfx
#   node ../lumina-sfx/scripts/search.mjs --intent "card flip" --limit 8   # さがす
#   sh tools/bouken-oto.sh ../lumina-sfx <音の名前> <Lumina の id> ["ffmpeg の フィルタ（短く 切る 時など）"]
# できた vendor/audio/bouken/<音の名前>-1〜3.mp3 を、apps/bouken/oto.js の NAMES（大きさ）と EV / CARD_* に 書く。
# 最後に vendor/THIRD-PARTY-LICENSES.txt に 1行 足して node tools/check-vendor-hashes.js --write。
set -e
L=$1; K=$2; ID=$3; EXTRA=$4
[ -n "$L" ] && [ -n "$K" ] && [ -n "$ID" ] || { sed -n 2,9p "$0"; exit 1; }
OUT=$(cd "$(dirname "$0")/.." && pwd)/vendor/audio/bouken; TMP=$(mktemp -d)
node "$L/scripts/install-sfx.mjs" "$ID" --engine wav --dest "$TMP" >/dev/null
mkdir -p "$OUT"
for i in 1 2 3; do
  f="$TMP/audio/$ID-0$i.wav"
  pk=$(ffmpeg -hide_banner -nostats -i "$f" -af "${EXTRA:+$EXTRA,}volumedetect" -f null - 2>&1 | grep max_volume | awk '{print $5}')
  g=$(awk "BEGIN{print -3-($pk)}")
  ffmpeg -hide_banner -loglevel error -y -i "$f" -af "${EXTRA:+$EXTRA,}volume=${g}dB" -ac 1 -ar 44100 -b:a 80k "$OUT/$K-$i.mp3"
done
rm -rf "$TMP"; echo "OK: vendor/audio/bouken/$K-1〜3.mp3（$ID）"
