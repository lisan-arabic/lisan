import {createRequire} from 'module';const q=createRequire(import.meta.url);import http from 'http';
const A=q('aedes');const {WebSocketServer,createWebSocketStream}=q('ws');
const a=A.Aedes?.createBroker?await A.Aedes.createBroker():(A.default||A)();
for(const port of[9001,9002]){const s=http.createServer();new WebSocketServer({server:s,handleProtocols:()=>'mqtt'}).on('connection',w=>{const st=createWebSocketStream(w);st.on('error',()=>{});a.handle(st)});s.listen(port)}
