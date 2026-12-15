// 1960 年代（Mad Men 风格）办公室人物：程序化低多边形人形，本项目原创（CC0）。
// 每个部位合并为一个网格（顶点色 + 共享材质），手机友好；骨架为分组层级，便于坐/站/走姿势。
export function makePeopleKit(THREE, mergeGeometries){
  const MAT=new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.74, metalness:0.02, side:THREE.DoubleSide});
  const MAT_SHINE=new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.32, metalness:0.05});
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
  const shade=(hex,k)=>'#'+new THREE.Color(hex).multiplyScalar(k).getHexString();

  const L1=0.45, L2=0.43, FOOT=0.07, HIP=L1+L2+FOOT;   // 0.95
  function build(sp){
    const F=sp.sex==='f';
    const root=new THREE.Group(); root.scale.setScalar(F?0.95:1);
    const J={}; const skin=sp.skin, hair=sp.hair;
    const top=sp.top, bottom=sp.bottom||sp.top, sleeve=sp.cardigan||sp.top;
    // ---- 骨盆（臀部）----
    const pelvis=new THREE.Group(); pelvis.position.y=HIP; root.add(pelvis); J.pelvis=pelvis;
    const ps=Seg();
    if(F){ ps.add(cyl(0.128,0.172,0.22,14),bottom,{p:[0,0.02,0],s:[1,1,0.8]}); }
    let skirt=null; if(F){ const ks=Seg(); ks.add(cyl(0.172,0.15,L1+0.1,16),bottom,{p:[0,-0.08-(L1+0.1)/2,0],s:[1,1,0.82]}); ks.add(cyl(0.151,0.151,0.012,16),shade(bottom,0.8),{p:[0,-0.08-(L1+0.1)+0.006,0],s:[1,1,0.83]}); skirt=ks.mesh(); pelvis.add(skirt); }
    else { ps.add(cyl(0.158,0.166,0.2,12),bottom,{p:[0,0.02,0],s:[1,1,0.72]}); }
    if(sp.book) ps.add(bx(0.2,0.03,0.15),sp.book,{p:[0,0.2,0.34],r:[-0.9,0,0]});
    pelvis.add(ps.mesh());
    // ---- 腿 ----
    for(const sd of [1,-1]){ const k=sd>0?'L':'R';
      const th=new THREE.Group(); th.position.set(sd*(F?0.085:0.095),0,0); pelvis.add(th); J['th'+k]=th;
      const ts=Seg();
      if(F) ts.add(cyl(0.1,0.088,L1+0.08,12),bottom,{p:[sd*-0.004,-(L1+0.08)/2+0.02,0],s:[1,1,0.95]});
      else ts.add(cyl(0.078,0.068,L1+0.02,10),bottom,{p:[0,-L1/2,0]});
      const tm=ts.mesh(); th.add(tm); if(F){ J['tm'+k]=tm; tm.visible=false; }
      const sh=new THREE.Group(); sh.position.y=-L1; th.add(sh); J['sh'+k]=sh;
      const ss=Seg();
      if(F){ ss.add(cyl(0.043,0.032,L2,10),sp.stocking||shade(skin,0.93),{p:[0,-L2/2,0]});
        ss.add(bx(0.07,0.05,0.17),sp.shoes,{p:[0,-L2-0.035,0.045],r:[0.22,0,0]});
        ss.add(sph(0.036,10,6),sp.shoes,{p:[0,-L2-0.05,0.12],s:[1,0.6,1.3]});
        ss.add(cyl(0.012,0.009,0.07,6),sp.shoes,{p:[0,-L2-0.035,-0.045]}); }
      else { ss.add(cyl(0.068,0.064,L2,10),bottom,{p:[0,-L2/2,0]});
        ss.add(bx(0.095,0.06,0.2),sp.shoes,{p:[0,-L2-0.04,0.045]}); ss.add(sph(0.048,10,6),sp.shoes,{p:[0,-L2-0.045,0.14],s:[1,0.6,1]}); }
      sh.add(ss.mesh(MAT_SHINE)); }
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
      tsg.add(cyl(0.15,0.122,0.26,14),top,{p:[0,0.13,0],s:[1,1,tz]});
      tsg.add(cyl(0.142,0.15,0.18,14),top,{p:[0,0.35,0],s:[1,1,tz]});
      tsg.add(cap(0.056,0.22),sleeve,{p:[0,0.425,0],r:[0,0,Math.PI/2],s:[1,1,0.9]});
      tsg.add(cyl(0.126,0.126,0.04,14),sp.belt||shade(top,0.6),{p:[0,0.025,0],s:[1,1,tz+0.02]});
      tsg.add(new THREE.CircleGeometry(0.066,16,Math.PI,Math.PI),skin,{p:[0,0.455,0.111],s:[1,0.75,1]});
      tsg.add(cyl(0.04,0.042,0.13,10),skin,{p:[0,0.5,0.005]});
      if(sp.collar) for(const sd of [1,-1]) tsg.add(sph(0.04,10,6),sp.collar,{p:[sd*0.035,0.452,0.112],s:[1.1,0.55,0.35],r:[0,0,sd*0.3]});
      if(sp.cardigan){ tsg.add(cyl(0.16,0.136,0.42,16,true,0.55,Math.PI*2-1.1),sp.cardigan,{p:[0,0.21,0],s:[1,1,tz+0.04]});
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
    const hs=Seg();
    hs.add(sph(0.112,18,14),skin,{p:[0,0.105,0],s:[0.88,1.12,0.98]});
    for(const sd of [1,-1]) hs.add(sph(0.026,8,6),shade(skin,0.95),{p:[sd*0.1,0.1,0],s:[0.5,1,0.8]});
    hs.add(sph(0.017,8,6),shade(skin,0.97),{p:[0,0.09,0.103],s:[0.8,1.25,1]});
    for(const sd of [1,-1]){ hs.add(sph(0.0135,8,6),'#241a16',{p:[sd*0.037,0.118,0.097]}); hs.add(bx(0.04,0.009,0.01),shade(hair,F?0.9:0.8),{p:[sd*0.04,0.148,0.096],r:[0,0,-sd*0.1]}); }
    hs.add(bx(F?0.034:0.038,F?0.011:0.008,0.01),F?(sp.lips||'#b3262e'):'#9a5f52',{p:[0,0.045,0.092]});
    if(F) for(const sd of [1,-1]) hs.add(sph(0.016,8,6),'#e79a8f',{p:[sd*0.056,0.075,0.08],s:[1,0.6,0.4]});
    // 头发
    const hc=hair;
    if(!F){
      hs.add(sph(0.121,18,10,0,Math.PI*2,0,1.5),hc,{p:[0,0.112,-0.01],r:[-0.5,0,0],s:[0.93,1.08,1.02]});
      hs.add(sph(0.056,12,8),hc,{p:[-0.022,0.196,0.04],s:[1.45,0.5,1.3],r:[0.25,0,0.12]});
      if(sp.hairStyle==='wave') hs.add(sph(0.05,10,8),hc,{p:[0.03,0.2,0.05],s:[1.4,0.55,1.2]});
    } else {
      hs.add(sph(0.123,18,10,0,Math.PI*2,0,1.5),hc,{p:[0,0.12,-0.01],r:[-0.38,0,0],s:[0.98,1.04,1.02]});
      hs.add(sph(0.06,12,8),hc,{p:[0.035,0.2,0.065],s:[1.5,0.6,1.0],r:[0,0,-0.35]});
      const st=sp.hairStyle;
      if(st==='bouffant'||st==='flip'){ hs.add(sph(0.13,16,12),hc,{p:[0,0.19,-0.03],s:[1.02,0.82,1.05]});
        if(st==='flip') hs.add(sph(0.122,16,10,Math.PI/2+0.95,Math.PI*2-1.9,Math.PI*0.4,Math.PI*0.5),hc,{p:[0,0.12,-0.012],s:[1.0,1.05,1.04]});
        if(st==='flip') hs.add(tor(0.11,0.03,Math.PI*1.35,20),hc,{p:[0,0.035,-0.012],r:[Math.PI/2,-0.825*Math.PI,0],order:'YXZ'});
        else hs.add(sph(0.12,14,10,0,Math.PI*2,Math.PI*0.45,Math.PI*0.5),hc,{p:[0,0.1,-0.02],s:[1.02,1.0,1.05]}); }
      else if(st==='beehive'){ hs.add(sph(0.1,14,12),hc,{p:[0,0.27,-0.035],s:[1.0,1.35,1.05]}); hs.add(sph(0.12,14,10,0,Math.PI*2,Math.PI*0.45,Math.PI*0.4),hc,{p:[0,0.12,-0.02]}); }
      else if(st==='curls'){ hs.add(sph(0.125,14,10),hc,{p:[0,0.17,-0.02],s:[1,0.8,1]});
        for(let i=0;i<11;i++){ const a=Math.PI*0.32+i/10*Math.PI*1.36; hs.add(sph(0.042,10,8),hc,{p:[0.112*Math.sin(a),0.07+(i%2)*0.035,0.112*Math.cos(a)-0.01]}); } }
      else if(st==='updo'){ hs.add(sph(0.128,16,12),hc,{p:[0,0.2,-0.025],s:[1,0.8,1.05]}); hs.add(tor(0.06,0.032,Math.PI*2,16),hc,{p:[0,0.25,-0.09],r:[0.3,0,0]}); hs.add(sph(0.12,14,10,0,Math.PI*2,Math.PI*0.45,Math.PI*0.35),hc,{p:[0,0.12,-0.02]}); }
      else { // bob
        hs.add(sph(0.128,16,12),hc,{p:[0,0.175,-0.025],s:[1,0.8,1.02]}); hs.add(sph(0.128,16,10,Math.PI/2+0.85,Math.PI*2-1.7,Math.PI*0.3,Math.PI*0.5),hc,{p:[0,0.11,-0.012],s:[1.04,1.05,1.05]}); }
    }
    if(sp.glasses){ const gc=sp.glasses==='cat'?'#14100e':'#3a2216';
      for(const sd of [1,-1]){ hs.add(tor(0.026,0.0065,Math.PI*2,14),gc,{p:[sd*0.04,0.12,0.11],s:[1.15,0.82,1]}); hs.add(bx(0.006,0.01,0.1),gc,{p:[sd*0.094,0.126,0.06]});
        if(sp.glasses==='cat') hs.add(bx(0.03,0.01,0.01),gc,{p:[sd*0.07,0.138,0.106],r:[0,0,sd*0.45]}); }
      hs.add(bx(0.15,0.014,0.012),gc,{p:[0,0.136,0.11]}); }
    if(sp.hat){ hs.add(cyl(0.175,0.175,0.012,22),sp.hat,{p:[0,0.222,0.0],s:[1,1,1.12],r:[-0.06,0,0]});
      hs.add(cyl(0.088,0.115,0.08,16),sp.hat,{p:[0,0.262,-0.003],s:[1,1,1.12]}); hs.add(sph(0.088,14,6,0,Math.PI*2,0,Math.PI/2),sp.hat,{p:[0,0.299,-0.003],s:[1,0.3,1.12]}); hs.add(cyl(0.116,0.117,0.022,16),sp.band||'#1a1512',{p:[0,0.235,-0.003],s:[1,1,1.12]}); }
    head.add(hs.mesh());
    const anchor=new THREE.Object3D(); anchor.position.y=0.42; head.add(anchor);
    J.skirt=skirt; return {root,J,pin:pinM,anchor,F};
  }

  // ---- 姿势 ----
  // o: {mode:'walk'|'stand'|'sit', t, ph, seat (坐面高度，世界单位), dz, act:'type'|'lap'|'think'|'wave'|'cheer'|'browse'|'read', lean}
  function pose(P,o){ const J=P.J, sc=P.root.scale.y, t=o.t, ph=o.ph||0;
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
    if(P.F){ const sit=o.mode==='sit'; J.skirt.visible=!sit; J.tmL.visible=J.tmR.visible=sit; }
    const a=o.act;
    if(a==='type'&&o.mode==='sit'){ const k=Math.sin(t*14+ph)*0.06; la=[-0.95+k,0,0.18]; ra=[-0.95-k,0,-0.18]; lf=-0.5; rf=-0.5; }
    else if(a==='browse'&&o.mode==='sit'){ la=[-0.95,0,0.18]; ra=[-0.95,0,-0.18]; lf=rf=-0.5; J.head.rotation.y=Math.sin(t*0.9+ph)*0.3; }
    else if(a==='read'){ la=[-0.55,0,0.2]; ra=[-0.55,0,-0.2]; lf=rf=-1.3; }
    if(a==='think'){ ra=[-0.75,0,0.42]; rf=-2.35; }
    else if(a==='wave'){ ra=[0,0,-2.5]; rf=-0.25+Math.sin(t*9+ph)*0.35; }
    else if(a==='cheer'){ la=[0,0,2.5]; ra=[0,0,-2.5]; lf=rf=-0.2; }
    J.uaL.rotation.set(la[0],la[1],la[2]); J.uaR.rotation.set(ra[0],ra[1],ra[2]); J.faL.rotation.x=lf; J.faR.rotation.x=rf;
  }
  return {build,pose,HIP};
}

