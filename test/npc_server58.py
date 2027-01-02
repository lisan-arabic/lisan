"""Проверка настоящего HTTP-обработчика с подставной Llama. Запуск после python3 build.py."""
import json, os, pathlib, socket, subprocess, sys, tempfile, time, urllib.request, urllib.error
root = pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as temp:
    pathlib.Path(temp, 'llama_cpp.py').write_text('''import json
class Llama:
 def __init__(self, **kw): pass
 def create_chat_completion(self, **kw):
  return {"choices":[{"message":{"content":json.dumps({"action":"chat","reply":"Проверка модели"})}}]}
''')
    s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
    token='x'*40; origin='https://lisan-arabic.github.io'
    env={**os.environ,'PYTHONPATH':temp,'PEREVAL_NPC_PORT':str(port),'PEREVAL_NPC_TOKEN':token,'PEREVAL_NPC_ORIGINS':origin}
    p=subprocess.Popen([sys.executable,str(root/'tools/npc53/server.py'),'mock.gguf'],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        assert p.stdout.readline().startswith('http://127.0.0.1')
        url=f'http://127.0.0.1:{port}/npc'
        def post(data, bearer=token, source=origin, method='POST'):
            headers={'Content-Type':'application/json','Origin':source}
            if bearer: headers['Authorization']='Bearer '+bearer
            req=urllib.request.Request(url,data=json.dumps(data).encode() if method=='POST' else None,headers=headers,method=method)
            try:
                with urllib.request.urlopen(req,timeout=3) as r:
                    return r.status,r.read(),r.headers
            except urllib.error.HTTPError as r: return r.code,r.read(),r.headers
        assert post({'ping':True},None)[0]==403
        assert post({'ping':True},'wrong')[0]==403
        assert post({'ping':True},token,'https://other.invalid')[0]==403
        assert post({'ping':True},None,f'http://127.0.0.1:{port}')[0]==403
        status,body,headers=post({'ping':True}); assert status==200 and json.loads(body)['ready'] and headers['Access-Control-Allow-Origin']==origin
        status,body,headers=post({},None,origin,'OPTIONS'); assert status==204 and 'Authorization' in headers['Access-Control-Allow-Headers']
        assert post({'messages':[{'role':'system','content':'test'}]})[0]==400
        status,body,_=post({'messages':[{'role':'system','content':'Игра'},{'role':'user','content':'Привет'}]})
        assert status==200 and json.loads(body)['reply']=='Проверка модели'
        print('OK: 8 HTTP-проверок, в том числе CORS, секрет и формат ответа')
    finally:
        p.terminate(); p.wait(timeout=5)
