#!/bin/bash
pgrep Xvfb >/dev/null || (Xvfb :97 -screen 0 640x480x24 >/dev/null 2>&1 &) ; cd ~/w/soft; DISPLAY=:97 LIBGL_ALWAYS_SOFTWARE=1 timeout ${T:-110} node --max-old-space-size=6000 "$@"
