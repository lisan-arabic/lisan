#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
src=android/icon-full.png
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
 convert "$src" -resize "${pair#*:}x${pair#*:}" -strip "PNG24:android/res/mipmap-${pair%:*}/ic_launcher.png"
done
convert "$src" -resize 432x432 -blur 0x12 \( "$src" -resize 288x288 \) -gravity center -composite -strip PNG24:android/res/mipmap-xxxhdpi/ic_bg.png
