import json,re,sys,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from llama_cpp import Llama
here=Path(__file__).resolve().parent
# свежая сборка dist/Pereval.html, иначе файл рядом с сервером
game=next((p for p in [here.parent.parent/'dist/Pereval.html',*sorted(here.glob('Pereval*.html'),reverse=True)] if p.exists()),None)
if not game:sys.exit('Нет файла игры: сначала python build.py или положите Pereval.html рядом')
found=re.search(rb'<!--PEREVAL (\d+)-->',game.read_bytes()[:4000])
ver=int(found[1]) if found else 1
model=Llama(model_path=sys.argv[1],n_ctx=2048,n_threads=4,verbose=False,chat_format="chatml")
lock=threading.Lock()
schema=dict(type="object",properties=dict(action=dict(type="string",enum="chat follow wait cancel resume work f g w s o v".split()),reply=dict(type="string")),required=["action","reply"],additionalProperties=False)
class Local(BaseHTTPRequestHandler):
 def send(self,data,kind):
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path in ('/','/index.html'):return self.send(game.read_bytes(),'text/html; charset=utf-8')
  # игра спрашивает обновление и фоновый файл: местному серверу обновлять нечего
  if path=='/version.json':return self.send(json.dumps({'v':ver,'notes':[]}).encode(),'application/json')
  if path=='/sw.js':return self.send(b'/* local */','text/javascript; charset=utf-8')
  self.send_error(404)
 def log_message(self,*a):pass
 def do_POST(self):
  if self.path!='/npc' or self.headers.get('Origin')!='http://127.0.0.1:8753' or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
  try:
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<12000:return self.send_error(400)
   msgs=json.loads(self.rfile.read(n))['messages']
   if len(msgs)>6 or any(m['role'] not in ('user','assistant','system') or len(m['content'])>1050 for m in msgs):return self.send_error(400)
   with lock:
    text=model.create_chat_completion(messages=msgs,max_tokens=100,temperature=.35,response_format={'type':'json_object','schema':schema})['choices'][0]['message']['content']
   self.send(json.dumps(json.loads(text)).encode(),'application/json')
  except Exception:self.send_error(422)
print('http://127.0.0.1:8753',flush=True)
ThreadingHTTPServer(('127.0.0.1',8753),Local).serve_forever()
