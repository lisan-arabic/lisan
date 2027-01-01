#!/bin/bash
# Сборка APK без Android Studio. Нужны пакеты Ubuntu: aapt apksigner zipalign dalvik-exchange libandroid-23-java
# KEY=путь к ключу подписи, PASS_FILE=файл с паролем. Ключ не терять: без него телефон не примет обновление.
set -e
cd "$(dirname "$0")"; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; B=$(mktemp -d)
VER=${APK_VERSION:-$(python3 -c "import json;print(json.load(open('../release.json'))['v'])")}
sed "s/@VER@/$VER/g" AndroidManifest.xml > $B/AndroidManifest.xml
mkdir -p $B/assets $B/gen $B/obj; cp ../dist/Pereval.html $B/assets/game.html
aapt package -f -m -J $B/gen -M $B/AndroidManifest.xml -S res -I $JAR
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $JAR -d $B/obj $(find src $B/gen -name '*.java') 2>&1 | grep -v 'warning\|JAVA_TOOL' || true
dalvik-exchange --dex --min-sdk-version=24 --output=$B/classes.dex $B/obj 2>&1 | grep -v JAVA_TOOL || true
aapt package -f -M $B/AndroidManifest.xml -S res -A $B/assets -I $JAR -F $B/raw.apk
(cd $B && aapt add raw.apk classes.dex >/dev/null); zipalign -f 4 $B/raw.apk $B/al.apk
apksigner sign --ks "$KEY" --ks-pass file:"$PASS_FILE" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out ../dist/Pereval.apk $B/al.apk
echo OK $(stat -c %s ../dist/Pereval.apk) версия $VER
