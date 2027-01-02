import json,sys,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from llama_cpp import Llama
model=Llama(model_path=sys.argv[1],n_ctx=2048,n_threads=4,verbose=False,chat_format="chatml")
lock=threading.Lock()
schema=dict(type="object",properties=dict(action=dict(type="string",enum="chat follow wait cancel resume work f g w s o v".split()),reply=dict(type="string")),required=["action","reply"],additionalProperties=False)
class Local(BaseHTTPRequestHandler):
 def send(self,data,kind):
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  if self.path!='/':return self.send_error(404)
  self.send(Path('Pereval-53.html').read_bytes(),'text/html; charset=utf-8')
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
