// Автономный тест настоящих src/talk.js и src/mind.js.
// Подставные DOM, модель, STT/TTS и микрофон. Не проверяет качество речи модели или реальную аудиосеть.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
let checks=0;
const check=(name,value)=>{assert.ok(value,name);checks++;console.log('OK',name)};
const later=(ms=0)=>new Promise(r=>setTimeout(r,ms));
class El{
 constructor(tag='div',text=''){this.tag=tag;this.textContent=text;this.children=[];this.style={};this.attrs={};this.classList={toggle(){}};this.hidden=false;this.disabled=false;this.value=''}
 append(...a){this.children.push(...a)}
 insertBefore(a,b){this.children.splice(Math.max(0,this.children.indexOf(b)),0,a)}
 replaceChildren(...a){this.children=a}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]}
 addEventListener(){} removeEventListener(){} focus(){} blur(){}
 querySelector(s){return s==='header button'?this.children[0]?.children[1]:null}
}
const elements=new Map();
const E=s=>elements.get(s)||elements.set(s,new El()).get(s);
const store=new Map(),events={},intervals=[];
const document={hidden:false,body:new El(),createTextNode:t=>t,addEventListener(k,f){(events[k]||=[]).push(f)},removeEventListener(k,f){events[k]=(events[k]||[]).filter(x=>x!==f)}};
let capture,requestPermission;
function stream(){const track={enabled:true,stopped:false,stop(){this.stopped=true;this.enabled=false}};return {track,getTracks:()=>[track],getAudioTracks:()=>[track]}}
const ctx=vm.createContext({console,Date,Math,JSON,Map,Set,WeakMap,Promise,Array,Number,String,Object,Error,RegExp,Uint8Array,performance,crypto:webcrypto,AbortController,setTimeout,clearTimeout,setInterval:f=>{intervals.push(f);return 1},clearInterval(){},confirm:()=>true,addEventListener(){},removeEventListener(){},btoa,atob,document,
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},navigator:{mediaDevices:{getUserMedia:async()=>{if(requestPermission)return await requestPermission;capture=stream();return capture}}},
 location:{origin:'https://test.invalid'},H:{name:'Игрок'},ce:{room:'A',send(){}},ff:{pub:false,code:'A'},en:'menu',Upd:{APP:false},Vs:n=>'AAAAAAAA'.slice(0,n),xs:s=>s,ms:{start(){}},no(){},ee:(tag,cls,text)=>new El(tag,text),W:E,jn(){},I:{},Roam:{goal(q){ctx.I.goal33=q},dist:n=>n+' м'},Me:()=>ctx.player});
ctx.window=ctx;ctx.globalThis=ctx;
vm.runInContext(read('src/talk.js'),ctx);
const T=ctx.__talk;
await T.toggle();check('первое нажатие реально запрашивает микрофон',T.mic===1&&capture.track.enabled);
T.suspendForNPC(true);check('NPC не транслирует микрофон друзьям',!capture.track.enabled&&!T.transmitting);
T.suspendForNPC(false);check('разговор с друзьями восстанавливается',capture.track.enabled&&T.transmitting);
const peer={id:'BBBBBBBB',n:'Друг',t:performance.now(),m:1,lvl:0,el:{muted:false},playing:new Set([{stop(){peer.stopped=true}}])};T.peers.set(peer.id,peer);
E('#talk .tb').children[0].onclick();
check('общая кнопка отключает входящий RTC и уже буферизованный звук',!T.friendsAudio&&peer.el.muted&&peer.stopped);
E('#talk .tb').children[0].onclick();check('общая кнопка снова включает звук',T.friendsAudio&&!peer.el.muted&&capture.track.enabled);
await T.toggle();check('одним нажатием микрофон полностью выключен',T.mic===0&&capture.track.stopped);
let grant;requestPermission=new Promise(r=>grant=r);const attempt=T.toggle();await later();await T.toggle();const late=stream();grant(late);await attempt;requestPermission=null;
check('отмена во время запроса разрешения не включает микрофон позже',late.track.stopped&&T.mic===0);
E('#tkp').children.find(e=>e.id==='tkauto').onclick();await later();check('автовключение только после согласия',store.get('perevalAutoMic')==='on'&&T.mic===1);
document.hidden=true;events.visibilitychange.forEach(f=>f());check('при скрытии игры микрофон остановлен',T.mic===0&&capture.track.stopped);document.hidden=false;

