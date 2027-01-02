"""python3 asm.py имя файл.jpg ширина сглаживание вид@6.1,18.1 вид@... : варианты машины рядом"""
import sys, pickle, re, numpy as np
from core import Mesh
src = open('run_car.py').read(); exec(src[src.index('def assemble'):src.index("if __name__")])
def load(n): P, E = pickle.load(open(f'/tmp/car_{n}.pkl', 'rb')); m = Mesh(); m.parts = P; return m, E
if __name__ == '__main__':
    import rt; from PIL import Image
    M, E = load(sys.argv[1]); im = []; W, ss = int(sys.argv[3]), int(sys.argv[4]); ca = {}
    for a in sys.argv[5:]:
        v, _, s = a.partition('@'); s = s or ''
        if s not in ca: ca[s] = rt.Scene(assemble(M, E, set(s.split(',')) if s else set()))
        im.append(Image.fromarray(ca[s].view(v, W, ss)))
    rt.join(im, sys.argv[2], 2 if W > 700 else 3)
