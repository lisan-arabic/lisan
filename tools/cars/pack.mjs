// CarConcept.glb -> assets/20.bin: три набора подробности, координаты игры (x, y вверх, z вперёд)
import fs from 'fs';import zlib from 'zlib';import {MeshoptSimplifier as S} from 'meshoptimizer';import * as T from 'three';
await S.ready;S.useExperimentalFeatures=true;
const b=fs.readFileSync('CarConcept.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),B=b.subarray(28+n),ao=fs.readFileSync('ao.raw');
const CT={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array,5122:Int16Array,5120:Int8Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=CT[a.componentType],c=NC[a.type],st=v.byteStride||C.BYTES_PER_ELEMENT*c,o=(v.byteOffset||0)+(a.byteOffset||0),out=new Float32Array(a.count*c),nz=a.normalized?({5121:255,5123:65535,5120:127,5122:32767})[a.componentType]:1;
 for(let k=0;k<a.count;k++){const t=new C(B.buffer.slice(B.byteOffset+o+k*st,B.byteOffset+o+k*st+C.BYTES_PER_ELEMENT*c));for(let q=0;q<c;q++)out[k*c+q]=t[q]/nz}return out}
const SC=.97,fix=new T.Matrix4().set(SC,0,0,0, 0,SC,0,0, 0,0,SC,-.086*SC, 0,0,0,1);
// материал -> [класс, цвет, AO]
const M={};j.materials.forEach((m,i)=>{const nm=m.name||'m'+i,c=(m.pbrMetallicRoughness?.baseColorFactor||[1,1,1]).slice(0,3);let k='soft',col=c;
 if(/^Paint 1/.test(nm))k='paint';else if(/^Paint 2/.test(nm))k='paint2';else if(nm==='Glass')k='glass';else if(/^Interior 3/.test(nm)){k='accent';col=[1,1,1]}
 else if(nm==='Hardware'){k='metal';col=[.45,.46,.48]}else if(nm==='Mechanical'){k='metal';col=[.11,.115,.12]}else if(nm==='Headlight')k='head';else if(nm==='Brakelight')k='stop';else if(nm==='Signallight')k='turn';
 else if(nm==='Dashboard')k='dash';else if(nm==='Mirror'){k='chrome';col=[.9,.9,.92]}else if(nm==='Rim2'){k='chrome';col=[.82,.83,.86]}else if(nm==='Rim1'){k='rim';col=[1,1,1]}else if(nm==='Disc'){k='disc';col=[.42,.42,.44]}else if(nm==='Brake'){k='caliper';col=[1,1,1]}
 else if(nm==='License')k='plate';else if(nm==='Tireside'||nm==='Tiretread'){k='tyre';col=nm==='Tireside'?[.028,.028,.03]:[.017,.017,.018]}
 else if(/Interior [12]|Panel/.test(nm)){k='soft';col=[.021,.021,.023]}else if(nm==='Floormat'){k='soft';col=[.012,.012,.013]}else col=[.014,.0145,.016];
 M[i]={k,col,ao:/^Paint/.test(nm)||k==='glass'?0:.85}});
// группа движения по имени
const grp=(nm,up)=>/^WheelFrontL/.test(nm)||up==='wheel'?'wheel':/^Wheel/.test(nm)||up==='skip'?'skip':/BodyDoorL|InteriorDoorL/.test(nm)||up==='doorL'?'doorL':/BodyDoorR|InteriorDoorR/.test(nm)||up==='doorR'?'doorR':nm==='BodyHood'||up==='hood'?'hood':nm==='BodyRearPanelsColor1'||up==='hatch'?'hatch':/SteeringCylinder/.test(nm)||up==='steer'?'steer':'body';
const parts=new Map(),piv={};

function go(i,P,up){const x=j.nodes[i],m=new T.Matrix4();if(x.matrix)m.fromArray(x.matrix);else m.compose(new T.Vector3(...(x.translation||[0,0,0])),new T.Quaternion(...(x.rotation||[0,0,0,1])),new T.Vector3(...(x.scale||[1,1,1])));
 m.premultiply(P);const nm=x.name||'',g=grp(nm,up);
 if(!(g in piv)&&g!=='skip'&&g!=='body'){piv[g]=new T.Vector3().setFromMatrixPosition(m).applyMatrix4(fix).toArray();if(g==='steer')piv.steerM=new T.Matrix4().multiplyMatrices(fix,m).elements.slice()}
 if(x.mesh!=null&&g!=='skip')for(const p of j.meshes[x.mesh].primitives){const mt=M[p.material];let W=new T.Matrix4();
  if(g==='wheel'){const L=new T.Matrix4().multiplyMatrices(WF.clone().invert(),m);W.makeScale(SC,SC,SC).multiply(L)}else W.multiplyMatrices(fix,m);
  const N3=new T.Matrix3().getNormalMatrix(W),pos=acc(p.attributes.POSITION),nor=acc(p.attributes.NORMAL),uv=p.attributes.TEXCOORD_1!=null?acc(p.attributes.TEXCOORD_1):null,ix=acc(p.indices);
  const k=mt.k,zone=/Engine|HoodInterior|Underside|Axles/.test(nm)?'deep':/Interior|Floor|Dash|Seat|Pedal/.test(nm)&&!/Door/.test(nm)?'cab':'';
  const key=[g,k,zone].join('|'),P0=parts.get(key)||parts.set(key,[]).get(key),v=new T.Vector3(),vs=[],c=pos.length/3;
  for(let q=0;q<c;q++){v.set(pos[q*3],pos[q*3+1],pos[q*3+2]).applyMatrix4(W);const a=v.toArray();v.set(nor[q*3],nor[q*3+1],nor[q*3+2]).applyMatrix3(N3).normalize();let o=1;if(uv&&mt.ao){const U=Math.min(1023,Math.max(0,uv[q*2]*1024|0)),V=Math.min(1023,Math.max(0,uv[q*2+1]*1024|0));o=1-mt.ao*(1-ao[V*1024+U]/255)}vs.push([...a,...v.toArray(),...mt.col.map(z=>z*o)])}
  P0.push({nm,vs,ix:Array.from(ix)})}
 for(const c of x.children||[])go(c,m,g)}
const WF=new T.Matrix4().multiplyMatrices(new T.Matrix4().fromArray(j.nodes[0].matrix),new T.Matrix4().fromArray(j.nodes.find(q=>q.name==='WheelFrontL').matrix));
parts.clear();for(const k in piv)delete piv[k];for(const i of j.scenes[0].nodes)go(i,new T.Matrix4(),'');
const LOD=[{r:.5,e:.0016},{r:.13,e:.009},{r:.03,e:.035}];
const head={piv,lods:[]},chunks=[];
for(const [L,cfg] of LOD.entries()){const list=[];let tot=0;
 for(const [key,src] of parts){const [g,k,zone]=key.split('|');if(L===2&&(zone==='deep'||k==='dash'||g==='steer'&&0))continue;
  const P=[],I=[];for(const s of src){let r=cfg.r,e=cfg.e;if(/Wipers$/.test(s.nm)){r=[.06,.03,.012][L];e=.02}if(/SeatsFrame|Pillar|Cage/.test(s.nm))r*=.8;if(/Gasket/.test(s.nm)&&L===2)continue;if(L===2&&/Interior|Floor|Pedal|Handle/.test(s.nm)&&!/Seats|Dash|Cage/.test(s.nm)&&!/Door.01|RearPanels|Hatch/.test(s.nm))continue;
   if(k==='rim')r=[.45,.13,.03][L];if(k==='caliper')r=[.3,.07,.01][L];if(k==='tyre'||k==='disc')r=[1,1,.45][L];if(k==='head'||k==='stop'||k==='turn'||k==='plate'||k==='dash')r=1;
   // сварка вершин
   const mp=new Map(),v=[],rm=s.vs.map(a=>{const q=a.slice(0,3).map(x=>Math.round(x*1e4)).join()+'|'+a.slice(3,6).map(x=>Math.round(x*40)).join();if(!mp.has(q)){mp.set(q,v.length);v.push(a)}return mp.get(q)});
   const ix=new Uint32Array(s.ix.map(i=>rm[i])),ps=new Float32Array(v.flatMap(a=>a.slice(0,3))),at=new Float32Array(v.flatMap(a=>a.slice(3,6)));
   let out=ix;if(r<1)[out]=S.simplifyWithAttributes(ix,ps,3,at,3,[.5,.5,.5].map(x=>x*(L===2?.4:1)),null,Math.max(3,Math.floor(ix.length*r/3)*3),e,['ErrorAbsolute']);
   const use=new Map(),base=P.length;for(const i of out){if(!use.has(i)){use.set(i,base+use.size);P.push(v[i])}I.push(use.get(i))}}
  if(!I.length)continue;tot+=I.length/3;const V=P.length,pb=new Int16Array(V*3),nb=new Int8Array(V*3),cb=new Uint8Array(V*3),ib=new Int32Array(I.length);
  // порядок вершин по мере использования уже есть: разности маленькие
  P.forEach((a,i)=>{for(let q=0;q<3;q++){pb[i*3+q]=Math.round(a[q]*12000);nb[i*3+q]=Math.round(a[3+q]*127);cb[i*3+q]=Math.round(Math.sqrt(Math.min(1,a[6+q]))*255)}});I.forEach((x,i)=>ib[i]=x);
  const zz=x=>(x<<1)^(x>>31),pl=[[],[]],nl=[],cl=[],il=[[],[],[]];
  for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){const d=zz(((pb[i*3+q]-p)<<16)>>16)&65535;p=pb[i*3+q];pl[0].push(d&255);pl[1].push(d>>8)}}
  for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){nl.push((nb[i*3+q]-p)&255);p=nb[i*3+q]}}
  const flat=!/soft|metal|chrome|tyre/.test(k);if(!flat)for(let q=0;q<3;q++){let p=0;for(let i=0;i<V;i++){cl.push((cb[i*3+q]-p)&255);p=cb[i*3+q]}}
  let p=0;for(const x of ib){const d=zz(x-p);p=x;il[0].push(d&255);il[1].push(d>>8&255);il[2].push(d>>16)}
  const buf=Buffer.from([...pl[0],...pl[1],...nl,...cl,...il[0],...il[1],...il[2]]);chunks.push(buf);list.push([g,k,zone,V,I.length,flat?0:1])}
 head.lods.push(list);console.log('LOD',L,tot|0,'tri',list.length,'parts')}
const H=Buffer.from(JSON.stringify(head)),len=Buffer.alloc(4);len.writeUInt32LE(H.length);const raw=Buffer.concat([len,H,...chunks]),z=zlib.deflateSync(raw,{level:9});fs.writeFileSync('/home/claude/p18/assets/20.bin',z);console.log(raw.length,z.length,JSON.stringify(piv,(k,v)=>typeof v=='number'?+v.toFixed(3):v));
