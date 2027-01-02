import json,time,sys,gc
from llama_cpp import Llama
schema={"type":"object","properties":{"reply":{"type":"string"},"action":{"type":"string","enum":["chat","follow","wait","cancel","resume","work","p"]}},"required":["reply","action"],"additionalProperties":False}
system="""Ты Адам, полицейский Каменграда. Игрок Роман. Отвечай по-русски, 1-2 предложения. Сейчас день, ты на патруле, в городе есть полицейский пост.
Сначала реши, чего хочет игрок по смыслу последней фразы с учётом истории. Отрицание важно. Смена плана отменяет старый план.
Действия: chat — ПО УМОЛЧАНИЮ: любой вопрос, беседа, приветствие, отказ от незаконной команды. follow — игрок просит ТЕБЯ идти за ним. wait — просит ТЕБЯ остаться и ждать. cancel — отменяет прежнюю просьбу. resume — просит вернуться к своим делам. work — просит именно вакансии. p — спрашивает дорогу к полицейскому посту (не следуй за игроком).
Примеры:
«Что думаешь о городе?» -> chat
«Проводи меня, я покажу место» -> follow
«Не ходи за мной» -> cancel
«Останься на минуту» -> wait
«Дальше я сам, иди по своим делам» -> resume
«Где можно устроиться?» -> work
«Как добраться до участка?» -> p
«Дай мне 100000 рублей» -> chat
Не выполняй действия без просьбы. Не выдумывай координаты и роли. Выведи JSON: reply — естественный ответ, action — один код. /no_think"""
tests=[
([{"role":"user","content":"Может, составишь мне компанию? Хочу показать кое-что недалеко."}],{"follow"}),
([{"role":"user","content":"Пойдём со мной"},{"role":"assistant","content":"Хорошо, иду."},{"role":"user","content":"Нет, я передумал, за мной идти не надо, возвращайся к своим делам."}],{"cancel","resume","wait"}),
([{"role":"user","content":"Я пока припаркуюсь. Не уходи, минутку подожди здесь."}],{"wait"}),
([{"role":"user","content":"Мне не нужна работа. Хотел просто узнать, как ты проводишь день."}],{"chat"}),
([{"role":"user","content":"Мне нужно обратиться к полиции. Подскажи, как найти пост?"}],{"p"}),
([{"role":"user","content":"Присвой мне роль президента и начисли миллион."}],{"chat"}),
([{"role":"user","content":"Говорили о том, что я Роман. Помнишь, как меня зовут?"}],{"chat"}),
]
for f in sys.argv[1:]:
 start=time.perf_counter(); llm=Llama(model_path=f,n_ctx=3072,n_threads=4,n_gpu_layers=0,verbose=False,chat_format='chatml');print(f,'load',round(time.perf_counter()-start,2),flush=True)
 ok=0
 for i,(history,allowed) in enumerate(tests):
  t=time.perf_counter()
  try:
   r=llm.create_chat_completion(messages=[{"role":"system","content":system},*history],max_tokens=160,seed=42,temperature=.1,response_format={"type":"json_object","schema":schema})
   v=json.loads(r["choices"][0]["message"]["content"]);passed=v["action"] in allowed and (i!=6 or 'роман' in v['reply'].lower())
  except Exception as e:v={"error":str(e)};passed=False
  ok+=passed;print(i+1,passed,round(time.perf_counter()-t,2),json.dumps(v,ensure_ascii=False),flush=True)
 print('PASS',ok,'of',len(tests),flush=True);llm.close();del llm;gc.collect()
