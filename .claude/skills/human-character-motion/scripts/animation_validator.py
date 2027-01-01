"""Запускает движения водителя и судит по пределам: python3 animation_validator.py"""
import subprocess, os, json, re, sys
d = os.path.dirname(os.path.abspath(__file__)); o = subprocess.run(['node', d+'/../tests/validation/run.mjs'], capture_output=True, text=True).stdout; bad = 0
for l in o.splitlines():
    m = re.match(r'(.+?) (\{.*?\}) перехватов', l)
    if not m: continue
    w = json.loads(m[2]); e = [n for n, c in (('рука не дотянулась', w['miss'] > .02), ('запястье вывернуто', w['wrist'] > 80), ('локоть сложен', w['elbowMin'] < 40), ('кисть скачет', w['jump'] > 6), ('палец в ободе', w['pen'] < -8)) if c]; bad += bool(e); print('ОШИБКА' if e else 'ок', m[1], ', '.join(e), w)
sys.exit(bad > 0)
