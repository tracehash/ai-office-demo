// 创意区（Mad Men 风格创意休息室）：位于专注舱与开放工位之间的空地。
// 参考：S4E12「Blowing Smoke」创意大堂（橙色沙发 + 蓝色墙面）、橙色沙发与钉满草图的墙、工作台/台灯/图钉板/物料架。
// 半开放：矮玻璃钢框隔断 + 半高胡桃木墙；橙色沙发/单椅围白色矮茶几；蓝色装饰墙（框画广告）；橙色草图墙；绘图台/工作台/台灯；物料架。
// 比例按真人尺度：三人沙发长 2.3m、座高 0.46m、座深 ~0.7m、靠背顶 0.92m（原休息区焦糖沙发过大已另行缩小）。
export function buildCreative(X){
  const {THREE,scene,MAT,canvasTex,glowMat,plant,roomLabel}=X;
  const G=new THREE.Group(); G.name='creative'; scene.add(G);
  let seed=20261215; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
  const std=(color,o)=>new THREE.MeshStandardMaterial(Object.assign({color:color,roughness:0.8,metalness:0},o||{}));
  const K={ orange:std('#d9692a',{roughness:0.55}), orangeDk:std('#b4501b',{roughness:0.6}), blue:std('#2f6f9f',{roughness:0.92}), cork:std('#d6742f',{roughness:0.95}),
    chrome:std('#cfd4d8',{metalness:0.7,roughness:0.25}), steel:std('#33353a',{metalness:0.5,roughness:0.4}), white:std('#f3f0e8',{roughness:0.4}), cream:std('#e8e1d0',{roughness:0.85}),
    paper:std('#fbf8ee',{roughness:0.9}), teal:std('#3d8a92',{roughness:0.8}), glass:std('#c9dbe2',{transparent:true,opacity:0.2,roughness:0.05,metalness:0.35,depthWrite:false}) };
  const WAL=MAT.walnut, WALD=MAT.walnutDark||MAT.walnut;
  const bx=(p,w,h,d,m,x,y,z,cast)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=cast!==false; o.receiveShadow=true; p.add(o); return o; };
  const cy=(p,rt,rb,h,m,x,y,z,seg,cast)=>{ const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||14),m); o.position.set(x,y,z); o.castShadow=cast!==false; o.receiveShadow=true; p.add(o); return o; };
  const grp=(x,z,ry,p)=>{ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry||0; (p||G).add(g); return g; };
  const Y0=0.08;   // 地毯面
  // ---------- 纹理 ----------
  const sketchTex=(seedv,kind)=>canvasTex(128,(c,s)=>{ let r=seedv; const q=()=>{ r=(r*16807)%2147483647; return r/2147483647; };
    c.fillStyle=kind===1?'#f3e9c6':kind===2?'#e9eef2':'#fbf8ee'; c.fillRect(0,0,s,s); c.strokeStyle='rgba(40,40,50,0.75)'; c.lineWidth=2;
    if(kind===0){ c.beginPath(); c.ellipse(s*0.5,s*0.42,s*0.2,s*0.26,0,0,Math.PI*2); c.stroke(); c.beginPath(); c.moveTo(s*0.3,s*0.9); c.quadraticCurveTo(s*0.5,s*0.55,s*0.7,s*0.9); c.stroke(); }
    else if(kind===1){ for(let i=0;i<6;i++){ c.beginPath(); c.moveTo(q()*s,q()*s); c.bezierCurveTo(q()*s,q()*s,q()*s,q()*s,q()*s,q()*s); c.stroke(); } }
    else { c.strokeRect(s*0.14,s*0.16,s*0.72,s*0.5); for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(s*0.14,s*(0.74+i*0.045)); c.lineTo(s*(0.4+q()*0.45),s*(0.74+i*0.045)); c.stroke(); } c.fillStyle='rgba(217,105,42,0.8)'; c.fillRect(s*0.2,s*0.22,s*0.26,s*0.3); }
  });
  const SK=[sketchTex(11,0),sketchTex(23,1),sketchTex(37,2),sketchTex(51,0),sketchTex(67,1)].map(t=>std('#ffffff',{map:t,roughness:0.9}));
  const adTex=(i)=>canvasTex(256,(c,s)=>{ const pal=[['#f2d9a0','#b4501b','#2f6f9f'],['#2f6f9f','#f6e7b8','#d9692a'],['#e9e1cf','#33353a','#c24a2a']][i%3];
    c.fillStyle=pal[0]; c.fillRect(0,0,s,s); c.fillStyle=pal[1]; if(i%3===0){ c.beginPath(); c.arc(s*0.5,s*0.42,s*0.27,0,Math.PI*2); c.fill(); c.fillStyle=pal[2]; c.fillRect(s*0.1,s*0.78,s*0.8,s*0.06); }
    else if(i%3===1){ c.beginPath(); c.moveTo(s*0.15,s*0.8); c.lineTo(s*0.5,s*0.15); c.lineTo(s*0.85,s*0.8); c.closePath(); c.fill(); c.fillStyle=pal[2]; c.fillRect(s*0.1,s*0.84,s*0.8,s*0.05); }
    else { c.fillRect(s*0.12,s*0.14,s*0.76,s*0.44); c.fillStyle=pal[2]; c.beginPath(); c.arc(s*0.5,s*0.36,s*0.14,0,Math.PI*2); c.fill(); c.fillStyle=pal[1]; c.fillRect(s*0.1,s*0.72,s*0.8,s*0.05); }
    c.fillStyle=pal[i%3===1?0:1]; c.font='bold 26px sans-serif'; c.textAlign='center'; c.fillText(['SUNRISE','MODERN','BLUE MOON'][i%3],s/2,s*0.93); });
  const rugTex=canvasTex(256,(c,s)=>{ c.fillStyle='#3a3e47'; c.fillRect(0,0,s,s); c.strokeStyle='#d9692a'; c.lineWidth=7; c.strokeRect(10,10,s-20,s-20); c.strokeStyle='#efe7d8'; c.lineWidth=2.5; c.strokeRect(22,22,s-44,s-44);
    for(let i=0;i<260;i++){ c.fillStyle=rnd()<0.5?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.08)'; c.fillRect(rnd()*s,rnd()*s,2,2); } c.fillStyle='rgba(239,231,216,0.25)'; for(let i=0;i<7;i++) for(let j=0;j<4;j++){ c.beginPath(); c.arc(40+i*(s-80)/6,40+j*(s-80)/3,3,0,Math.PI*2); c.fill(); } });
  const pinTex=canvasTex(512,(c,s)=>{ c.fillStyle='#d6742f'; c.fillRect(0,0,s,s); for(let i=0;i<1400;i++){ c.fillStyle=rnd()<0.5?'rgba(255,255,255,0.06)':'rgba(80,30,0,0.08)'; c.fillRect(rnd()*s,rnd()*s,2,2); }
    for(let k=0;k<13;k++){ const w=70+rnd()*80, h=60+rnd()*90, x=20+rnd()*(s-w-40), y=20+rnd()*(s-h-40); c.save(); c.translate(x+w/2,y+h/2); c.rotate((rnd()-0.5)*0.28); c.fillStyle=['#fbf8ee','#f3e9c6','#e9eef2','#ffffff'][k%4]; c.shadowColor='rgba(0,0,0,0.3)'; c.shadowBlur=4; c.fillRect(-w/2,-h/2,w,h); c.shadowBlur=0;
      c.strokeStyle='rgba(30,30,40,0.7)'; c.lineWidth=1.6; for(let i=0;i<4;i++){ c.beginPath(); c.moveTo(-w/2+8,-h/2+14+i*(h-24)/3); c.bezierCurveTo(-w/4,-h/2+rnd()*h,w/4,-h/2+rnd()*h,w/2-8,-h/2+14+i*(h-24)/3); c.stroke(); }
      c.fillStyle='#b01e1e'; c.beginPath(); c.arc(0,-h/2+5,3,0,Math.PI*2); c.fill(); c.restore(); } });
  // ---------- 地毯 ----------
  { const o=bx(G,7.4,0.02,4.1,std('#ffffff',{map:rugTex,roughness:0.97}),2.35,0.07,2.1,false); }
  // ---------- 家具构件 ----------
  const lamp=(p,x,y,z,ry,reach)=>{ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry||0; p.add(g);   // 建筑师台灯：底座 + 两节臂 + 灯罩（朝 +z 方向伸出）
    cy(g,0.07,0.08,0.03,K.steel,0,0.015,0,14); const r=reach||0.35;
    const a1=bx(g,0.018,0.34,0.018,K.steel,0,0.19,0.02,false); a1.rotation.x=-0.25;
    const a2=bx(g,0.018,r,0.018,K.steel,0,0.35,0.02+r*0.45,false); a2.rotation.x=-1.25;
    const sh=cy(g,0.03,0.085,0.1,std('#e9e3d6',{roughness:0.5,side:THREE.DoubleSide}),0,0.33,0.02+r*0.9,16,false); sh.rotation.x=0.5;
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.025,8,6),glowMat('#ffd89a',0.9,3.0)); bulb.position.set(0,0.3,0.02+r*0.9+0.03); g.add(bulb); return g; };
  const tableLamp=(p,x,y,z)=>{ cy(p,0.05,0.06,0.2,K.cream,x,y+0.1,z,12,false); const sh=cy(p,0.09,0.15,0.17,std('#f4ead2',{roughness:0.6,emissive:'#ffcf8a',emissiveIntensity:0.25}),x,y+0.3,z,16,false); const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,6),glowMat('#ffd89a',0.8,2.8)); bulb.position.set(x,y+0.29,z); p.add(bulb); };
  const stool=(x,z,col)=>{ const g=grp(x,z,0); cy(g,0.2,0.2,0.05,col||K.orange,0,0.64,0,18); cy(g,0.022,0.022,0.54,K.chrome,0,0.36,0,8); cy(g,0.19,0.2,0.025,K.chrome,0,0.095,0,18); cy(g,0.16,0.16,0.012,K.chrome,0,0.3,0,18,false); return g; };
  const sofa=(x,z,ry,len,mat,awp)=>{ const g=grp(x,z,ry); const D=0.70, aw=awp||0.2, n=Math.max(1,Math.round(len/0.78));
    for(const sx of [-1,1]) for(const sz of [-1,1]) cy(g,0.026,0.017,0.14,WAL,sx*(len/2-0.12),Y0+0.07,sz*(D/2-0.1),8);
    bx(g,len,0.14,D,K.orangeDk,0,Y0+0.14+0.07,0);                                        // 底座
    const iw=len-2*aw, sw=iw/n;
    for(let i=0;i<n;i++){ const cx=-iw/2+sw*(i+0.5); bx(g,sw-0.02,0.12,D-0.22,mat,cx,Y0+0.28+0.06,0.11);       // 坐垫（座面高 ≈ 0.46）
      const b=bx(g,sw-0.02,0.44,0.17,mat,cx,Y0+0.4+0.22-0.04,-D/2+0.16); b.rotation.x=-0.1; }                   // 靠背垫（后倾）
    for(const sx of [-1,1]) bx(g,aw,0.42,D,mat,sx*(len/2-aw/2),Y0+0.22+0.21,0);                              // 扶手（顶高 0.64）
    bx(g,len,0.44,0.07,K.orangeDk,0,Y0+0.22+0.22+0.12,-D/2+0.035);                                          // 靠背后板
    return g; };
  const pillow=(p,x,y,z,col,ry)=>{ const o=bx(p,0.34,0.34,0.1,col,x,y,z); o.rotation.set(-0.22,ry||0,0.08); return o; };
  const armchair=(x,z,ry)=>sofa(x,z,ry,0.86,K.orange,0.13);
  const coffeeTable=(x,z,ry)=>{ const g=grp(x,z,ry); bx(g,0.58,0.04,1.15,K.white,0,Y0+0.38,0); bx(g,0.6,0.012,1.17,K.chrome,0,Y0+0.355,0,false);
    for(const sx of [-1,1]) for(const sz of [-1,1]) cy(g,0.014,0.012,0.34,K.chrome,sx*0.25,Y0+0.17,sz*0.52,8);
    bx(g,0.5,0.02,1.05,std('#e7dfcd'),0,Y0+0.12,0,false);
    cy(g,0.07,0.07,0.02,std('#2b2b30',{roughness:0.3}),0.0,Y0+0.41,-0.35,14,false);                           // 烟灰缸
    bx(g,0.24,0.012,0.3,std('#b4501b'),0.05,Y0+0.406,0.1,false).rotation.y=0.3; bx(g,0.22,0.012,0.28,std('#2f6f9f'),0.03,Y0+0.418,0.12,false).rotation.y=-0.2;   // 杂志
    cy(g,0.04,0.05,0.22,std('#8a4a1c',{roughness:0.2,transparent:true,opacity:0.85}),-0.12,Y0+0.51,0.42,12,false); for(const dz of [0.28,0.36]) cy(g,0.03,0.025,0.07,K.glass,0.1,Y0+0.44,dz,10,false);   // 酒瓶与酒杯
    return g; };
  const sideTable=(x,z)=>{ const g=grp(x,z,0); cy(g,0.22,0.22,0.035,WAL,0,Y0+0.5,0,18); cy(g,0.025,0.025,0.46,K.chrome,0,Y0+0.25,0,8); cy(g,0.17,0.19,0.02,K.chrome,0,Y0+0.01,0,16); tableLamp(g,0,Y0+0.52,0); return g; };
  const draftingTable=(x,z,ry)=>{ const g=grp(x,z,ry);
    for(const sx of [-1,1]){ bx(g,0.04,0.88,0.04,K.steel,sx*0.52,Y0+0.44,-0.3); bx(g,0.04,0.78,0.04,K.steel,sx*0.52,Y0+0.39,0.34); bx(g,0.03,0.03,0.7,K.steel,sx*0.52,Y0+0.14,0.02,false); }
    bx(g,1.06,0.03,0.03,K.steel,0,Y0+0.14,0.34,false);
    const bd=new THREE.Group(); bd.position.set(0,Y0+0.86,0); bd.rotation.x=0.3; g.add(bd);                          // 倾斜绘图板（后高前低）
    bx(bd,1.12,0.04,0.8,WAL,0,0,0); const pp=bx(bd,0.92,0.006,0.62,std('#ffffff',{map:SK[2].map,roughness:0.9}),0,0.024,0,false);
    bx(bd,1.12,0.035,0.06,WALD,0,0.0,0.4,false); bx(bd,0.5,0.01,0.01,K.steel,0.1,0.03,0.33,false);                  // 底边笔挡 + 丁字尺
    lamp(g,-0.52,Y0+0.9,-0.3,0,0.4);
    return g; };
  const workTable=(x,z,ry)=>{ const g=grp(x,z,ry); bx(g,1.9,0.05,0.9,WAL,0,Y0+0.73,0);
    for(const sx of [-1,1]) for(const sz of [-1,1]) bx(g,0.05,0.72,0.05,K.steel,sx*0.86,Y0+0.36,sz*0.38);
    bx(g,1.72,0.04,0.04,K.steel,0,Y0+0.1,-0.38,false); bx(g,1.72,0.04,0.04,K.steel,0,Y0+0.1,0.38,false);
    lamp(g,-0.7,Y0+0.755,-0.28,0.3,0.4);
    for(let i=0;i<7;i++){ const w=0.3+rnd()*0.18, d=0.22+rnd()*0.16; const s=bx(g,w,0.004,d,SK[i%5],-0.3+rnd()*1.1,Y0+0.76+i*0.0015,-0.1+rnd()*0.4,false); s.rotation.y=(rnd()-0.5)*0.9; }
    for(let i=0;i<2;i++){ const r=cy(g,0.035,0.035,0.62,K.cream,0.35-i*0.1,Y0+0.8,-0.3+i*0.05,10,false); r.rotation.z=Math.PI/2; r.rotation.y=0.2*i; }                  // 卷起的图纸
    cy(g,0.045,0.04,0.11,K.orange,0.75,Y0+0.81,-0.25,12,false); for(let i=0;i<4;i++){ const pn=cy(g,0.005,0.005,0.17,pickc(i),0.75+(i-1.5)*0.012,Y0+0.9,-0.25,5,false); pn.rotation.z=(i-1.5)*0.1; }   // 笔筒
    cy(g,0.04,0.035,0.09,K.white,0.5,Y0+0.8,0.2,12,false);                                                          // 马克杯
    return g; };
  function pickc(i){ return std(['#c24a2a','#2f6f9f','#2b2b30','#e0b84a'][i%4]); }
  const shelf=(x,z,ry)=>{ const g=grp(x,z,ry); const W=1.5,Dp=0.36,H=1.9;
    for(const sx of [-1,1]) bx(g,0.035,H,Dp,WAL,sx*(W/2-0.0175),Y0+H/2,0); bx(g,W-0.07,H-0.04,0.015,K.cream,0,Y0+H/2,-Dp/2+0.01,false);
    const ys=[0.06,0.5,0.92,1.34,1.78]; for(const y of ys) bx(g,W,0.03,Dp,WAL,0,Y0+y,0);
    for(let k=0;k<4;k++){ const yb=Y0+ys[k]+0.015; let cx=-W/2+0.1;
      while(cx<W/2-0.18){ const t=rnd(); let w;
        if(t<0.3){ w=0.3; bx(g,w,0.07+rnd()*0.07,0.22,K.paper,cx+w/2,yb+0.045,0.0); }                                   // 纸张
        else if(t<0.5){ w=0.16; const r=cy(g,0.05,0.05,0.3,K.cream,cx+0.07,yb+0.06,0,10); r.rotation.z=Math.PI/2; r.rotation.y=0.1; w=0.32; }   // 图纸卷
        else if(t<0.75){ w=0.12; const h=0.14+rnd()*0.12; cy(g,0.045,0.045,h,pickc(Math.floor(rnd()*4)),cx+w/2,yb+h/2,0.02,10); }                    // 罐子/颜料
        else { w=0.2+rnd()*0.12; const h=0.12+rnd()*0.16; bx(g,w,h,0.2,[K.orange,K.blue,K.teal,K.orangeDk][Math.floor(rnd()*4)],cx+w/2,yb+h/2,0.0); }  // 物料盒
        cx+=w+0.05; } }
    return g; };
  // ---------- 墙与隔断 ----------
  const XW=-1.6, ZN=-0.2, ZS=4.4, XE=6.4, WH=2.7, ZM=2.7;
  bx(G,0.12,WH,ZM-ZN,K.blue,XW,0.06+WH/2,(ZN+ZM)/2); bx(G,0.12,WH,ZS-ZM,K.cork,XW,0.06+WH/2,(ZM+ZS)/2);       // 西墙：北段蓝色装饰墙、南段橙色草图墙
  bx(G,0.15,0.12,ZS-ZN,WAL,XW+0.01,0.06+0.06,(ZN+ZS)/2); bx(G,0.17,0.05,ZS-ZN+0.04,WAL,XW+0.01,0.06+WH+0.025,(ZN+ZS)/2);   // 踢脚 + 压顶（胡桃木）
  bx(G,0.15,WH,0.06,WAL,XW+0.01,0.06+WH/2,ZM,false); bx(G,0.15,WH,0.06,WAL,XW+0.01,0.06+WH/2,ZS+0.0,false); bx(G,0.15,WH,0.06,WAL,XW+0.01,0.06+WH/2,ZN,false);   // 立柱
  const frame=(z,y,w,h,i)=>{ const fw=0.035; bx(G,0.04,h+fw*2,w+fw*2,WALD,XW+0.075,y,z,true); const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),std('#ffffff',{map:adTex(i),roughness:0.7})); pl.rotation.y=Math.PI/2; pl.position.set(XW+0.098,y,z); G.add(pl); };
  frame(0.5,1.78,0.62,0.82,0); frame(1.38,1.9,0.82,0.62,1); frame(2.2,1.76,0.56,0.8,2);                      // 框画复古广告
  { const k=[[2.95,1.55,0.3,0.4,0],[3.3,1.95,0.26,0.33,1],[3.65,1.45,0.34,0.26,2],[4.05,1.85,0.3,0.38,3],[3.15,1.2,0.26,0.32,4],[4.15,1.25,0.28,0.24,1],[3.55,2.25,0.3,0.2,2],[2.95,2.2,0.24,0.3,3]];   // 钉在橙色墙上的草图
    k.forEach((a,i)=>{ const pl=new THREE.Mesh(new THREE.PlaneGeometry(a[3],a[2]),SK[a[4]]); pl.rotation.y=Math.PI/2; pl.rotation.x=(rnd()-0.5)*0.2; pl.position.set(XW+0.066+i*0.0012,a[1],a[0]); pl.receiveShadow=true; G.add(pl);
      const pin=new THREE.Mesh(new THREE.SphereGeometry(0.014,6,5),std('#b01e1e')); pin.position.set(XW+0.073+i*0.0012,a[1]+a[2]/2-0.025,a[0]); G.add(pin); }); }
  // 北隔断：西段 = 半高胡桃木墙 + 玻璃钢框；入口缺口 2.2~3.4；东段 = 实墙 + 橙色草图钉板
  { const xa=XW, xb=2.2; bx(G,xb-xa,0.9,0.1,WAL,(xa+xb)/2,0.06+0.45,ZN); bx(G,xb-xa,0.04,0.14,WALD,(xa+xb)/2,0.06+0.92,ZN,false);
    const gl=new THREE.Mesh(new THREE.BoxGeometry(xb-xa-0.1,0.95,0.02),K.glass); gl.position.set((xa+xb)/2,0.06+0.94+0.475,ZN); gl.renderOrder=2; G.add(gl);
    for(const px of [xa+0.025,(xa+xb)/2,xb-0.025]) bx(G,0.05,1.0,0.06,K.steel,px,0.06+0.94+0.5,ZN,false); bx(G,xb-xa,0.04,0.06,K.steel,(xa+xb)/2,0.06+1.94,ZN,false);
    bx(G,0.06,2.2,0.08,K.steel,3.4,0.06+1.1,ZN); bx(G,1.2,0.05,0.08,K.steel,2.8,0.06+2.2,ZN,false);                       // 入口门框
    const xc=3.4, xd=XE; bx(G,xd-xc,2.2,0.1,K.cream,(xc+xd)/2,0.06+1.1,ZN); bx(G,xd-xc,0.12,0.13,WAL,(xc+xd)/2,0.06+0.06,ZN-0.0,false); bx(G,xd-xc,0.05,0.14,WAL,(xc+xd)/2,0.06+2.225,ZN,false);
    const pb=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.1),std('#ffffff',{map:pinTex,roughness:0.95})); pb.position.set(4.2,1.45,ZN+0.056); G.add(pb);
    bx(G,1.46,0.04,0.03,WALD,4.2,1.45+0.57,ZN+0.06,false); bx(G,1.46,0.04,0.03,WALD,4.2,1.45-0.57,ZN+0.06,false); bx(G,0.04,1.18,0.03,WALD,4.2-0.71,1.45,ZN+0.06,false); bx(G,0.04,1.18,0.03,WALD,4.2+0.71,1.45,ZN+0.06,false); }
  // 东侧、南侧：矮玻璃钢框隔断（高 0.95，局部留口）
  const lowScreen=(x0,z0,x1,z1)=>{ const L=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,0,(z0+z1)/2); g.rotation.y=a-Math.PI/2+Math.PI/2; G.add(g);
    // 局部 z 轴沿线段方向
    const gl=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.82,L-0.06),K.glass); gl.position.set(0,0.06+0.05+0.41,0); gl.renderOrder=2; g.add(gl);
    bx(g,0.05,0.05,L,WAL,0,0.06+0.05+0.845,0,false); bx(g,0.05,0.06,L,K.steel,0,0.06+0.03,0,false);
    const n=Math.max(1,Math.round(L/1.6)); for(let i=0;i<=n;i++) bx(g,0.05,0.93,0.05,K.steel,0,0.06+0.465,-L/2+L*i/n,false); return g; };
  lowScreen(XE,ZN,XE,2.9); lowScreen(XE,3.7,XE,ZS);   // v36：去掉南侧矮玻璃隔断（围挡）
  // ---------- 布置 ----------
  const SA=sofa(-1.05,1.35,Math.PI/2,2.3,K.orange); pillow(SA,-0.8,Y0+0.62,0.05,K.teal,0.1); pillow(SA,0.78,Y0+0.62,0.05,std('#e0b84a'),-0.1);
  coffeeTable(0.35,1.35,0);
  armchair(1.65,1.35,-Math.PI/2); armchair(0.35,2.78,Math.PI);
  sideTable(-1.2,2.83);
  draftingTable(-1.11,3.75,Math.PI/2); stool(-0.25,3.75,K.orange);
  workTable(1.25,3.5,0); stool(0.75,2.6,K.orange); stool(1.75,2.6,K.teal);   // v36：工作台与圆凳移到西南，给两位设计师/规划师的工位腾出东侧
  shelf(5.6,0.02,0);
  plant(5.95-7.3,3.85+7.6,0.8);
  roomLabel('创意区',2.4-7.3,0.2,4.62+7.6);
  G.position.set(-7.3,0,7.6);   // v35：整体搬到专注舱西侧（原阅读角/图书角位置）
  return G;
}
