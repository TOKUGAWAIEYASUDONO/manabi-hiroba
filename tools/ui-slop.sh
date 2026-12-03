#!/bin/sh
# 「AI が 作った ように 見える」所を、Impeccable の 検出器（.claude/skills/impeccable）で 数える。
#   sh tools/ui-slop.sh '#home' '#record' ...      （表示された 画面を PC と スマホの 大きさで しらべる）
#   sh tools/ui-slop.sh --file index.html          （ファイルの 書き方だけ しらべる）
# 利用データは 送らない（IMPECCABLE_NO_TELEMETRY=1）。サーバーは 127.0.0.1 だけで、終わると 止める。
# わざと そう している もの（おしこむ ボタンの かげ など）は docs/design/UI-GUIDELINES.md の「検出器との つきあい方」を 見る。
set -eu
cd "$(dirname "$0")/.."
export IMPECCABLE_NO_TELEMETRY=1 DO_NOT_TRACK=1
I=.claude/skills/impeccable/scripts/impeccable
if [ "${1:-}" = "--file" ]; then shift; exec "$I" detect "$@"; fi
[ $# -gt 0 ] || { echo "使い方: sh tools/ui-slop.sh '#home' ..."; exit 2; }
if [ -x /opt/pw-browsers/chromium ]; then   # クラウドの 作業場（root）では --no-sandbox が いる
  W="${TMPDIR:-/tmp}/hm-chrome-$$.sh"; printf '#!/bin/sh\nexec /opt/pw-browsers/chromium --no-sandbox "$@"\n' > "$W"; chmod +x "$W"
  export CHROME_PATH="$W" PUPPETEER_EXECUTABLE_PATH="$W"
fi
PORT=8123
python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null; [ -z "${W:-}" ] || rm -f "$W"' EXIT INT TERM
sleep 1
for h in "$@"; do for vp in 1366x768 390x844; do
  echo "== $h  ($vp)"
  "$I" detect --quiet --viewport "$vp" "http://127.0.0.1:$PORT/index.html$h" || [ $? -eq 2 ]
done; done
