// /tmp/car.json + car.bin (мастерская studio/) -> assets/20.bin: три набора подробности
import fs from 'fs';import zlib from 'zlib';import {createRequire} from 'module';
const {MeshoptSimplifier:S}=await import((process.env.MESHOPT||'/home/claude/car/node_modules/meshoptimizer')+'/index.js').catch(()=>import('meshoptimizer'));
await S.ready;S.useExperimentalFeatures=true;
const NM=process.argv[2]||'';const J=JSON.parse(fs.readFileSync(NM?`/tmp/car_${NM}.json`:'/tmp/car.json')),B=fs.readFileSync(NM?`/tmp/car_${NM}.bin`:'/tmp/car.bin'),META=NM&&NM!=='wheels'?JSON.parse(fs.readFileSync(`/tmp/meta_${NM}.json`)):null;
// петли: ось двери у передней стойки, капот у стекла, крышка мотора у крыши
const piv={doorL:[.86,.80,.80],doorR:[-.86,.80,.80],hood:[0,.74,1.12],hatch:[0,1.06,-.50],pedG:[.28,.50,.835],pedB:[.40,.50,.835],lever:[.03,.455,.290],nbtn:[.165,.69,.46],steer:[.36,.640,.280],tilt:20};
const same={hoodp:'hoodp',roof:'roof',piano:'dash',paint:'paint',paint2:'paint2',glass:'glass',lens:'lens',head:'head',stop:'stop',turn:'turn',tyre:'tyre',rim:'rim',disc:'disc',caliper:'caliper',mesh:'mesh',screen:'screen',dash:'dash',ambient:'ambient',chrome:'chrome',alu:'alu',metal:'metal',optic:'optic'};
const kind=(k,L)=>L<1?same[k]||({alc:'alc',leather:'leather'}[k]||'soft'):L<2?({alc:'soft',leather:'leather',alu:'chrome',optic:'chrome'}[k]||same[k]||'soft'):({alc:'soft',leather:'soft',alu:'metal',chrome:'metal',optic:'metal',mesh:'soft',ambient:'',lens:'',disc:'metal'}[k]??same[k]??'soft');
const R=[
 {paint:[1,0],paint2:[.62,.0005],thread:[1,0],soft:[.5,.0006],alc:[1,0],leather:[1,0],alu:[.75,.0003],rim:[.9,.0003],metal:[.7,.0005],def:[1,0]},
 {paint:[.34,.0016],paint2:[.20,.003],thread:[0,0],soft:[.14,.004],alc:[.34,.003],leather:[.34,.003],alu:[.16,.002],rim:[.42,.0014],metal:[.12,.004],head:[.4,.001],stop:[.4,.001],chrome:[.4,.0015],ambient:[.12,.002],caliper:[.25,.002],tyre:[1,0],disc:[.5,.001],glass:[.5,.001],def:[.5,.002]},
 {paint:[.085,.010],paint2:[.035,.02],thread:[0,0],soft:[.025,.03],alc:[.03,.03],leather:[.05,.02],alu:[.02,.02],rim:[.07,.01],metal:[.02,.03],head:[.15,.005],stop:[.15,.005],turn:[.15,.005],chrome:[.1,.01],caliper:[.04,.02],tyre:[.35,.004],disc:[.12,.006],glass:[.2,.006],def:[.1,.02]}];
