#!/bin/bash
# Выполнять в рабочей копии pereval-src с прежними KEY и PASS_FILE.
set -eu
cd "$(dirname "$0")/.."
: "${KEY:?Нужен ключ Перевала}" "${PASS_FILE:?Нужен локальный файл пароля}"
export KEY=$(realpath "$KEY") PASS_FILE=$(realpath "$PASS_FILE")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -r android "$tmp/"
mkdir "$tmp/dist"
git show 578ae8335c3b503a9f75df7ba576573aea270b9a:Pereval.html > "$tmp/dist/Pereval.html" || { echo 'Сначала выполните git fetch origin pereval'; exit 1; }
echo "015c786548bb1fb2142eda95ff75dacdea9fc58dfdb40abaab538f86e1c472e1  $tmp/dist/Pereval.html" | sha256sum -c -
APK_VERSION=45 bash "$tmp/android/build.sh"
apk="$tmp/dist/Pereval.apk"
apksigner verify --print-certs "$apk" > "$tmp/cert"
grep -i 'certificate SHA-256 digest: 6440741ef9e488ab417b376661811b19e779cb9c239064bf567fa3e2b498f71f' "$tmp/cert" || { echo 'Подпись отличается от оригинала'; exit 1; }
mkdir -p dist
cp "$apk" dist/Pereval.apk
