"""Локальный сервер GGUF. По умолчанию только 127.0.0.1.
Для телефона: HTTPS reverse proxy на этот процесс, длинный секрет и явный CORS.
Запуск: python server.py /path/model.gguf
"""
import hmac, json, os, re, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from llama_cpp import Llama

here = Path(__file__).resolve().parent
game = next((p for p in [here.parent.parent/'dist/Pereval.html', *sorted(here.glob('Pereval*.html'), reverse=True)] if p.exists()), None)
if not game:
    sys.exit('Нет файла игры: сначала python build.py или положите Pereval.html рядом')
found = re.search(rb'<!--PEREVAL (\d+)-->', game.read_bytes()[:4000])
ver = int(found[1]) if found else 1
host = os.getenv('PEREVAL_NPC_BIND', '127.0.0.1')
port = int(os.getenv('PEREVAL_NPC_PORT', '8753'))
token = os.getenv('PEREVAL_NPC_TOKEN', '')
origins = {x.strip() for x in os.getenv('PEREVAL_NPC_ORIGINS', '').split(',') if x.strip()}
local = 'http://127.0.0.1:' + str(port)
if origins and (len(token) < 32 or any(not x.startswith('https://') or '*' in x for x in origins)):
    sys.exit('Для внешних клиентов нужны HTTPS origin и секрет не короче 32 символов')
if host not in ('127.0.0.1', '::1', 'localhost') and len(token) < 32:
    sys.exit('Внешний bind запрещён без длинного секрета')
model = Llama(model_path=sys.argv[1], n_ctx=4096,
              n_threads=int(os.getenv('PEREVAL_NPC_THREADS', '4')),
              n_gpu_layers=int(os.getenv('PEREVAL_NPC_GPU_LAYERS', '0')),
              verbose=False, chat_format="chatml")
lock = threading.Lock()
actions = "chat follow wait cancel resume work f g w s o v p".split()+["shop"+str(i) for i in range(12)]
def schema_for(allowed):
    return dict(type="object", properties=dict(reply=dict(type="string"), action=dict(type="string", enum=allowed)), required=["reply","action"], additionalProperties=False)


class Server(BaseHTTPRequestHandler):
    def allowed(self):
        origin = self.headers.get('Origin', '')
        if not token:
            return origin == local
        if origin not in origins|{local}:
            return False
        auth = self.headers.get('Authorization', '')
        return hmac.compare_digest(auth.encode(), ('Bearer '+token).encode())
    def cors(self):
        origin = self.headers.get('Origin', '')
        if origin in origins|{local}:
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
    def send(self, data, kind, code=200):
        self.send_response(code)
        self.cors()
        self.send_header('Content-Type', kind)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def json(self, obj, code=200):
        self.send(json.dumps(obj, ensure_ascii=False).encode(), 'application/json; charset=utf-8', code)
    def do_OPTIONS(self):
        if self.path != '/npc' or self.headers.get('Origin') not in origins|{local}:
            return self.send_error(403)
        self.send_response(204); self.cors()
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Max-Age', '600')
        self.end_headers()
    def do_GET(self):
        path = self.path.split('?')[0]
        if path in ('/', '/index.html'):
            return self.send(game.read_bytes(), 'text/html; charset=utf-8')
        if path == '/version.json':
            return self.json({'v':ver,'notes':[]})
        if path == '/sw.js':
            return self.send(b'/* local */','text/javascript; charset=utf-8')
        self.send_error(404)
    def log_message(self, *a):
        # Не сохранять пользовательские реплики, адреса или заголовки доступа.
        pass
    def do_POST(self):
        if self.path != '/npc' or not self.allowed() or self.headers.get('Content-Type','').split(';')[0] != 'application/json':
            return self.json({'error':'Доступ запрещён'},403)
        try:
            n = int(self.headers.get('Content-Length','0'))
            if not 0 < n < 28000:
                return self.json({'error':'Размер запроса'},400)
            data = json.loads(self.rfile.read(n))
            if data == {'ping':True}:
                return self.json({'ready':True})
            msgs = data['messages']
            allowed = data.get('allowed', actions)
            if not isinstance(allowed,list) or not 1<=len(allowed)<=len(actions) or any(not isinstance(a,str) or a not in actions for a in allowed) or 'chat' not in allowed:
                return self.json({'error':'Недопустимые действия'},400)
            if not isinstance(msgs,list) or not 2<=len(msgs)<=11 or msgs[0]['role']!='system' or len(msgs[0]['content'])>4500 or any(m['role'] not in ('user','assistant') or not isinstance(m['content'],str) or len(m['content'])>800 for m in msgs[1:]):
                return self.json({'error':'Неверная история'},400)
        except (KeyError,ValueError,TypeError):
            return self.json({'error':'Неверный запрос'},400)
        # Не копить очередь тяжёлых запросов. Клиент может повторить позднее.
        if not lock.acquire(blocking=False):
            return self.json({'error':'Нейросеть занята'},429)
        try:
            text = model.create_chat_completion(messages=msgs,max_tokens=96,temperature=.15,response_format={'type':'json_object','schema':schema_for(allowed)})['choices'][0]['message']['content']
            result = json.loads(text)
            if result.get('action') not in allowed or not isinstance(result.get('reply'),str) or len(result['reply'])>650:
                return self.json({'error':'Неверный формат модели'},422)
            self.json(result)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            self.json({'error':'Нейросеть не ответила'},422)
        finally:
            lock.release()

print(local,flush=True)
ThreadingHTTPServer((host,port),Server).serve_forever()
