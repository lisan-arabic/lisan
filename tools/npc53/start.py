import hashlib,urllib.request,sys,subprocess,os,webbrowser,threading,time
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
m=Path('model.gguf')
if not m.exists():
 print('Скачивание тестовой модели Qwen3 4B Instruct 2507, 2.5 ГБ')
 urllib.request.urlretrieve('https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf','download.tmp')
 with open('download.tmp','rb') as f:
  h=hashlib.sha256()
  for chunk in iter(lambda:f.read(1048576),b''):h.update(chunk)
 if h.hexdigest()!='3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597':sys.exit('Файл не прошёл проверку')
 os.replace('download.tmp',m)
threading.Timer(4,lambda:webbrowser.open('http://127.0.0.1:8753')).start()
subprocess.run([sys.executable,'server.py',str(m)],check=True)
