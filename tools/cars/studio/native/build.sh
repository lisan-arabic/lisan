#!/bin/bash
cd "$(dirname "$0")"; for f in native rays simp; do [ -f $f.c ] && gcc -O3 -march=native -ffp-contract=off -fopenmp -shared -fPIC $f.c -o /tmp/st_$f.so -lm; done
