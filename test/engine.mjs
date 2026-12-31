// звук моторов в файл wav: проезд с переключениями; время расчёта
import fs from 'fs';const M=eval(fs.readFileSync('src/engine.js','utf8')+';Motor');const irs=M.pipes(fs.readFileSync('assets/19.bin').toString('base64'));
const out='/tmp/eng';fs.mkdirSync(out,{recursive:true});
const wav=(f,d,sr)=>{const b=Buffer.alloc(44+d.length*2);b.write('RIFF');b.writeUInt32LE(36+d.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(d.length*2,40);d.forEach((v,i)=>b.writeInt16LE(Math.max(-1,Math.min(1,v))*32767|0,44+i*2));fs.writeFileSync(f,b)};
M.CARS.forEach((e,c)=>{const T=performance.now();const L=M.STEPS.map(f=>[M.loop(e,M.rpmAt(e,f),1,irs),M.loop(e,M.rpmAt(e,f),.12,irs)]);const ms=performance.now()-T;
 const S=8,d=new Float32Array(S*M.SR),ph=L.map(()=>0);let r=0,g=1;const st=M.STEPS;
 for(let i=0;i<d.length;i++){const t=i/M.SR;let f;if(t<1)f=0,g=0;else if(t<3.2)f=(t-1)/2.2,g=1;else if(t<3.3)f=1-(t-3.2)*4,g=0;else if(t<6)f=.6+.4*(t-3.3)/2.7,g=1;else f=Math.max(0,1-(t-6)/1.6),g=0;r+=(f-r)*.0006;
  const rp=M.rpmAt(e,r);let k=0;while(k<3&&r>st[k+1])k++;const m=Math.min(1,(r-st[k])/(st[k+1]-st[k]));globalThis.G=(globalThis.G??0)+(g-(globalThis.G??0))*.0008;
  let v=0;for(let j=0;j<5;j++){ph[j]=(ph[j]+rp/M.rpmAt(e,st[j]))%L[j][0].length;if(j!=k&&j!=k+1)continue;const w=j==k?Math.cos(m*Math.PI/2):Math.sin(m*Math.PI/2),p=ph[j]|0,q=ph[j]-p,n=L[j][0].length,a=L[j][0],b=L[j][1];v+=w*(G*(a[p]*(1-q)+a[(p+1)%n]*q)+(1-G)*.45*(b[p]*(1-q)+b[(p+1)%n]*q))}d[i]=v}
 wav(`${out}/${c}.wav`,d,M.SR);console.log(c,e.name,ms.toFixed(0)+' мс')});
