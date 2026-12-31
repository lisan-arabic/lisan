import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
p.t,n=re.subn(r'anisotropy = [48]\b',lambda m:'anisotropy = AF',p.t);print(n)
p.r('  // Для телефона у мира простой свет','  // Косая резкость текстур: на телефоне двух ступеней хватает.\n  AF = matchMedia("(pointer:coarse)").matches ? 2 : 6,\n  // Для телефона у мира простой свет')
p.save()