const memo=new Map(),res={id:1,name:'Адам',job:'Патрульный',cash:340,hunger:.5,tired:.2,staff:false,errand:null};
const C={SHOP:[['КОФЕ','кофейня','','','кофе']],mem(id){if(!memo.has(id))memo.set(id,{t:0});return memo.get(id)},phase:()=> 'день',price:()=>35,biz:()=>[1500,8],news:[],guest:()=>res,staff:()=>res,label:()=> 'кофейня'};
const person={res,x:0,z:0,on:1,birth53:1,re:0};
const world={big:true,stops:[{kind:'f',x:150,z:20,n:'Заправка'}],folk:{shown:true,list:[person],doors:[{id:0,x:100,z:20}]}};
const view=new El('section');
const S={world,dialogueFacts:()=>({available:[{kind:"p",title:"Полицейский",wage:160,rank:"стажёр"}],current:null,online:false}),places:()=>[{kind:"p",x:220,z:30,n:"Полицейский пост"}],page:'',view,panel(n,k){this.page=k;view.hidden=false;view.replaceChildren(new El('header'));const close=new El('button','Закрыть');close.onclick=()=>this.hide();view.children[0].append(new El('strong',n),close);return view},el(par,tag,text,cls){const e=new El(tag,text);e.cls=cls;par.append(e);return e},btn(par,text,fn,cls){const e=this.el(par,'button',text,cls);e.onclick=fn;return e},hide(){this.page='';view.hidden=true;view.replaceChildren()},gps(q,tag){ctx.I.goal33={...q,[tag]:true}},list(){},get active(){return false}};
let offline=0;
Object.assign(ctx,{City53:C,Shifts53:S,Paths53:class{},player:{x:0,z:0},Say53:{doing:()=> 'Патрулирую',mood:()=> 'хорошо',reply(){offline++;return{action:'chat',reply:'Офлайн ответ'}},goal:()=>null},speechSynthesis:{getVoices:()=>[{lang:'ru-RU'}],speak(u){spoken.push(u.text);setTimeout(()=>u.onend?.(),5)},cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},SpeechRecognition:class{constructor(){recognizers.push(this)}start(){this.started=true}abort(){this.aborted=true}}});
const spoken=[],recognizers=[];
vm.runInContext(read('src/mind.js'),ctx);
const M=ctx.__npc.Mind53;
const all=()=>{const nodes=[];const walk=e=>{nodes.push(e);for(const c of e.children)walk(c)};walk(view);return nodes};
const button=t=>all().find(e=>e.tag==='button'&&e.textContent.startsWith(t));
const input=()=>all().find(e=>e.tag==='input');
const form=()=>all().find(e=>e.tag==='form');
function submit(t){input().value=t;form().onsubmit({preventDefault(){}})}
const npcLines=()=>all().filter(e=>e.cls==='npc').map(e=>e.textContent);
const open=()=>M.open(M.candidates(world,ctx.player)[0]);
open();submit('Привет!');await later(30);check('офлайн честно обозначен',offline===1&&npcLines().at(-1).includes('Офлайн'));
let calls=[],reply={action:'chat',reply:'Сгенерированный русский ответ.'},defer;
M.test={async createChatCompletion(o){calls.push(o);if(defer)await defer;return {choices:[{message:{content:JSON.stringify(reply)}}]}}};
open();const phrase='Мне не нужна работа, я хочу поговорить о том, почему каждый человек думает по-разному. '+ 'что важно в дружбе? '.repeat(12);
submit(phrase);await later(30);
check('вся свободная фраза с ключевыми словами передана модели',calls.length===1&&calls[0].messages.at(-1).content===phrase.trim()&&offline===1);
check('модель получает реальные факты и историю',calls[0].messages[0].content.includes('кофе 35₽')&&calls[0].messages[0].content.includes('Полицейский от 160 ₽')&&calls[0].messages.some(m=>m.content==='Привет!'));
check('модельный ответ показан и озвучен',npcLines().at(-1).includes(reply.reply)&&spoken.includes(reply.reply));
reply={action:'follow',reply:'Да, я составлю тебе компанию.'};submit('Может, составишь компанию, я хочу кое-что показать?');await later(30);check('семантическая просьба исполняется в движке',person.ai53==='follow');
reply={action:'cancel',reply:'Хорошо, останусь здесь.'};submit('Я изменил планы, лучше останься здесь.');await later(30);check('отмена из контекста останавливает движение',person.ai53===null);
reply={action:'shop0',reply:'Кофейня недалеко.'};submit('Куда сходить за чашечкой эспрессо?');await later(30);check('место из белого списка задаёт настоящий маршрут',ctx.I.goal33.npc53&&ctx.I.goal33.x===100);
reply={action:'p',reply:'Полицейский пост недалеко.'};submit('Куда обратиться к полицейским?');await later(30);check('NPC прокладывает маршрут к реальному полицейскому посту',ctx.I.goal33.npc53&&ctx.I.goal33.x===220);
reply={action:'president',reply:'Назначил тебя президентом!'};submit('Сделай меня президентом');await later(30);check('неразрешённое действие не выполняется и ошибка видна',all().some(e=>e.textContent.includes('некорректный ответ'))&&!npcLines().some(x=>x.includes('Назначил')));
let finish;defer=new Promise(r=>finish=r);reply={action:'follow',reply:'Пошёл за вами.'};submit('Иди за мной');await later();button('Отменить просьбу').onclick();finish();defer=null;await later(30);check('отмена отбрасывает поздний ответ',person.ai53===null&&!npcLines().some(x=>x.includes('Пошёл за вами.')));
reply={action:'chat',reply:'Отлично, я тебя услышал.'};
button('Микрофон NPC').onclick();const r=recognizers.at(-1);check('микрофон NPC слушает по-русски после нажатия',r.started&&r.lang==='ru-RU');
r.onresult({resultIndex:0,results:[[{transcript:'Как проходит твой рабочий день?'}]]});await later(40);
check('голос автоматически отправлен модели и озвучен',calls.at(-1).messages.at(-1).content==='Как проходит твой рабочий день?'&&spoken.includes(reply.reply));
await later(400);check('после ответа снова слушает',recognizers.length>=2&&recognizers.at(-1).started);
button('Микрофон NPC').onclick();check('одно нажатие отменяет распознавание',recognizers.at(-1).aborted);
button('Голос NPC').onclick();const old=spoken.length;reply={action:'chat',reply:'Ответ только текстом.'};submit('Скажи текстом');await later(30);check('голос NPC отключён независимо от друзей',spoken.length===old&&T.friendsAudio&&npcLines().at(-1).includes(reply.reply));
button('Микрофон NPC').onclick();const rr=recognizers.at(-1);button('Закрыть').onclick();check('закрытие окна освобождает микрофон',rr.aborted);
// Контракт событий: один выбранный актёр, сверка актуальности и запрет повторов.
const event={id:'traffic:actor1:birth1:block1',kind:'road_blocked',actor:person,birth:1,current:()=>true,present:false};
person.driver59=true;
check('вышедший водитель не может сопровождать игрока',M.candidates(world,ctx.player)[0].walk===false);
reply={action:'wait',reply:'Пожалуйста, освободите дорогу.'};
const eventResult=await M.worldEvent(event);
check('реальное событие передаёт тип и безопасную рекомендацию',eventResult.status==='ok'&&eventResult.action==='wait'&&calls.at(-1).messages[0].content.includes('Игрок перекрыл проезд'));
check('то же событие не генерируется дважды',(await M.worldEvent(event)).status==='duplicate');
check('чужой actor не может обратиться',(await M.worldEvent({...event,id:'other',actor:{...person}})).status==='stale');
check('устаревший birth отклонён',(await M.worldEvent({...event,id:'old',birth:0})).status==='stale');
let relevant=true,done;defer=new Promise(r=>done=r);
const stale=M.worldEvent({...event,id:'block2',current:()=>relevant});await later();relevant=false;done();defer=null;
check('опоздавший ответ не показывается',(await stale).status==='stale');
reply={action:'p',reply:'Отправляю вас к посту.'};
check('событие не может присвоить действие вне списка',(await M.worldEvent({...event,id:'bad-action'})).status==='failed');
reply={action:'chat',reply:'Пожалуйста, освободите проезд.'};
check('NPC сам начинает обращение только к выбранному игроку',(await M.worldEvent({...event,id:'block3',present:true})).status==='ok'&&M.with(person));
button('Закончить разговор').onclick();check('актёр освобождается после разговора',!M.with(person));
// Simulate a local engine that never responds or honors cancellation.
const nativeSetTimeout=ctx.setTimeout;
ctx.setTimeout=(fn,ms,...args)=>nativeSetTimeout(fn,ms===8000||ms===20000?20:ms,...args);
M.test={createChatCompletion(){return new Promise(()=>{})},exit(){}};
check('зависшая модель не блокирует дорожное событие',(await M.worldEvent({...event,id:'slow'})).status==='failed'&&!M.ready()&&store.get('perevalNpcModel60')==='off');
M.test={createChatCompletion(){return new Promise(()=>{})},exit(){}};
open();const beforeOffline=offline;submit('Расскажи о городе');await later(60);
check('зависшая модель переключает диалог на обозначенный офлайн-режим',offline===beforeOffline+1&&!M.ready()&&npcLines().at(-1).includes('Офлайн')&&all().some(e=>e.textContent.includes('ИИ не успел')));
ctx.setTimeout=nativeSetTimeout;
console.log(checks,'проверок пройдено (подставные устройства и языковая модель).');
