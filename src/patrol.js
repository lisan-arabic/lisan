
// Patrol 04, MakeHuman CC0. Walk CMU 16_15, BVH Bruce Hahne.
// The data used in this project was obtained from mocap.cs.cmu.edu.
// The database was created with funding from NSF EIA-0196217.
async function patrol50() {
  const z = Uint8Array.from(atob("@@ASSET_patrol50.bin@@"), c => c.charCodeAt(0));
  const raw = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  let off = 0;
  function take(T,n) { const data = new T(raw,off,n); off += data.byteLength; return data; }
  const [n,count,frames,stride] = take(Uint32Array,4);
  const index = take(Uint16Array,count), pos = take(Int16Array,n*3), norm = take(Int8Array,n*3);
  const color = Float32Array.from(take(Uint8Array,n*3), v => (v/255)**2);
  const joint = take(Uint8Array,n*4), weight = take(Uint8Array,n*4), pose = take(Int16Array,frames*74*12);
  const g = new Ce(), p = new se(new Float32Array(n*3),3), u = new se(new Float32Array(n*3),3);
  g.setIndex(Array.from(index)); g.setAttribute("position",p); g.setAttribute("normal",u); g.setAttribute("color",new se(color,3));
  const mesh = new qt(g,new ye({vertexColors:true,roughness:.85,side:2}));
  mesh.name="Патруль 04"; mesh.castShadow=be.tier>0; mesh.frustumCulled=false;
  let last=-1;
  return {mesh, step(distance) {
    const frame=Math.floor(distance*1000/stride*frames)%frames;
    if(frame===last)return;
    last=frame;
    for(let i=0;i<n;i++){
      const a=i*3,x=pos[a]/10000,y=pos[a+1]/10000,z=pos[a+2]/10000;
      let px=0,py=0,pz=0,nx=0,ny=0,nz=0;
      for(let b=i*4;b<i*4+4;b++){
        if(!weight[b])continue;
        const k=(frame*74+joint[b])*12,w=weight[b]/2295000;
        px+=w*(pose[k]*x+pose[k+1]*y+pose[k+2]*z+pose[k+3]);
        py+=w*(pose[k+4]*x+pose[k+5]*y+pose[k+6]*z+pose[k+7]);
        pz+=w*(pose[k+8]*x+pose[k+9]*y+pose[k+10]*z+pose[k+11]);
        nx+=w*(pose[k]*norm[a]+pose[k+1]*norm[a+1]+pose[k+2]*norm[a+2]);
        ny+=w*(pose[k+4]*norm[a]+pose[k+5]*norm[a+1]+pose[k+6]*norm[a+2]);
        nz+=w*(pose[k+8]*norm[a]+pose[k+9]*norm[a+1]+pose[k+10]*norm[a+2]);
      }
      p.setXYZ(i,px,py,pz);u.setXYZ(i,nx/127,ny/127,nz/127);
    }
    p.needsUpdate=u.needsUpdate=true;
  }};
}
