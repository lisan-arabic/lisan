#!/bin/bash
# mkcar.sh имя : раскрой, тени, упаковка в assets/c-<имя>.bin
set -e; cd "$(dirname "$0")"; PYTHONPATH=. python3 run_car.py $1 | cut -c1-60; python3 bake2.py $1 | tail -1; node ../pack.mjs $1
