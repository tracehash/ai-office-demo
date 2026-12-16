// 1960 年代（Mad Men 风格）办公室人物：程序化低多边形人形，本项目原创（CC0）。
// 每个部位合并为一个网格（顶点色 + 共享材质），手机友好；骨架为分组层级，便于坐/站/走姿势。
export function makePeopleKit(THREE, mergeGeometries){
  const MAT=new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.74, metalness:0.02, side:THREE.DoubleSide});
  const MAT_SHINE=new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.32, metalness:0.05});
  const MAT_HOSE=new THREE.MeshPhysicalMaterial({vertexColors:true, roughness:0.2, metalness:0.0, clearcoat:1.0, clearcoatRoughness:0.1, sheen:0.6, sheenRoughness:0.3, sheenColor:new THREE.Color('#ffffff')});
  const faceCache=new Map(); const built=[]; let HEAD=null;
  const _q=new THREE.Quaternion(), _e=new THREE.Euler(), _m=new THREE.Matrix4(), _p=new THREE.Vector3(), _s=new THREE.Vector3();
  const sph=(r,w=14,h=10,ps=0,pl=Math.PI*2,ts=0,tl=Math.PI)=>new THREE.SphereGeometry(r,w,h,ps,pl,ts,tl);
  const cyl=(rt,rb,h,s=12,open=false,t0=0,tl=Math.PI*2)=>new THREE.CylinderGeometry(rt,rb,h,s,1,open,t0,tl);
  const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const cap=(r,l,s=10)=>new THREE.CapsuleGeometry(r,l,3,s);
  const tor=(R,r,arc=Math.PI*2,ts=18)=>new THREE.TorusGeometry(R,r,6,ts,arc);
  function Seg(){ const parts=[]; const api={
    add(geo,color,o={}){ const p=o.p||[0,0,0], r=o.r||[0,0,0], s=o.s||[1,1,1];
      _e.set(r[0],r[1],r[2],o.order||'XYZ'); _q.setFromEuler(_e); _m.compose(_p.set(p[0],p[1],p[2]),_q,_s.set(s[0],s[1],s[2]));
      const g=geo.index?geo.toNonIndexed():geo; g.applyMatrix4(_m);
      for(const k of Object.keys(g.attributes)) if(k!=='position'&&k!=='normal') g.deleteAttribute(k);
      const c=new THREE.Color(color), n=g.attributes.position.count, a=new Float32Array(n*3);
      for(let i=0;i<n;i++){ a[i*3]=c.r; a[i*3+1]=c.g; a[i*3+2]=c.b; }
      g.setAttribute('color',new THREE.BufferAttribute(a,3)); parts.push(g); if(geo!==g) geo.dispose(); return api; },
    mesh(mat=MAT){ const g=mergeGeometries(parts,false); parts.forEach(x=>x.dispose()); const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=false; return m; } }; return api; }
  // 面部贴图：眼白/虹膜/瞳孔/眼睑/睫毛、眉、鼻影、唇、腮红、肤色明暗（画在透明画布上，贴到贴合头部的曲面前片）
  function faceTexture(sp,F){
    const key=JSON.stringify([sp.skin,sp.hair,F,sp.iris||'',sp.lips||'',sp.glasses||'']);
    if(faceCache.has(key)) return faceCache.get(key);
    const S=768, c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d');
    const X=u=>u*S, Y=v=>(1-v)*S;
    const skin=new THREE.Color(sp.skin), dk='#'+skin.clone().multiplyScalar(0.8).getHexString(), lite='#'+skin.clone().lerp(new THREE.Color('#ffffff'),0.18).getHexString();
    const hair=sp.hair;
    // 明暗：额头高光、眼窝、面颊两侧、下颌
    let rg=g.createRadialGradient(X(0.5),Y(0.78),10,X(0.5),Y(0.78),S*0.28); rg.addColorStop(0,'rgba(255,255,255,0.22)'); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S);
    for(const u of [0.12,0.88]){ rg=g.createRadialGradient(X(u),Y(0.42),5,X(u),Y(0.42),S*0.2); rg.addColorStop(0,'rgba(120,60,40,0.16)'); rg.addColorStop(1,'rgba(120,60,40,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S); }
    rg=g.createRadialGradient(X(0.5),Y(0.08),5,X(0.5),Y(0.08),S*0.25); rg.addColorStop(0,'rgba(110,60,40,0.14)'); rg.addColorStop(1,'rgba(110,60,40,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S);
    const iris=sp.iris||(F?'#6b4a2a':'#4a3526');
    for(const sd of [-1,1]){
      const cx=X(0.5+sd*0.165), cy=Y(0.575);
      const ew=S*(F?0.078:0.07), eh=S*(F?0.04:0.034);
      // 眼窝阴影
      rg=g.createRadialGradient(cx,cy,ew*0.5,cx,cy,ew*1.7); rg.addColorStop(0,'rgba(120,70,60,0.14)'); rg.addColorStop(1,'rgba(120,70,60,0)'); g.fillStyle=rg; g.fillRect(cx-ew*2,cy-eh*3,ew*4,eh*6);
      // 眼白（杏仁形）
      const eyePath=()=>{ g.beginPath(); g.moveTo(cx-ew,cy+eh*0.1); g.quadraticCurveTo(cx-ew*0.3,cy-eh*1.35,cx+ew,cy-eh*0.05); g.quadraticCurveTo(cx+ew*0.25,cy+eh*1.15,cx-ew,cy+eh*0.1); g.closePath(); };
      eyePath(); g.fillStyle='#f7f4ef'; g.fill();
      g.save(); eyePath(); g.clip();
      // 虹膜 + 瞳孔 + 高光
      const ir=eh*1.05; const ig=g.createRadialGradient(cx,cy,ir*0.2,cx,cy,ir); ig.addColorStop(0,iris); ig.addColorStop(0.75,iris); ig.addColorStop(1,'#1a120e');
      g.fillStyle=ig; g.beginPath(); g.arc(cx,cy,ir,0,Math.PI*2); g.fill();
      g.fillStyle='#0b0807'; g.beginPath(); g.arc(cx,cy,ir*0.48,0,Math.PI*2); g.fill();
      g.fillStyle='rgba(255,255,255,0.95)'; g.beginPath(); g.arc(cx-ir*0.32,cy-ir*0.35,ir*0.24,0,Math.PI*2); g.fill();
      g.fillStyle='rgba(255,255,255,0.5)'; g.beginPath(); g.arc(cx+ir*0.3,cy+ir*0.3,ir*0.12,0,Math.PI*2); g.fill();
      // 上眼睑投影
      g.fillStyle='rgba(60,30,25,0.22)'; g.fillRect(cx-ew,cy-eh*1.4,ew*2,eh*0.75);
      g.restore();
      // 上眼线 + 睫毛
      g.strokeStyle=F?'#1a1010':'#2a1c16'; g.lineWidth=S*(F?0.011:0.007); g.lineCap='round';
      g.beginPath(); g.moveTo(cx-ew*1.02,cy+eh*0.12); g.quadraticCurveTo(cx-ew*0.3,cy-eh*1.45,cx+ew*1.02,cy-eh*0.08); g.stroke();
      if(F){ for(let i=0;i<4;i++){ const t=0.45+i*0.17; const px=cx+sd*ew*(t*2-1)*0.9; const py=cy-eh*(1.25-Math.abs(t-0.5)*1.2); g.beginPath(); g.moveTo(px,py); g.lineTo(px+sd*S*0.012*(0.6+i*0.2),py-S*0.016); g.lineWidth=S*0.005; g.stroke(); } }
      // 下眼睑线
      g.strokeStyle='rgba(120,70,60,0.45)'; g.lineWidth=S*0.004; g.beginPath(); g.moveTo(cx-ew*0.8,cy+eh*0.35); g.quadraticCurveTo(cx+ew*0.2,cy+eh*1.2,cx+ew*0.9,cy+eh*0.05); g.stroke();
      // 眉
      const by=Y(0.69), bc=new THREE.Color(hair).multiplyScalar(F?0.75:0.6); g.strokeStyle='#'+bc.getHexString(); g.lineWidth=S*(F?0.011:0.017); g.lineCap='round';
      const bx0=cx-sd*ew*1.15, bx1=cx+sd*ew*1.25;
      g.beginPath(); g.moveTo(bx0,by+S*0.012); g.quadraticCurveTo((bx0+bx1)/2,by-S*(F?0.022:0.012),bx1,by+S*(F?0.004:0.01)); g.stroke();
      // 腮红
      if(F){ rg=g.createRadialGradient(X(0.5+sd*0.27),Y(0.42),2,X(0.5+sd*0.27),Y(0.42),S*0.1); rg.addColorStop(0,'rgba(226,110,100,0.32)'); rg.addColorStop(1,'rgba(226,110,100,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S); }
    }
    // 鼻：鼻梁高光、两侧阴影、鼻翼与鼻孔
    rg=g.createLinearGradient(X(0.47),0,X(0.53),0); rg.addColorStop(0,'rgba(255,255,255,0)'); rg.addColorStop(0.5,'rgba(255,255,255,0.28)'); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(X(0.46),Y(0.56),S*0.08,S*0.16);
    for(const sd of [-1,1]){ rg=g.createLinearGradient(X(0.5+sd*0.035),0,X(0.5+sd*0.07),0); rg.addColorStop(0,sd<0?'rgba(110,60,40,0.0)':'rgba(110,60,40,0.16)'); rg.addColorStop(1,sd<0?'rgba(110,60,40,0.16)':'rgba(110,60,40,0.0)'); g.fillStyle=rg; g.fillRect(X(0.5+Math.min(sd*0.035,sd*0.07)),Y(0.55),S*0.035,S*0.15); }
    rg=g.createRadialGradient(X(0.5),Y(0.395),2,X(0.5),Y(0.395),S*0.05); rg.addColorStop(0,'rgba(255,255,255,0.25)'); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(X(0.44),Y(0.46),S*0.12,S*0.09);
    g.fillStyle='rgba(90,45,35,0.55)'; for(const sd of [-1,1]){ g.beginPath(); g.ellipse(X(0.5+sd*0.028),Y(0.378),S*0.009,S*0.0055,sd*0.4,0,Math.PI*2); g.fill(); }
    g.strokeStyle='rgba(120,70,55,0.35)'; g.lineWidth=S*0.004; for(const sd of [-1,1]){ g.beginPath(); g.moveTo(X(0.5+sd*0.03),Y(0.395)); g.quadraticCurveTo(X(0.5+sd*0.045),Y(0.38),X(0.5+sd*0.036),Y(0.365)); g.stroke(); }
    // 唇
    const ly=Y(0.255), lw=S*(F?0.075:0.066), lh=S*(F?0.036:0.026);
    const lip=F?(sp.lips||'#b3262e'):'#a8655a';
    const lipD='#'+new THREE.Color(lip).multiplyScalar(0.78).getHexString();
    // 上唇（唇峰）
    g.fillStyle=lipD; g.beginPath(); g.moveTo(X(0.5)-lw,ly); g.quadraticCurveTo(X(0.5)-lw*0.55,ly-lh*0.95,X(0.5)-lw*0.18,ly-lh*0.55); g.quadraticCurveTo(X(0.5),ly-lh*0.25,X(0.5)+lw*0.18,ly-lh*0.55); g.quadraticCurveTo(X(0.5)+lw*0.55,ly-lh*0.95,X(0.5)+lw,ly); g.closePath(); g.fill();
    // 下唇
    const lg=g.createLinearGradient(0,ly,0,ly+lh*1.2); lg.addColorStop(0,lipD); lg.addColorStop(0.45,lip); lg.addColorStop(1,lipD);
    g.fillStyle=lg; g.beginPath(); g.moveTo(X(0.5)-lw,ly); g.quadraticCurveTo(X(0.5),ly+lh*1.55,X(0.5)+lw,ly); g.closePath(); g.fill();
    g.strokeStyle='rgba(70,25,25,0.55)'; g.lineWidth=S*0.0035; g.beginPath(); g.moveTo(X(0.5)-lw*0.92,ly+lh*0.05); g.quadraticCurveTo(X(0.5),ly+lh*0.2,X(0.5)+lw*0.92,ly+lh*0.05); g.stroke();
    if(F){ g.fillStyle='rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(X(0.5),ly+lh*0.75,lw*0.38,lh*0.16,0,0,Math.PI*2); g.fill(); }
    // 唇下阴影
    rg=g.createRadialGradient(X(0.5),Y(0.17),2,X(0.5),Y(0.17),S*0.07); rg.addColorStop(0,'rgba(110,60,45,0.12)'); rg.addColorStop(1,'rgba(110,60,45,0)'); g.fillStyle=rg; g.fillRect(0,0,S,S);
    // 边缘羽化
    g.globalCompositeOperation='destination-in';
    const m=g.createRadialGradient(X(0.5),Y(0.5),S*0.3,X(0.5),Y(0.5),S*0.5); m.addColorStop(0,'rgba(0,0,0,1)'); m.addColorStop(0.8,'rgba(0,0,0,1)'); m.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=m; g.fillRect(0,0,S,S);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; faceCache.set(key,t); return t;
  }
  // 贴合头部椭球的前脸曲面片
  function facePatch(geoScale, center){
    const W=0.2, H=0.215, N=28; const g=new THREE.PlaneGeometry(W,H,N,N); const pos=g.attributes.position, uv=g.attributes.uv;
    const A=0.112*geoScale[0], B=0.112*geoScale[1], C=0.112*geoScale[2];
    for(let i=0;i<pos.count;i++){ const x=pos.getX(i), y=pos.getY(i)+0.105; const q=1-(x/A)**2-((y-center)/B)**2; const z=C*Math.sqrt(Math.max(0.02,q))+0.0022; pos.setXYZ(i,x,y,z); }
    g.computeVertexNormals(); return g; }
  const shade=(hex,k)=>'#'+new THREE.Color(hex).multiplyScalar(k).getHexString();

  const L1=0.45, L2=0.43, FOOT=0.07;
  const legOf=F=>F?{L1:0.5,L2:0.48,HIP:1.05}:{L1:0.45,L2:0.43,HIP:0.95};   // 女性腿更长
  function build(sp){
    const F=sp.sex==='f';
    const root=new THREE.Group(); root.scale.setScalar(F?0.93:1);
    const LG=legOf(F), L1=LG.L1, L2=LG.L2, HIP=LG.HIP;
    const J={}; const skin=sp.skin, hair=sp.hair;
    const top=sp.top, bottom=sp.bottom||sp.top, sleeve=sp.cardigan||sp.top;
    // ---- 骨盆（臀部）----
    const pelvis=new THREE.Group(); pelvis.position.y=HIP; root.add(pelvis); J.pelvis=pelvis;
    const ps=Seg();
    if(F){ ps.add(sph(0.15,16,10,0,Math.PI*2,Math.PI*0.35,Math.PI*0.65),bottom,{p:[0,0.0,0],s:[1.02,0.95,0.8]}); ps.add(cyl(0.118,0.15,0.12,16),bottom,{p:[0,0.07,0],s:[1,1,0.8]}); }
    let skirt=null; if(F){ const ks=Seg(); ks.add(cyl(0.172,0.15,L1-0.02,20),bottom,{p:[0,-0.06-(L1-0.02)/2,0],s:[1,1,0.84]}); ks.add(cyl(0.151,0.151,0.012,20),shade(bottom,0.8),{p:[0,-0.06-(L1-0.02)+0.006,0],s:[1,1,0.85]}); skirt=ks.mesh(); pelvis.add(skirt); }
    else { ps.add(cyl(0.158,0.166,0.2,12),bottom,{p:[0,0.02,0],s:[1,1,0.72]}); }
    if(sp.book) ps.add(bx(0.2,0.03,0.15),sp.book,{p:[0,0.2,0.34],r:[-0.9,0,0]});
    pelvis.add(ps.mesh());
    // ---- 腿 ----
    for(const sd of [1,-1]){ const k=sd>0?'L':'R';
      const th=new THREE.Group(); th.position.set(sd*(F?0.085:0.095),0,0); pelvis.add(th); J['th'+k]=th;
      const ts=Seg();
      if(F){ ts.add(cyl(0.074,0.056,L1+0.02,14),sp.stocking||'#e3bd9f',{p:[0,-L1/2,0]}); }
      else ts.add(cyl(0.078,0.068,L1+0.02,10),bottom,{p:[0,-L1/2,0]});
      const tm=ts.mesh(); th.add(tm);
      const sh=new THREE.Group(); sh.position.y=-L1; th.add(sh); J['sh'+k]=sh;
      const ss=Seg();
      if(F){ ss.add(cyl(0.056,0.05,0.06,14),sp.stocking||'#e3bd9f',{p:[0,-0.02,0]}); ss.add(sph(0.05,12,8),sp.stocking||'#e3bd9f',{p:[0,-0.03,0.004],s:[1,0.8,0.95]}); ss.add(cyl(0.05,0.03,L2-0.04,14),sp.stocking||'#e3bd9f',{p:[0,-L2/2-0.02,0]});
        ss.add(bx(0.07,0.05,0.17),sp.shoes,{p:[0,-L2-0.035,0.045],r:[0.22,0,0]});
        ss.add(sph(0.036,10,6),sp.shoes,{p:[0,-L2-0.05,0.12],s:[1,0.6,1.3]});
        ss.add(cyl(0.012,0.009,0.07,6),sp.shoes,{p:[0,-L2-0.035,-0.045]}); }
      else { ss.add(cyl(0.068,0.064,L2,10),bottom,{p:[0,-L2/2,0]});
        ss.add(bx(0.095,0.06,0.2),sp.shoes,{p:[0,-L2-0.04,0.045]}); ss.add(sph(0.048,10,6),sp.shoes,{p:[0,-L2-0.045,0.14],s:[1,0.6,1]}); }
      sh.add(ss.mesh(F?MAT_HOSE:MAT_SHINE)); }
    if(F){ // 坐姿裙摆：一整片，从胯部向前下方盖住并包住双腿（含两侧与下方），无接缝
      const S2=Seg(); S2.add(sph(0.15,16,10,0,Math.PI*2,Math.PI*0.35,Math.PI*0.65),bottom,{p:[0,0,0],s:[1.12,0.95,0.86]});
      const prof=[[0.001,0.0],[0.15,0.0],[0.172,-0.06],[0.184,-0.22],[0.18,-0.4],[0.166,-0.5],[0.12,-0.545],[0.001,-0.55]].map(([r,y])=>new THREE.Vector2(r,y));
      const lg=new THREE.LatheGeometry(prof,28); lg.rotateX(-Math.PI/2+0.3);
      S2.add(lg,bottom,{p:[0,-0.0,0.0],s:[1.04,0.92,0.95]});   // v35：前伸部分缩短到膝前
      // v35：裙摆前片自膝前垂下，盖住小腿上段，侧面呈屈膝轮廓；下段小腿与鞋露出、落在地面
      const prof2=[[0.001,0.0],[0.15,0.0],[0.165,-0.08],[0.17,-0.2],[0.165,-0.3],[0.15,-0.34],[0.001,-0.35]].map(([r,y])=>new THREE.Vector2(r,y));
      const lg2=new THREE.LatheGeometry(prof2,28); lg2.rotateX(0.12);
      S2.add(lg2,bottom,{p:[0,-0.02,0.47],s:[1.04,1,0.55]});
      const sm=S2.mesh(); pelvis.add(sm); J.skirtSit=sm; sm.visible=false; }
    // ---- 躯干 ----
    const torso=new THREE.Group(); torso.position.y=0.1; pelvis.add(torso); J.torso=torso;
    const tz=F?0.76:0.62;
    const tsg=Seg(); let pin=[-0.07,0.42,0.125], shY=F?0.42:0.44, shX=F?0.165:0.205, neckY=F?0.56:0.6;
    if(!F){
      tsg.add(cyl(0.19,0.172,0.6,14),top,{p:[0,0.18,0],s:[1,1,tz]});
      tsg.add(cap(0.072,0.3),top,{p:[0,0.445,0],r:[0,0,Math.PI/2],s:[1,1,0.85]});
      tsg.add(cyl(0.045,0.045,0.14,10),skin,{p:[0,0.54,0.005]});
      tsg.add(cyl(0.058,0.064,0.05,12),sp.shirt||'#f4f1ea',{p:[0,0.49,0.005]});
      const V=new THREE.Shape(); V.moveTo(-0.066,0.475); V.lineTo(0.066,0.475); V.lineTo(0,0.235); V.closePath();
      tsg.add(new THREE.ShapeGeometry(V),sp.shirt||'#f4f1ea',{p:[0,0,0.119],r:[-0.03,0,0]});
      if(sp.tie){ tsg.add(bx(0.034,0.2,0.007),sp.tie,{p:[0,0.345,0.124]}); tsg.add(bx(0.032,0.032,0.014),shade(sp.tie,0.8),{p:[0,0.455,0.122]});
        tsg.add(bx(0.024,0.024,0.007),sp.tie,{p:[0,0.245,0.124],r:[0,0,Math.PI/4]}); }
      const lap=shade(top,0.78);
      for(const sd of [1,-1]) tsg.add(bx(0.046,0.25,0.008),lap,{p:[sd*0.056,0.355,0.123],r:[-0.03,0,-sd*0.27]});
      for(const y of [0.2,0.12]) tsg.add(sph(0.012,8,6),'#1b1b1b',{p:[0,y,0.112]});
      if(sp.pocket){ tsg.add(bx(0.052,0.02,0.006),sp.pocket,{p:[0.1,0.385,0.106],r:[0,0.45,0]}); for(const dx of [-0.012,0.012]) tsg.add(bx(0.018,0.018,0.005),sp.pocket,{p:[0.1+dx,0.398,0.106],r:[0,0.45,Math.PI/4]}); }
    } else {
      tsg.add(cyl(0.128,0.112,0.26,18),top,{p:[0,0.13,0],s:[1,1,tz]});
      tsg.add(cyl(0.138,0.128,0.18,18),top,{p:[0,0.35,0],s:[1,1,tz]});
      tsg.add(cap(0.056,0.22),sleeve,{p:[0,0.425,0],r:[0,0,Math.PI/2],s:[1,1,0.9]});
      tsg.add(cyl(0.114,0.114,0.036,18),sp.belt||shade(top,0.6),{p:[0,0.025,0],s:[1,1,tz+0.02]});
      tsg.add(new THREE.CircleGeometry(0.066,16,Math.PI,Math.PI),skin,{p:[0,0.455,0.111],s:[1,0.75,1]});
      tsg.add(cyl(0.04,0.042,0.13,10),skin,{p:[0,0.5,0.005]});
      if(sp.collar) for(const sd of [1,-1]) tsg.add(sph(0.04,10,6),sp.collar,{p:[sd*0.035,0.452,0.112],s:[1.1,0.55,0.35],r:[0,0,sd*0.3]});
      if(sp.cardigan){ tsg.add(cyl(0.148,0.122,0.42,18,true,0.55,Math.PI*2-1.1),sp.cardigan,{p:[0,0.21,0],s:[1,1,tz+0.04]});
        for(const y of [0.12,0.22,0.32]) tsg.add(sph(0.009,6,4),'#efe6d0',{p:[0.085,y,0.098]}); }
      if(sp.jacketBtn) for(const y of [0.1,0.2,0.3]) tsg.add(sph(0.011,8,6),sp.jacketBtn,{p:[0,y,0.11]});
      if(sp.pearls) for(let i=0;i<18;i++){ const a=i/18*Math.PI*2; tsg.add(sph(0.0105,6,4),'#f6f1e6',{p:[0.072*Math.sin(a),0.47-0.03*Math.cos(a),0.06*Math.cos(a)+0.012]}); }
      pin=[-0.07,0.38,0.122];
    }
    torso.add(tsg.mesh());
    const pinM=new THREE.Mesh(new THREE.SphereGeometry(0.017,10,8),new THREE.MeshStandardMaterial({color:sp.accent,emissive:sp.accent,emissiveIntensity:0.8}));
    pinM.position.set(...pin); torso.add(pinM);
    // ---- 手臂 ----
    for(const sd of [1,-1]){ const k=sd>0?'L':'R';
      const ua=new THREE.Group(); ua.position.set(sd*shX,shY,0); torso.add(ua); J['ua'+k]=ua;
      const us=Seg(); const armC=F&&sp.short&&!sp.cardigan?skin:sleeve;
      us.add(cap(F?0.042:0.05,0.22),armC,{p:[0,-0.135,0]});
      if(F&&sp.short&&!sp.cardigan) us.add(cyl(0.056,0.052,0.1,10),top,{p:[0,-0.04,0]});
      ua.add(us.mesh());
      const fa=new THREE.Group(); fa.position.y=-0.27; ua.add(fa); J['fa'+k]=fa;
      const fs=Seg(); const foreC=(F&&(sp.short||sp.threeQ)&&!sp.cardigan)?skin:sleeve;
      fs.add(cap(F?0.036:0.043,0.19),foreC,{p:[0,-0.115,0]});
      if(!F) fs.add(cyl(0.046,0.046,0.03,10),sp.shirt||'#f4f1ea',{p:[0,-0.235,0]});
      fs.add(sph(0.045,10,8),skin,{p:[0,-0.285,0.008],s:[0.72,1.15,0.5]});
      fa.add(fs.mesh()); }
    // ---- 头 ----
    const head=new THREE.Group(); head.position.y=neckY; torso.add(head); J.head=head;
    const hs=Seg(); const hd=Seg();   // hd：程序化头颅/耳/鼻（换上 VRoid 头后隐藏）
    hd.add(sph(0.112,18,14),skin,{p:[0,0.105,0],s:[0.88,1.12,0.98]});
    for(const sd of [1,-1]){ hd.add(sph(0.024,10,8),skin,{p:[sd*0.097,0.1,-0.004],s:[0.42,1,0.72]}); hd.add(sph(0.013,8,6),shade(skin,0.86),{p:[sd*0.101,0.098,0.004],s:[0.3,1,0.6]}); }
    hd.add(sph(0.015,10,8),skin,{p:[0,0.088,0.104],s:[0.75,1.35,0.95]});   // 立体鼻梁/鼻头
    hd.add(sph(0.02,10,8),shade(skin,0.97),{p:[0,0.078,0.1],s:[1.25,0.6,0.8]});
    // 头发
    const hc=hair;
    if(!F){
      if(sp.hairStyle==='crew') hs.add(sph(0.118,18,10,0,Math.PI*2,0,1.12),hc,{p:[0,0.112,-0.008],r:[-0.35,0,0],s:[0.93,1.02,1.0]});
      else hs.add(sph(0.121,18,10,0,Math.PI*2,0,1.5),hc,{p:[0,0.112,-0.01],r:[-0.5,0,0],s:[0.93,1.08,1.02]});
      if(sp.hairStyle!=='crew') hs.add(sph(0.056,12,8),hc,{p:[-0.022,0.196,0.04],s:[1.45,0.5,1.3],r:[0.25,0,0.12]});
      if(sp.hairStyle==='wave') hs.add(sph(0.05,10,8),hc,{p:[0.03,0.2,0.05],s:[1.4,0.55,1.2]});
    } else {
      hs.add(sph(0.123,18,10,0,Math.PI*2,0,1.5),hc,{p:[0,0.12,-0.01],r:[-0.38,0,0],s:[0.98,1.04,1.02]});
      hs.add(sph(0.06,12,8),hc,{p:[0.035,0.2,0.065],s:[1.5,0.6,1.0],r:[0,0,-0.35]});
      const st=sp.hairStyle;
      if(st==='bouffant'||st==='flip'){ hs.add(sph(0.13,16,12),hc,{p:[0,0.19,-0.03],s:[1.02,0.82,1.05]});
        if(st==='flip') hs.add(sph(0.122,16,10,Math.PI/2+0.95,Math.PI*2-1.9,Math.PI*0.4,Math.PI*0.5),hc,{p:[0,0.12,-0.012],s:[1.0,1.05,1.04]});
        if(st==='flip') hs.add(tor(0.11,0.03,Math.PI*1.35,20),hc,{p:[0,0.035,-0.012],r:[Math.PI/2,-0.825*Math.PI,0],order:'YXZ'});
        else hs.add(sph(0.124,14,10,Math.PI/2+1.0,Math.PI*2-2.0,Math.PI*0.42,Math.PI*0.5),hc,{p:[0,0.1,-0.015],s:[1.02,1.0,1.05]}); }   // v32：蓬松发两侧与后侧包裹，前脸露出
      else if(st==='beehive'){ hs.add(sph(0.1,14,12),hc,{p:[0,0.27,-0.035],s:[1.0,1.35,1.05]}); hs.add(sph(0.12,14,10,0,Math.PI*2,Math.PI*0.45,Math.PI*0.4),hc,{p:[0,0.12,-0.02]}); }
      else if(st==='curls'){ hs.add(sph(0.125,14,10),hc,{p:[0,0.17,-0.02],s:[1,0.8,1]});
        for(let i=0;i<11;i++){ const a=Math.PI*0.32+i/10*Math.PI*1.36; hs.add(sph(0.042,10,8),hc,{p:[0.112*Math.sin(a),0.07+(i%2)*0.035,0.112*Math.cos(a)-0.01]}); } }
      else if(st==='updo'){ hs.add(sph(0.128,16,12),hc,{p:[0,0.2,-0.025],s:[1,0.8,1.05]}); hs.add(tor(0.06,0.032,Math.PI*2,16),hc,{p:[0,0.25,-0.09],r:[0.3,0,0]}); hs.add(sph(0.12,14,10,0,Math.PI*2,Math.PI*0.45,Math.PI*0.35),hc,{p:[0,0.12,-0.02]}); }
      else { // bob
        hs.add(sph(0.128,16,12),hc,{p:[0,0.175,-0.025],s:[1,0.8,1.02]}); hs.add(sph(0.128,16,10,Math.PI/2+0.85,Math.PI*2-1.7,Math.PI*0.3,Math.PI*0.5),hc,{p:[0,0.11,-0.012],s:[1.04,1.05,1.05]}); }
    }
    if(sp.glasses){ const gc=sp.glasses==='cat'?'#14100e':'#3a2216';
      for(const sd of [1,-1]){ hs.add(tor(0.027,0.0038,Math.PI*2,16),gc,{p:[sd*0.04,0.058,0.108],s:[1.15,0.82,1]}); hs.add(bx(0.006,0.01,0.1),gc,{p:[sd*0.094,0.064,0.058]});
        if(sp.glasses==='cat') hs.add(bx(0.03,0.01,0.01),gc,{p:[sd*0.07,0.076,0.104],r:[0,0,sd*0.45]}); }
      hs.add(bx(0.15,0.014,0.012),gc,{p:[0,0.074,0.108]}); }
    if(sp.hat){ hs.add(cyl(0.175,0.175,0.012,22),sp.hat,{p:[0,0.222,0.0],s:[1,1,1.12],r:[-0.06,0,0]});
      hs.add(cyl(0.088,0.115,0.08,16),sp.hat,{p:[0,0.262,-0.003],s:[1,1,1.12]}); hs.add(sph(0.088,14,6,0,Math.PI*2,0,Math.PI/2),sp.hat,{p:[0,0.299,-0.003],s:[1,0.3,1.12]}); hs.add(cyl(0.116,0.117,0.022,16),sp.band||'#1a1512',{p:[0,0.235,-0.003],s:[1,1,1.12]}); }
    head.add(hs.mesh()); const hdm=hd.mesh(); head.add(hdm);
    { const fm=new THREE.Mesh(facePatch([0.88,1.12,0.98],0.105),new THREE.MeshStandardMaterial({map:faceTexture(sp,F),transparent:true,roughness:0.62,depthWrite:false}));
      fm.renderOrder=1; head.add(fm); J.face=fm; }
    J.hd=hdm; J.sp=sp; built.push({head,J,F}); if(HEAD) attachHead(built[built.length-1]);
    const anchor=new THREE.Object3D(); anchor.position.y=0.42; head.add(anchor);
    J.skirt=skirt; return {root,J,pin:pinM,anchor,F};
  }

  // ---- 姿势 ----
  // o: {mode:'walk'|'stand'|'sit', t, ph, seat (坐面高度，世界单位), dz, act:'type'|'lap'|'think'|'wave'|'cheer'|'browse'|'read', lean}
  function pose(P,o){ const J=P.J, sc=P.root.scale.y, t=o.t, ph=o.ph||0; const LG=legOf(P.F), L1=LG.L1, L2=LG.L2, HIP=LG.HIP;
    let la=[0,0,0.07], lf=-0.12, ra=[0,0,-0.07], rf=-0.12; // 上臂 xyz，前臂 x
    J.head.rotation.y*=0.9;
    if(o.mode==='walk'){ const s=Math.sin(t*9+ph);
      J.pelvis.position.set(0,HIP,0); J.torso.rotation.x=-0.04;
      J.thL.rotation.set(-s*0.45,0,0); J.thR.rotation.set(s*0.45,0,0);
      J.shL.rotation.x=0.1+Math.max(0,s)*0.5; J.shR.rotation.x=0.1+Math.max(0,-s)*0.5;
      la=[s*0.4,0,0.06]; ra=[-s*0.4,0,-0.06]; lf=rf=-0.25; }
    else if(o.mode==='sit'){
      const hip=(o.seat+0.065)/sc; const kneeY=L2+FOOT;
      let th=Math.acos(Math.min(1,Math.max(0,(hip-kneeY)/L1))); th=Math.max(th,0.9); let phi=0;
      const ky=hip-L1*Math.cos(th); if(ky<kneeY){ phi=Math.acos(Math.min(1,Math.max(0.2,(ky-FOOT)/L2))); }
      J.pelvis.position.set(0,hip,(o.dz||0)/sc); J.torso.rotation.x=o.lean||0;
      J.thL.rotation.set(-th,0,0.03); J.thR.rotation.set(-th,0,-0.03);
      J.shL.rotation.x=th-phi; J.shR.rotation.x=th-phi;
      la=[-0.3,0,0.12]; ra=[-0.3,0,-0.12]; lf=rf=-1.05; }
    else { J.pelvis.position.set(0,HIP,0); J.torso.rotation.x=0; J.thL.rotation.set(0,0,0.02); J.thR.rotation.set(0,0,-0.02); J.shL.rotation.x=0; J.shR.rotation.x=0; }
    if(P.F){ const sit=o.mode==='sit'; J.skirt.visible=!sit; J.skirtSit.visible=sit;  }
    const a=o.act;
    if(a==='type'&&o.mode==='sit'){ const k=Math.sin(t*14+ph)*0.06; la=[-0.95+k,0,0.18]; ra=[-0.95-k,0,-0.18]; lf=-0.5; rf=-0.5; }
    else if(a==='browse'&&o.mode==='sit'){ la=[-0.95,0,0.18]; ra=[-0.95,0,-0.18]; lf=rf=-0.5; J.head.rotation.y=Math.sin(t*0.9+ph)*0.3; }
    else if(a==='read'){ la=[-0.55,0,0.2]; ra=[-0.55,0,-0.2]; lf=rf=-1.3; }
    if(a==='think'){ ra=[-0.75,0,0.42]; rf=-2.35; }
    else if(a==='wave'){ ra=[0,0,-2.5]; rf=-0.25+Math.sin(t*9+ph)*0.35; }
    else if(a==='cheer'){ la=[0,0,2.5]; ra=[0,0,-2.5]; lf=rf=-0.2; }
    J.uaL.rotation.set(la[0],la[1],la[2]); J.uaR.rotation.set(ra[0],ra[1],ra[2]); J.faL.rotation.x=lf; J.faR.rotation.x=rf;
  }
  // ---- VRoid 头（接待员同款 AvatarSample_D，CC0）：精细的眼白/虹膜/睫毛/眉/鼻/唇/耳 ----
  const HC={s:1.0, y:0.0, z:0.0};
  function tint(hex, base){ return new THREE.Color(hex); }
  function attachHead(b){ const {head,J,F}=b, sp=J.sp;
    const h=HEAD.clone(true); h.rotation.y=Math.PI; h.scale.setScalar(HC.s); h.position.set(0,HC.y,HC.z);
    const base=new THREE.Color('#f6dccb'), sk=new THREE.Color(sp.skin);
    const ratio=new THREE.Color(sk.r/base.r, sk.g/base.g, sk.b/base.b);
    h.traverse(o=>{ if(!o.isMesh) return; o.castShadow=true; o.frustumCulled=false; const src=Array.isArray(o.material)?o.material[0]:o.material; const nm=src.name||'';
      const mt=src.clone(); o.material=mt; mt.metalness=0;
      if(/SKIN|HeadSkin/.test(nm)){ mt.color.copy(ratio); }
      if(/EyeIris/.test(nm) && sp.iris){ mt.color.set(sp.iris).multiplyScalar(1.6); }
      if(/FaceMouth/.test(nm)){ if(F) mt.color.set(sp.lips||'#b3262e').multiplyScalar(1.5); else mt.color.set('#ffffff'); }
      if(/FaceBrow/.test(nm)){ mt.color.set(sp.hair).multiplyScalar(F?0.9:0.7); }
      if(/Eyeline|Eyelash/.test(nm)){ mt.color.set(F?'#1a0f0e':'#2a1c16'); }
    });
    head.add(h); J.vhead=h; J.hd.visible=false; if(J.face) J.face.visible=false; }
  function setHeadTemplate(scene){ HEAD=scene; for(const b of built) if(!b.J.vhead) attachHead(b); }
  return {build,pose,setHeadTemplate,HC};
}

// 每位 Bot 的造型（Mad Men 1960s 办公室）：性别、服装、发型与身份色点缀
export const PEOPLE={
  aiorg:   {iris:'#3e5c7a',sex:'m',skin:'#f0c8a8',hair:'#3b2a1e',top:'#1f2a44',tie:'#0ea5a4',pocket:'#f4f1ea',shoes:'#1a1412',accent:'#0ea5a4',look:'海军蓝两粒扣窄驳领西装 + 青绿窄领带 + 白方巾，侧分油头'},
  marshall:{iris:'#3b4a5e',sex:'m',skin:'#e9bd9a',hair:'#141010',top:'#2f3237',tie:'#2563eb',pocket:'#f4f1ea',shoes:'#141010',accent:'#2563eb',look:'炭灰窄驳领西装 + 宝蓝窄领带 + 白方巾，黑色侧分油头（Don Draper 式）'},
  herald:  {iris:'#5a6b3a',sex:'m',skin:'#f2cfb2',hair:'#5a3d27',top:'#6b6f74',tie:'#dc2626',pocket:'#dc2626',shoes:'#3b2416',hat:'#3a3530',band:'#dc2626',accent:'#dc2626',look:'中灰西装 + 红窄领带/红方巾 + 红缎带软呢帽（报人造型）'},
  emba:    {iris:'#4a3526',sex:'m',skin:'#e6b896',hair:'#a3a19c',top:'#5b4636',tie:'#92400e',pocket:'#d8c7a3',shoes:'#3b2416',glasses:'horn',accent:'#92400e',look:'棕色粗花呢西装 + 赭色领带 + 玳瑁色角框眼镜，银灰发（教授）'},
  feynman: {iris:'#4e6a4a',sex:'m',skin:'#f1d0b4',hair:'#7a4a2a',hairStyle:'wave',top:'#8a8f94',tie:'#16a34a',pocket:'#f4f1ea',shoes:'#1a1412',accent:'#16a34a',look:'浅灰西装 + 绿色窄领带，栗色微卷蓬松侧分'},
  damo:    {iris:'#3a2a20',sex:'m',skin:'#d9a47e',hair:'#5e5a56',top:'#3e4236',tie:'#ea580c',pocket:'#ea580c',shoes:'#1a1412',accent:'#ea580c',look:'橄榄炭色西装 + 橙色领带/方巾，椒盐色短发'},
  bugcheck:{iris:'#4a5a6a',sex:'m',skin:'#f3d2b8',hair:'#a07c4a',top:'#232d40',tie:'#475569',pocket:'#f4f1ea',shoes:'#141010',glasses:'horn',accent:'#94a3b8',look:'深海军蓝西装 + 石板灰领带 + 黑色角框眼镜，沙金色侧分'},
  urban:   {iris:'#4f7aa0',sex:'m',skin:'#e8b996',hair:'#c8a45c',hairStyle:'crew',top:'#2b2d31',tie:'#0284c7',pocket:'#0284c7',shoes:'#141010',accent:'#0284c7',look:'炭黑西装 + 天蓝领带/方巾，金色平头（crew cut）'},
  bus:     {iris:'#3a2a20',sex:'m',skin:'#c98d68',hair:'#2a1d14',top:'#6a4a33',tie:'#ca8a04',pocket:'#f4f1ea',shoes:'#3b2416',accent:'#ca8a04',look:'咖啡色西装 + 芥末金领带，深棕侧分油头'},
  finance: {iris:'#4a3526',sex:'m',skin:'#f0c8a8',hair:'#3d2414',top:'#1b2338',tie:'#15803d',pocket:'#15803d',shoes:'#141010',accent:'#15803d',look:'午夜蓝西装 + 墨绿领带/方巾，深栗色油头'},
  oakley:  {iris:'#3f6a8a',stocking:'#e3bd9f',lips:'#a3232b',sex:'f',skin:'#f6d6c0',hair:'#a8401c',hairStyle:'updo',top:'#5b2a86',shoes:'#2a1530',pearls:true,threeQ:true,lips:'#b3262e',accent:'#a78bfa',look:'紫罗兰合身连衣裙（七分袖、收腰）+ 珍珠项链 + 盘起的红发（Joan 式）'},
  social:  {iris:'#4f7f9a',stocking:'#1d1a1c',lips:'#b8264a',sex:'f',skin:'#f3d2b8',hair:'#e6d3a1',hairStyle:'flip',top:'#c2185b',cardigan:'#f1ead8',shoes:'#c2185b',pearls:true,accent:'#db2777',look:'玫红鞘形裙 + 奶油色开衫 + 珍珠，铂金外翻卷蓬发'},
  health:  {iris:'#5a3d24',stocking:'#8a8c90',lips:'#b5413a',sex:'f',skin:'#e9bd9a',hair:'#4a2e1e',hairStyle:'curls',top:'#0f7a5a',short:true,belt:'#f1ead8',shoes:'#f1ead8',accent:'#10b981',look:'翡翠绿短袖鞘形裙 + 奶白腰带与浅口鞋，深棕定型卷发'},
  design:  {iris:'#5a6b3a',stocking:'#6b4632',lips:'#a82a2e',sex:'f',skin:'#f1d0b4',hair:'#6b4a2e',hairStyle:'bob',top:'#a01f3d',jacketBtn:'#f4e7c8',collar:'#f4f1ea',shoes:'#1a1412',accent:'#e11d48',look:'绯红短外套套裙（白色彼得潘领、金扣）+ 棕色波波头（Peggy 式）'},
  film:    {iris:'#3a2a22',stocking:'#d8b39a',lips:'#8e1f2a',sex:'f',skin:'#f0c8a8',hair:'#141012',hairStyle:'beehive',top:'#1d1b22',cardigan:'#7e3fbf',shoes:'#1d1b22',accent:'#a855f7',look:'黑色小黑裙 + 紫色开衫，乌黑蜂窝高髻'},
  humanity:{iris:'#5a6b70',stocking:'#b9a08c',lips:'#9c3b3b',sex:'f',skin:'#e6c1a3',hair:'#c9c7c2',hairStyle:'curls',top:'#7a5a2a',jacketBtn:'#d9b56a',shoes:'#3b2416',glasses:'cat',pearls:true,accent:'#d97706',look:'驼棕粗花呢套裙 + 珍珠 + 猫眼眼镜，银白定型卷发'},
  fashion: {iris:'#4a3526',stocking:'#3a3a40',lips:'#c8455a',sex:'f',skin:'#f6d6c0',hair:'#3a2418',hairStyle:'bouffant',top:'#f2a7c3',jacketBtn:'#f6f1e6',collar:'#f6f1e6',shoes:'#f2a7c3',pearls:true,accent:'#f472b6',look:'粉色无领套裙（Jackie 式）+ 珍珠 + 深棕蓬松发'},
  advisor: {iris:'#5a7a4a',stocking:'#7a5238',lips:'#b3302f',sex:'f',skin:'#efc9aa',hair:'#8a3b1e',hairStyle:'bob',top:'#2d2f7a',collar:'#f4f1ea',short:true,shoes:'#1a1412',accent:'#6366f1',look:'靛蓝短袖连衣裙 + 白色小圆领，赤褐色波波头'},
  kb:      {iris:'#3a2a22',stocking:'#c9a68c',lips:'#9e2b33',sex:'f',skin:'#e8b996',hair:'#1a1412',hairStyle:'flip',top:'#0f5f59',cardigan:'#c9a13b',shoes:'#1a1412',glasses:'cat',book:'#7a1f2b',accent:'#14b8a6',look:'孔雀绿连衣裙 + 芥末黄开衫 + 黑色猫眼眼镜，乌黑外翻发，手捧书'},
  life:    {iris:'#4f7aa0',stocking:'#5a5c62',lips:'#c2504a',sex:'f',skin:'#f6dcc6',hair:'#e3c27a',hairStyle:'curls',top:'#9cc26a',short:true,belt:'#f6f1e6',shoes:'#f6f1e6',pearls:true,accent:'#84cc16',look:'青柠绿短袖收腰连衣裙 + 白腰带 + 珍珠，金色定型卷发（Betty 式）'},
};