if(NM&&NM!=='wheels'){for(const k of ['paint','hoodp'])R[0][k]=[.55,.0002],R[1][k]=[.24,.002],R[2][k]=[.05,.012];R[0].soft=[.28,.0012];R[1].soft=[.08,.006];R[2].soft=[.02,.03];R[0].leather=R[0].alc=[.5,.0008];R[0].paint2=[.6,.0005];R[0].def=[.8,.0003]}
if(NM==='wheels'){R[0].tyre=[.9,.0003];R[1].rim=[.30,.0018];R[1].tyre=[.5,.0015];R[2].rim=[.06,.01];R[2].tyre=[.12,.01]}
const head={piv:META?.piv||piv,meta:META,lods:[]},chunks=[];
for(let L=0;L<3;L++){const parts=new Map();
 for(const p of J){let k=kind(p.k,L);if(!k)continue;if(L===1&&/^(wheel|cal)/.test(p.g)&&/soft|disc/.test(k)&&p.k!=='disc')k='metal';if(L===1&&k==='leather')k='soft';if(L===2&&(p.z==='deep'||p.nm==='seal'||p.nm==='frit'||p.k==='btn'||p.k==='btnred'))continue;const key=[p.g,k,p.z].join('|');(parts.get(key)||parts.set(key,[]).get(key)).push(p)}
 const list=[];let tot=0;
 for(const [key,src] of parts){const [g,k,z]=key.split('|'),by=new Map();for(const p of src){const q=p.nm==='pocket'||p.nm==='seal'?p.k+'!':p.k;(by.get(q)||by.set(q,[]).get(q)).push(p)};const P=[],I=[];
  for(const [ok,ps] of by){const [r,e]=ok.endsWith('!')?(L?[.5,.002]:[1,0]):R[L][ok]||R[L].def;if(!r)continue;
   const mp=new Map(),v=[],ix=[];for(const p of ps){const a=new Float32Array(B.buffer.slice(B.byteOffset+p.at,B.byteOffset+p.at+p.v*36)),t=new Uint32Array(B.buffer.slice(B.byteOffset+p.at+p.v*36,B.byteOffset+p.at+p.v*36+p.i*4)),rm=new Uint32Array(p.v);
    for(let i=0;i<p.v;i++){const q=i*9,s=Math.round(a[q]*2e4)+','+Math.round(a[q+1]*2e4)+','+Math.round(a[q+2]*2e4)+'|'+Math.round(a[q+3]*50)+','+Math.round(a[q+4]*50)+','+Math.round(a[q+5]*50);let w=mp.get(s);if(w===undefined){w=v.length;mp.set(s,w);v.push(a.subarray(q,q+9))}rm[i]=w}
    for(let i=0;i<t.length;i+=3){const A=rm[t[i]],b=rm[t[i+1]],c=rm[t[i+2]];A!==b&&b!==c&&A!==c&&ix.push(A,b,c)}}
   let out=new Uint32Array(ix);if(r<1){const pos=new Float32Array(v.length*3),at=new Float32Array(v.length*3);v.forEach((a,i)=>{pos.set(a.subarray(0,3),i*3);at.set(a.subarray(3,6),i*3)});
    [out]=S.simplifyWithAttributes(out,pos,3,at,3,[.5,.5,.5].map(x=>x*(L===2?.3:1)),null,Math.max(3,Math.floor(ix.length*r/3)*3),e||1e-4,['ErrorAbsolute'])}
   const use=new Map(),base=P.length;for(const i of out){if(!use.has(i)){use.set(i,base+use.size);P.push(v[i])}I.push(use.get(i))}}
  if(!I.length)continue;tot+=I.length/3;const V=P.length,pb=new Int16Array(V*3),nb=new Int8Array(V*3),cb=new Uint8Array(V*3);
  P.forEach((a,i)=>{for(let q=0;q<3;q++){pb[i*3+q]=Math.round(a[q]*12000);nb[i*3+q]=Math.round(a[3+q]*127);cb[i*3+q]=Math.round(Math.sqrt(Math.min(1,a[6+q]))*255)}});
  const zz=x=>(x<<1)^(x>>31),pl=[[],[]],nl=[],cl=[],il=[[],[],[]];
  for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){const d=zz(((pb[i*3+q]-p)<<16)>>16)&65535;p=pb[i*3+q];pl[0].push(d&255);pl[1].push(d>>8)}}
  for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){nl.push((nb[i*3+q]-p)&255);p=nb[i*3+q]}}
  const flat=/^(paint|hoodp|roof|glass|lens|head|stop|turn|screen|dash|mesh)$/.test(k);if(!flat)for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){cl.push((cb[i*3+q]-p)&255);p=cb[i*3+q]}}
  let p=0;for(const x of I){const d=zz(x-p);p=x;il[0].push(d&255);il[1].push(d>>8&255);il[2].push(d>>16)}
  chunks.push(Buffer.concat([pl[0],pl[1],nl,cl,il[0],il[1],il[2]].map(a=>Buffer.from(a))));list.push([g,k,z,V,I.length,flat?0:1])}
 head.lods.push(list);const s={};for(const l of list)s[l[1]]=(s[l[1]]||0)+l[4]/3;console.log('LOD',L,tot|0,'tri',list.length,'parts',JSON.stringify(s))}
const H=Buffer.from(JSON.stringify(head)),len=Buffer.alloc(4);len.writeUInt32LE(H.length);const raw=Buffer.concat([len,H,...chunks]),z=zlib.deflateSync(raw,{level:9});fs.writeFileSync(new URL(NM?`../../assets/c-${NM}.bin`:'../../assets/20.bin',import.meta.url),z);console.log(raw.length,z.length);
