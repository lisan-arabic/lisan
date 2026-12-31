import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';await S.ready;
const b=fs.readFileSync(process.argv[2]);const ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
const P=new Float32Array(ab,126624,23742),N=new Float32Array(ab,221592,23742),U=new Float32Array(ab,316560,15828),I=new Uint32Array(new Uint16Array(ab,379872,44532));
const n=P.length/3,A=new Float32Array(n*5);for(let i=0;i<n;i++){A.set(N.subarray(i*3,i*3+3),i*5);A.set(U.subarray(i*2,i*2+2),i*5+3)}
const outs=[];for(const [t,e] of [[2600,.05],[520,.3]]){const [ix,err]=S.simplifyWithAttributes(I,P,3,A,5,[.4,.4,.4,.6,.6],null,t*3,e,['Permissive']);console.log(ix.length/3,err);outs.push(ix)}
const map=new Map(),idx=outs.map(o=>Uint16Array.from(o,i=>{if(!map.has(i))map.set(i,map.size);return map.get(i)}));
const v=map.size,f=new Float32Array(v*8);for(const[i,k]of map){f.set(P.subarray(i*3,i*3+3),k*3);f.set(N.subarray(i*3,i*3+3),v*3+k*3);f.set(U.subarray(i*2,i*2+2),v*6+k*2)}
const h=new Uint32Array([v,idx[0].length,idx[1].length]);fs.writeFileSync(process.argv[3],Buffer.concat([h,f,idx[0],idx[1]].map(x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength))));console.log('verts',v,fs.statSync(process.argv[3]).size,b.length)
