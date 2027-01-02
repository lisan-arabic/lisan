// Owner account is enrolled out-of-band by the operator. No shared/default password.
// Serve dist/site (not the repository) with this API, behind HTTPS for production.
import http from 'node:http';
import { randomBytes, createPublicKey, verify, generateKeyPairSync } from 'node:crypto';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const rand = () => randomBytes(32).toString('base64url');
const PREFIX = '/api/pereval-owner/';
const cookie = 'pereval_owner58';
const expiry = 15 * 60 * 1000;
const proofText = nonce => 'PEREVAL_OWNER_V1:' + nonce;

export function generateOwnerKeys() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { publicJwk: publicKey.export({format:'jwk'}), privateJwk: privateKey.export({format:'jwk'}) };
}

export function createOwnerServer({publicJwk, account, origin, staticDir, now=Date.now} = {}) {
  let publicKey = null;
  if (publicJwk || account) {
    if (!publicJwk || publicJwk.d || publicJwk.kty !== 'EC' || publicJwk.crv !== 'P-256' ||
        typeof account !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(account)) throw new Error('Invalid owner enrollment');
    publicKey = createPublicKey({key: publicJwk, format:'jwk'});
  }
  // A missing key is valid deployment state: nobody is president until enrollment.
  const challenge = new Map(), sessions = new Map();
  const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
  const dir = staticDir && resolve(staticDir);
  const cleanup = () => {
    const t = now();
    for (const [n,c] of challenge) if(c.exp<=t) challenge.delete(n);
    for (const [n,s] of sessions) if(s.exp<=t) sessions.delete(n);
  };
  const reply = (res,status,value) => {
    res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
    res.end(JSON.stringify(value));
  };
  const session = req => req.headers.cookie?.split(/; */).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
  const csrf = req => {
    const expected = origin || (req.socket.localAddress === '127.0.0.1' || req.socket.localAddress === '::1' ?
      'http://' + req.headers.host : null);
    return !!expected && req.headers.origin === expected;
  };
  const secured = origin?.startsWith('https:') ? '; Secure' : '';
  const setCookie = (res, token, maxAge) => res.setHeader('set-cookie',
    cookie+'='+token+'; Max-Age='+maxAge+'; Path=/api/pereval-owner/; HttpOnly; SameSite=Strict'+secured);
  async function body(req) {
    let size=0, data='';
    for await(const b of req){size+=b.length;if(size>2048) throw new Error('request too large');data+=b;}
    return JSON.parse(data);
  }
  return http.createServer(async(req,res)=>{
    try {
      const path = new URL(req.url,'http://localhost').pathname;
      if(path.startsWith(PREFIX)){
        cleanup();
        const action=path.slice(PREFIX.length);
        if(action==='status' && req.method==='GET'){
          const s=sessions.get(session(req));
          return reply(res,200,s ? {verified:true,role:'president',account:s.account,expires:s.exp} : {verified:false,enrolled:!!publicKey});
        }
        if(req.method!=='POST' || !csrf(req)) return reply(res,403,{verified:false});
        if(action==='logout'){
          sessions.delete(session(req));setCookie(res,'',0);return reply(res,200,{verified:false});
        }
        if(!publicKey) return reply(res,503,{verified:false,enrolled:false});
        if(action==='challenge'){
          // bounded single-use nonces; no user-provided account IDs or keys accepted.
          if(challenge.size>=256) return reply(res,429,{verified:false});
          const nonce=rand();challenge.set(nonce,{exp:now()+60_000});
          return reply(res,200,{nonce,challenge:proofText(nonce)});
        }
        if(action==='verify'){
          const b=await body(req), nonce=b.nonce, c=challenge.get(nonce);
          if(!c) return reply(res,403,{verified:false});
          challenge.delete(nonce); // consumed even on an invalid signature
          let sig;
          try{sig=Buffer.from(b.signature,'base64url');}catch{}
          if(!sig||sig.length!==64||!verify('sha256',Buffer.from(proofText(nonce)),
            {key:publicKey,dsaEncoding:'ieee-p1363'},sig)) return reply(res,403,{verified:false});
          // Bound memory; keep only the new verified owner's session.
          sessions.clear();const token=rand(), exp=now()+expiry;
          sessions.set(token,{account,exp});setCookie(res,token,expiry/1000);
          return reply(res,200,{verified:true,role:'president',account,expires:exp});
        }
        return reply(res,404,{verified:false});
      }
      if(!dir || !['GET','HEAD'].includes(req.method)) return reply(res,404,{error:'not found'});
      const file=resolve(dir,'.'+decodeURIComponent(path==='/'?'/index.html':path));
      if(!file.startsWith(dir+sep)||!mime[extname(file)]) return reply(res,404,{error:'not found'});
      try{if(!(await stat(file)).isFile()) throw Error(); const bytes=await readFile(file);
        res.writeHead(200,{'content-type':mime[extname(file)],'x-content-type-options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
      }catch{return reply(res,404,{error:'not found'});}
    } catch {if(!res.headersSent) reply(res,400,{verified:false});else res.end();}
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  if(process.argv[2]==='generate'){
    const prefix=process.argv[3];
    if(!prefix) throw Error('Specify a new prefix OUTSIDE the project');
    const keys=generateOwnerKeys();
    await writeFile(prefix+'.private.json',JSON.stringify(keys.privateJwk),{flag:'wx',mode:0o600});
    await writeFile(prefix+'.public.json',JSON.stringify(keys.publicJwk),{flag:'wx',mode:0o644});
    console.log('Keys created. Never upload the private file to GitHub.');
  } else {
    const publicJwk=process.env.OWNER_PUBLIC_JWK_FILE ? JSON.parse(await readFile(process.env.OWNER_PUBLIC_JWK_FILE,'utf8')) : undefined;
    const origin=process.env.OWNER_ORIGIN;
    if(process.env.HOST && !['127.0.0.1','::1'].includes(process.env.HOST) && !origin?.startsWith('https://')) throw Error('External listening requires an HTTPS owner origin');
    const server=createOwnerServer({publicJwk,account:process.env.OWNER_ACCOUNT,origin,staticDir:process.env.PEREVAL_SITE||fileURLToPath(new URL('../dist/site',import.meta.url))});
    server.listen(Number(process.env.PORT||8789),process.env.HOST||'127.0.0.1',()=>console.log('Pereval owner service ready; enrolled:',!!publicJwk));
  }
}
