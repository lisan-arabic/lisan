#!/bin/bash
# go3.sh имя : построить, упаковать, проверить (несколько имён идут рядом)
cd "$(dirname "$0")"; export PYTHONPATH=. OMP_NUM_THREADS=${J:-4}; for n in "$@"; do (python3 run_car.py $n > /tmp/$n.log 2>&1 && python3 pack.py $n >> /tmp/$n.log 2>&1 && python3 check.py $n >> /tmp/$n.log 2>&1; grep -v "^$n кузов" /tmp/$n.log | cut -c1-${C:-230}) & done; wait
