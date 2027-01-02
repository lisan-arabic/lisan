#!/bin/bash
# all3.sh [сколько рядом] : все машины заново, построить, упаковать, проверить; итог /tmp/<имя>.log
cd "$(dirname "$0")"; export J=2; ls cars | sed -n 's/^\([a-z]*\)\.py$/\1/p' | xargs -P${1:-3} -I{} bash go3.sh {} > /tmp/all3.log 2>&1; echo готово >> /tmp/all3.log
