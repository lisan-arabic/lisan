#!/bin/bash
cd ~/w/soft; rm -f /tmp/code; node broker.cjs & BP=$!; T=58 ./s.sh net.cjs $1 A /tmp/code > /tmp/nA.txt 2>&1 & PA=$!; (while [ ! -f /tmp/code ]; do sleep .3; done; T=58 ./s.sh net.cjs $1 B /tmp/code > /tmp/nB.txt 2>&1) & PB=$!; wait $PA $PB; kill $BP; cat /tmp/nA.txt /tmp/nB.txt
