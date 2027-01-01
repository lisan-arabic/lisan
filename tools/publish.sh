#!/bin/bash
# Выпуск: tools/publish.sh путь_к_клону_репозитория. Сначала python3 build.py.
set -e
P=$(cd "$(dirname "$0")/.." && pwd); R=$1; V=$(python3 -c "import json;print(json.load(open('$P/release.json'))['v'])")
T=$(mktemp -d); cd "$R"; git fetch -q origin
git worktree add -q --detach "$T/a" origin/pereval; git worktree add -q --detach "$T/b" origin/main
cp "$P"/dist/site/* "$T/a/"; [ -f "$P/dist/Pereval.apk" ] && cp "$P/dist/Pereval.apk" "$T/a/"
D="$T/b/pereval"; mkdir -p "$D/play"; cp "$P"/web/* "$D/"; cp "$P"/dist/site/icon-*.png "$D/"; cp "$T/a/Pereval.apk" "$D/Pereval.apk"
cp "$P"/dist/site/* "$D/play/"; rm -f "$D/play/Pereval.html" "$D/play/_headers"
for x in "a pereval" "b main"; do set -- $x; cd "$T/$1"; git add -A; git diff --cached --quiet || git commit -qm "Перевал $V"; git push -q origin HEAD:$2; done
cd "$R"; git worktree remove --force "$T/a"; git worktree remove --force "$T/b"; echo "выпущено $V"
