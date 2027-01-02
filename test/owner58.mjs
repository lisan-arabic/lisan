import assert from 'node:assert/strict';
import { createPrivateKey, sign } from 'node:crypto';
import { createOwnerServer, generateOwnerKeys } from '../server/owner58.mjs';

const legit=generateOwnerKeys(), fraud=generateOwnerKeys();
let time=Date.now();
async function run(settings,fn){
  const s=createOwnerServer({...settings,now:()=>time});
  await new Promise(r=>s.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+s.address().port,base=origin+'/api/pereval-owner/';
  const api=async(path,{method='GET',data,token,omitOrigin=false}={})=>{
    const resp=await fetch(base+path,{method,headers:{...(method==='POST'&&!omitOrigin?{origin}:{}),...(token?{cookie:token}:{}),...(data?{'content-type':'application/json'}:{})},body:data&&JSON.stringify(data)});
    return {status:resp.status,data:await resp.json(),token:resp.headers.get('set-cookie')?.split(';')[0]};
  };
  try{await fn(api);}finally{await new Promise(r=>s.close(r))}
}
const proof=(c,keys)=>({nonce:c.nonce,signature:sign('sha256',Buffer.from(c.challenge),{key:createPrivateKey({key:keys.privateJwk,format:'jwk'}),dsaEncoding:'ieee-p1363'}).toString('base64url')});
await run({},async api=>{
  assert.equal((await api('status')).data.verified,false);
  assert.equal((await api('challenge',{method:'POST'})).status,503);
});
await run({publicJwk:legit.publicJwk,account:'owner'},async api=>{
  assert.equal((await api('status')).data.verified,false);
  assert.equal((await api('status',{token:'pereval_owner58=president'})).data.verified,false);
  assert.equal((await api('challenge',{method:'POST',omitOrigin:true})).status,403);
  const bad=(await api('challenge',{method:'POST'})).data;
  const reject=await api('verify',{method:'POST',data:proof(bad,fraud)});
  assert.equal(reject.status,403);
  assert.equal((await api('verify',{method:'POST',data:proof(bad,legit)})).status,403);
  const good=(await api('challenge',{method:'POST'})).data;
  const logged=await api('verify',{method:'POST',data:proof(good,legit)});
  assert.equal(logged.data.role,'president');
  assert.equal((await api('status',{token:logged.token})).data.account,'owner');
  assert.equal((await api('verify',{method:'POST',data:proof(good,legit)})).status,403);
  await api('logout',{method:'POST',token:logged.token});
  assert.equal((await api('status',{token:logged.token})).data.verified,false);
  const c=(await api('challenge',{method:'POST'})).data;
  time+=61_000;assert.equal((await api('verify',{method:'POST',data:proof(c,legit)})).status,403);
  const d=(await api('challenge',{method:'POST'})).data;
  const l=await api('verify',{method:'POST',data:proof(d,legit)});
  time+=901_000;assert.equal((await api('status',{token:l.token})).data.verified,false);
});
console.log('owner58: no enrollment, fake cookie, CSRF failure, wrong private key, replay, valid owner, logout, expired challenge/session passed');