// 每位 Bot 的造型（Mad Men 1960s 办公室）：性别、服装、发型与身份色点缀
export const PEOPLE={
  aiorg:   {sex:'m',skin:'#f0c8a8',hair:'#3b2a1e',top:'#1f2a44',tie:'#0ea5a4',pocket:'#f4f1ea',shoes:'#1a1412',accent:'#0ea5a4',look:'海军蓝两粒扣窄驳领西装 + 青绿窄领带 + 白方巾，侧分油头'},
  marshall:{sex:'m',skin:'#e9bd9a',hair:'#141010',top:'#2f3237',tie:'#2563eb',pocket:'#f4f1ea',shoes:'#141010',accent:'#2563eb',look:'炭灰窄驳领西装 + 宝蓝窄领带 + 白方巾，黑色侧分油头（Don Draper 式）'},
  herald:  {sex:'m',skin:'#f2cfb2',hair:'#5a3d27',top:'#6b6f74',tie:'#dc2626',pocket:'#dc2626',shoes:'#3b2416',hat:'#3a3530',band:'#dc2626',accent:'#dc2626',look:'中灰西装 + 红窄领带/红方巾 + 红缎带软呢帽（报人造型）'},
  emba:    {sex:'m',skin:'#e6b896',hair:'#a3a19c',top:'#5b4636',tie:'#92400e',pocket:'#d8c7a3',shoes:'#3b2416',glasses:'horn',accent:'#92400e',look:'棕色粗花呢西装 + 赭色领带 + 玳瑁色角框眼镜，银灰发（教授）'},
  feynman: {sex:'m',skin:'#f1d0b4',hair:'#7a4a2a',hairStyle:'wave',top:'#8a8f94',tie:'#16a34a',pocket:'#f4f1ea',shoes:'#1a1412',accent:'#16a34a',look:'浅灰西装 + 绿色窄领带，栗色微卷蓬松侧分'},
  damo:    {sex:'m',skin:'#d9a47e',hair:'#5e5a56',top:'#3e4236',tie:'#ea580c',pocket:'#ea580c',shoes:'#1a1412',accent:'#ea580c',look:'橄榄炭色西装 + 橙色领带/方巾，椒盐色短发'},
  bugcheck:{sex:'m',skin:'#f3d2b8',hair:'#a07c4a',top:'#232d40',tie:'#475569',pocket:'#f4f1ea',shoes:'#141010',glasses:'horn',accent:'#94a3b8',look:'深海军蓝西装 + 石板灰领带 + 黑色角框眼镜，沙金色侧分'},
  urban:   {sex:'m',skin:'#e8b996',hair:'#c8a45c',top:'#2b2d31',tie:'#0284c7',pocket:'#0284c7',shoes:'#141010',hat:'#7a7d80',band:'#0284c7',accent:'#0284c7',look:'炭黑西装 + 天蓝领带/方巾 + 浅灰软呢帽，金发'},
  bus:     {sex:'m',skin:'#c98d68',hair:'#2a1d14',top:'#6a4a33',tie:'#ca8a04',pocket:'#f4f1ea',shoes:'#3b2416',hat:'#5a4030',band:'#ca8a04',accent:'#ca8a04',look:'咖啡色西装 + 芥末金领带 + 棕色软呢帽，深棕发'},
  finance: {sex:'m',skin:'#f0c8a8',hair:'#3d2414',top:'#1b2338',tie:'#15803d',pocket:'#15803d',shoes:'#141010',accent:'#15803d',look:'午夜蓝西装 + 墨绿领带/方巾，深栗色油头'},
  oakley:  {sex:'f',skin:'#f6d6c0',hair:'#a8401c',hairStyle:'updo',top:'#5b2a86',shoes:'#2a1530',pearls:true,threeQ:true,lips:'#b3262e',accent:'#a78bfa',look:'紫罗兰合身连衣裙（七分袖、收腰）+ 珍珠项链 + 盘起的红发（Joan 式）'},
  social:  {sex:'f',skin:'#f3d2b8',hair:'#e6d3a1',hairStyle:'flip',top:'#c2185b',cardigan:'#f1ead8',shoes:'#c2185b',pearls:true,accent:'#db2777',look:'玫红鞘形裙 + 奶油色开衫 + 珍珠，铂金外翻卷蓬发'},
  health:  {sex:'f',skin:'#e9bd9a',hair:'#4a2e1e',hairStyle:'curls',top:'#0f7a5a',short:true,belt:'#f1ead8',shoes:'#f1ead8',accent:'#10b981',look:'翡翠绿短袖鞘形裙 + 奶白腰带与浅口鞋，深棕定型卷发'},
  design:  {sex:'f',skin:'#f1d0b4',hair:'#6b4a2e',hairStyle:'bob',top:'#a01f3d',jacketBtn:'#f4e7c8',collar:'#f4f1ea',shoes:'#1a1412',accent:'#e11d48',look:'绯红短外套套裙（白色彼得潘领、金扣）+ 棕色波波头（Peggy 式）'},
  film:    {sex:'f',skin:'#f0c8a8',hair:'#141012',hairStyle:'beehive',top:'#1d1b22',cardigan:'#7e3fbf',shoes:'#1d1b22',accent:'#a855f7',look:'黑色小黑裙 + 紫色开衫，乌黑蜂窝高髻'},
  humanity:{sex:'f',skin:'#e6c1a3',hair:'#c9c7c2',hairStyle:'curls',top:'#7a5a2a',jacketBtn:'#d9b56a',shoes:'#3b2416',glasses:'cat',pearls:true,accent:'#d97706',look:'驼棕粗花呢套裙 + 珍珠 + 猫眼眼镜，银白定型卷发'},
  fashion: {sex:'f',skin:'#f6d6c0',hair:'#3a2418',hairStyle:'bouffant',top:'#f2a7c3',jacketBtn:'#f6f1e6',collar:'#f6f1e6',shoes:'#f2a7c3',pearls:true,accent:'#f472b6',look:'粉色无领套裙（Jackie 式）+ 珍珠 + 深棕蓬松发'},
  advisor: {sex:'f',skin:'#efc9aa',hair:'#8a3b1e',hairStyle:'bob',top:'#2d2f7a',collar:'#f4f1ea',short:true,shoes:'#1a1412',accent:'#6366f1',look:'靛蓝短袖连衣裙 + 白色小圆领，赤褐色波波头'},
  kb:      {sex:'f',skin:'#e8b996',hair:'#1a1412',hairStyle:'flip',top:'#0f5f59',cardigan:'#c9a13b',shoes:'#1a1412',glasses:'cat',book:'#7a1f2b',accent:'#14b8a6',look:'孔雀绿连衣裙 + 芥末黄开衫 + 黑色猫眼眼镜，乌黑外翻发，手捧书'},
  life:    {sex:'f',skin:'#f6dcc6',hair:'#e3c27a',hairStyle:'curls',top:'#9cc26a',short:true,belt:'#f6f1e6',shoes:'#f6f1e6',pearls:true,accent:'#84cc16',look:'青柠绿短袖收腰连衣裙 + 白腰带 + 珍珠，金色定型卷发（Betty 式）'},
};
