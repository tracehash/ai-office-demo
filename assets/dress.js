// 接待员「换装」：ANA 地勤/客室风制服（浅灰西装 + 炭灰铅笔裙 + 领巾 + 肉色连裤袜）与低位盘发（程序化生成）
// 基础人物：VRoid Project「AvatarSample_D」（CC0），见页脚署名；此处所有发型、领巾、袖子均为本站自建几何体，不含任何航空公司标识
export function buildReceptionist(THREE, SkeletonUtils, scene, style){
  const m=SkeletonUtils.clone(scene);
  const HAIR = style===1 ? '#3a2316' : '#07070a';
  const JACKET = style===1 ? new THREE.Color(0.80,0.93,1.0) : new THREE.Color(1,1,1);
  const jacketSleeve = style===1 ? '#b4cce6' : '#c9ccd2';
  m.traverse(o=>{ if(o.isMesh){ o.frustumCulled=false; o.castShadow=true; o.receiveShadow=false; if(o.material){ o.material=o.material.clone(); const mt=o.material; mt.metalness=0; mt.roughness=0.85; mt.envMapIntensity=0;
      const nm=mt.name||'';
      if(/Blazer/.test(nm)){ mt.color.copy(JACKET); mt.roughness=0.78; }
      if(/Pantyhose/.test(nm)){ mt.color.setRGB(0.86,0.62,0.50); mt.roughness=0.42; }
      if(/Shoes/.test(nm)) mt.roughness=0.35;
      if(/FaceBrow/.test(nm)) mt.color.set(style===1?'#3a2418':'#16120f');
      if(/Eyeline|Eyelash/.test(nm)) mt.color.set(style===1?'#2c1a12':'#120c0c');
  } } });
  const bone=n=>m.getObjectByName(n);
  const rot=(n,x,y,z)=>{ const b=bone(n); if(b) b.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z))); };
  const std=(c,r=0.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0});
  const add=(bn,obj,wx,wy,wz,ref)=>{ const b=bone(bn); const p=new THREE.Vector3(); b.getWorldPosition(p); /* 绑定姿势下骨骼无旋转，局部=世界差 */ obj.position.set(wx-ref[0],wy-ref[1],wz-ref[2]); b.add(obj); return obj; };
  // —— 骨骼参考点（绑定姿势世界坐标，米）——
  const HEAD=[0,1.388,0.008], NECK=[0,1.315,0.017];
  // —— 头发：光滑后梳 + 偏分 + 颈后低位发髻 ——
  const sc=document.createElement('canvas'); sc.width=256; sc.height=8; { const c=sc.getContext('2d'); for(let x=0;x<256;x++){ const v=185+Math.floor(Math.random()*70); c.fillStyle='rgb('+v+','+v+','+v+')'; c.fillRect(x,0,1,8); } }
  const strand=new THREE.CanvasTexture(sc); strand.wrapS=strand.wrapT=THREE.RepeatWrapping; strand.colorSpace=THREE.SRGBColorSpace;
  const hairMat=new THREE.MeshPhysicalMaterial({map:strand,bumpMap:strand,bumpScale:0.6,color:HAIR,roughness:0.55,metalness:0,clearcoat:0.08,clearcoatRoughness:0.6,side:THREE.DoubleSide,});
  const C=[0,1.480,0.004], RX=0.108, RY=0.128, RZF=0.118, RZB=0.128;
  const lowTab=[[0,1.517],[0.45,1.514],[0.75,1.490],[1.0,1.463],[1.25,1.443],[1.55,1.435],[1.95,1.429],[2.5,1.402],[Math.PI,1.395]];
  const lowY=a=>{ a=((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; const ap=a, aa=Math.abs(a); let y=lowTab[lowTab.length-1][1]; for(let i=1;i<lowTab.length;i++){ if(aa<=lowTab[i][0]){ const t=(aa-lowTab[i-1][0])/(lowTab[i][0]-lowTab[i-1][0]); const sm=t*t*(3-2*t); y=lowTab[i-1][1]+(lowTab[i][1]-lowTab[i-1][1])*sm; break; } }
    return y+0.012*Math.exp(-Math.pow(ap-0.25,2)/(2*0.5*0.5)); };   // 弧形发际线：偏分侧略高，另一侧顺着额角柔和下落
  const NA=144, NV=22; const pts=[],idx=[];
  const surf=(a,phi,lift)=>{  const ap=a>Math.PI?a-2*Math.PI:a; const puff=1+0.012*Math.exp(-Math.pow(ap/0.75,2))*Math.max(0,Math.sin(phi)); lift+=0.003*Math.exp(-Math.pow((phi-1.15)/0.32,2))*(Math.cos(a)>-0.2?0.35:1);  /* 头顶后侧微微蓬起 */  // 前额处微微隆起
    const cp=Math.cos(phi); const rx=(RX+lift)*puff, rz=((Math.cos(a)>0?RZF:RZB)+lift);
    return [rx*cp*Math.sin(a), C[1]+(RY+lift)*Math.sin(phi), C[2]-rz*cp*Math.cos(a)*(1+0.5*(puff-1))]; };
  for(let i=0;i<=NA;i++){ const a=i/NA*Math.PI*2; const yb=lowY(a); const sb=Math.max(-0.9,Math.min(0.97,(yb-C[1])/RY)); const pb=Math.asin(sb);
    for(let j=0;j<=NV;j++){ const t=j/NV; const phi=pb+(Math.PI/2-pb)*Math.pow(t,0.9); const p=surf(a,phi,0.0); pts.push(p[0]-HEAD[0],p[1]-HEAD[1],p[2]-HEAD[2]); } }
  for(let i=0;i<NA;i++)for(let j=0;j<NV;j++){ const a=i*(NV+1)+j,b=(i+1)*(NV+1)+j; idx.push(a,b,a+1, b,b+1,a+1); }
  const hg=new THREE.BufferGeometry(); hg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); hg.setIndex(idx); { const col=[]; const fade=[0.15,0.65,0.95]; for(let i=0;i<=NA;i++)for(let j=0;j<=NV;j++){ const al=j<fade.length?fade[j]:1; col.push(1,1,1,al); } } { const uv=[]; for(let i=0;i<=NA;i++)for(let j=0;j<=NV;j++) uv.push(i/NA*14,j/NV); hg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); } hg.computeVertexNormals();
  const hair=new THREE.Mesh(hg,hairMat); hair.castShadow=true; hair.frustumCulled=false; bone('J_Bip_C_Head').add(hair);
  // 偏分线：从前额发际沿头皮向后，浅色细线
  { const side=1; const cur=[]; for(let k=0;k<=14;k++){ const t=k/14; const a=side*(0.34*(1-t)+0.09*Math.sin(t*Math.PI)); const phi=Math.asin(Math.max(-0.9,Math.min(0.97,(lowY(a)-C[1])/RY)))+(Math.PI/2-0.12-Math.asin((lowY(a)-C[1])/RY))*Math.pow(t,0.9); const p=surf(a,phi,0.0012); cur.push(new THREE.Vector3(p[0]-HEAD[0],p[1]-HEAD[1],p[2]-HEAD[2])); }
    const part=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cur),24,0.0016,5),new THREE.MeshStandardMaterial({color:style===1?'#8a6a58':'#5b4a48',roughness:0.7})); bone('J_Bip_C_Head').add(part); }
  // 低位发髻（紧致圆髻，盘在枕骨下方、颈后略上）+ 深蓝小发饰
  { const g=new THREE.Group(); const bun=new THREE.Mesh(new THREE.SphereGeometry(0.039,32,22),hairMat); bun.scale.set(1.1,0.95,0.92); g.add(bun);
    for(const [rz,rx] of [[0.55,0.2],[-0.55,0.2]]){ const rg=new THREE.Mesh(new THREE.TorusGeometry(0.0375,0.0052,8,40),hairMat); rg.rotation.set(rx,0.95,rz); rg.scale.set(1.05,0.95,0.9); g.add(rg); }
    const navy=std(style===1?'#2c5ea8':'#243f7d',0.4);
    const clip=new THREE.Mesh(new THREE.BoxGeometry(0.036,0.0075,0.0046),navy); clip.position.set(0,0.0345,0.0165); clip.rotation.x=-0.62; g.add(clip);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(0.0036,10,8),std('#e9f0fa',0.3)); gem.position.set(0,0.0372,0.0225); g.add(gem);
    g.position.set(0-HEAD[0],1.442-HEAD[1],0.150-HEAD[2]); bone('J_Bip_C_Head').add(g); }
  // —— 领巾：蓝白小菱格花纹（式样参考，无标识）——
  { const cv=document.createElement('canvas'); cv.width=cv.height=128; const c=cv.getContext('2d'); c.fillStyle=style===1?'#2c5ea8':'#243f7d'; c.fillRect(0,0,128,128);
    c.fillStyle='#e9f0fa'; for(let y=0;y<4;y++)for(let x=0;x<4;x++){ c.save(); c.translate(x*32+16,y*32+16); c.rotate(Math.PI/4); c.fillRect(-4,-4,8,8); c.restore(); }
    c.fillStyle='#7fb2e8'; for(let y=0;y<4;y++)for(let x=0;x<4;x++){ c.beginPath(); c.arc(x*32,y*32,3,0,7); c.fill(); }
    const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.repeat.set(3,1);
    const sm=new THREE.MeshStandardMaterial({map:tx,roughness:0.45,metalness:0,side:THREE.DoubleSide});
    const g=new THREE.Group(); const ring=new THREE.Mesh(new THREE.TorusGeometry(0.053,0.0105,10,36),sm); ring.rotation.x=Math.PI/2-0.14; ring.position.set(0,0.0,0.0); g.add(ring);
    const knot=new THREE.Mesh(new THREE.SphereGeometry(0.013,14,10),sm); knot.scale.set(1.2,1,0.9); knot.position.set(0.016,-0.010,-0.060); g.add(knot);
    const tail=(sx,ang,len)=>{ const sh=new THREE.Shape(); sh.moveTo(-0.011,0); sh.lineTo(0.011,0); sh.lineTo(0.021,-len); sh.lineTo(0,-len-0.014); sh.lineTo(-0.021,-len); sh.closePath(); const t=new THREE.Mesh(new THREE.ShapeGeometry(sh),sm); t.position.set(0.016+sx*0.004,-0.022,-0.07); t.rotation.set(-0.42,0,ang); g.add(t); };
    tail(1,0.16,0.105); tail(-1,-0.10,0.08);
    g.position.set(0,1.336-NECK[1],0.006-NECK[2]); bone('J_Bip_C_Neck').add(g); }
  // —— 西装细节：翻领(缺口领)、领座、前襟线、两粒扣（外套本体与袖子是随骨骼蒙皮的 Blazer 网格，袖口蓝线为顶点色）——
  { const ZG={"y0": 0.9, "dy": 0.02, "dx": 0.02, "rows": [[-0.1, -0.101, -0.088, -0.088, -0.088, -0.086, -0.075, -0.047, -0.066], [-0.108, -0.098, -0.102, -0.096, -0.091, -0.088, -0.079, -0.052, -0.068], [-0.116, -0.106, -0.106, -0.099, -0.093, -0.093, -0.083, -0.059, -0.069], [-0.119, -0.112, -0.106, -0.103, -0.098, -0.087, -0.083, -0.077, -0.072], [-0.12, -0.12, -0.115, -0.106, -0.099, -0.093, -0.076, -0.079, -0.075], [-0.116, -0.12, -0.116, -0.108, -0.098, -0.077, -0.085, -0.08, -0.078], [-0.122, -0.125, -0.121, -0.112, -0.101, -0.08, -0.084, -0.081, -0.08], [-0.122, -0.125, -0.121, -0.102, -0.077, -0.093, -0.085, -0.082, -0.082], [-0.123, -0.125, -0.123, -0.113, -0.075, -0.093, -0.086, -0.083, -0.083], [-0.121, -0.123, -0.123, -0.113, -0.101, -0.091, -0.083, -0.08, -0.083], [-0.125, -0.125, -0.123, -0.115, -0.103, -0.068, -0.087, -0.082, -0.083], [-0.121, -0.126, -0.123, -0.113, -0.095, -0.035, -0.093, -0.085, -0.085], [-0.125, -0.126, -0.134, -0.134, -0.129, -0.107, -0.099, -0.09, -0.088], [-0.121, -0.127, -0.136, -0.139, -0.138, -0.127, -0.105, -0.096, -0.093], [-0.119, -0.129, -0.137, -0.139, -0.138, -0.127, -0.104, -0.095, -0.086], [-0.109, -0.116, -0.128, -0.132, -0.131, -0.116, -0.092, -0.084, -0.076], [-0.099, -0.102, -0.108, -0.11, -0.104, -0.085, -0.067, -0.073, -0.024], [-0.091, -0.091, -0.093, -0.086, -0.081, -0.067, -0.061, -0.046, -0.038], [-0.084, -0.08, -0.073, -0.067, -0.059, -0.06, -0.054, -0.054, -0.044], [-0.07, -0.067, -0.058, -0.05, -0.038, -0.045, -0.045, -0.039, -0.039], [-0.048, -0.062, -0.051, -0.04, -0.027, -0.031, -0.033, -0.027, -0.026], [-0.033, -0.034, -0.046, -0.045, -0.042, -0.039, -0.036, -0.036, -0.035], [-0.034, -0.03, -0.042, -0.041, -0.039, -0.036, -0.034, -0.033, -0.033], [-0.049, -0.044, -0.04, -0.04, -0.04, -0.038, -0.037, -0.036, -0.035]]}; const zF=(x,y)=>{ x=Math.abs(x); const fy=(y-ZG.y0)/ZG.dy, fx=x/ZG.dx; const r0=Math.max(0,Math.min(ZG.rows.length-2,Math.floor(fy))), c0=Math.max(0,Math.min(ZG.rows[0].length-2,Math.floor(fx))); const ty=Math.max(0,Math.min(1,fy-r0)), tx=Math.max(0,Math.min(1,fx-c0)); const R=ZG.rows; return (R[r0][c0]*(1-tx)+R[r0][c0+1]*tx)*(1-ty)+(R[r0+1][c0]*(1-tx)+R[r0+1][c0+1]*tx)*ty; };
    const upper=bone('J_Bip_C_UpperChest'); const REF=[0,1.201,-0.016];
    const lapelCol=style===1?'#a9c3e0':'#c3c7ce'; const lapelMat=std(lapelCol,0.7); lapelMat.side=THREE.DoubleSide; const edgeMat=std(style===1?'#6d89aa':'#7d838d',0.6);
    const Wy=y=>Math.max(0,(y-1.15)*0.5);
    const Ay=[1.318,1.28,1.25,1.21,1.17,1.15]; const A=Ay.map(y=>[Wy(y)+0.001,y]);
    const B=[[0.092,1.318],[0.118,1.282],[0.104,1.267],[0.072,1.226],[0.038,1.184],[0.014,1.152]];
    const dense=(poly,k)=>{ const out=[]; for(let i=0;i<poly.length-1;i++) for(let j=0;j<k;j++){ const t=j/k; out.push([poly[i][0]+(poly[i+1][0]-poly[i][0])*t, poly[i][1]+(poly[i+1][1]-poly[i][1])*t]); } out.push(poly[poly.length-1]); return out; };
    const Ad=dense(A,5), Bd=dense(B,5); const M=5;
    for(const sx of [-1,1]){ const pos=[],idx=[]; for(let i=0;i<Ad.length;i++) for(let m=0;m<=M;m++){ const t=m/M; const x=Ad[i][0]*(1-t)+Bd[i][0]*t, y=Ad[i][1]*(1-t)+Bd[i][1]*t; const z=zF(x,y)-0.0042+0.0016*Math.sin(t*Math.PI); pos.push(sx*x-REF[0],y-REF[1],z-REF[2]); }
      for(let i=0;i<Ad.length-1;i++) for(let m=0;m<M;m++){ const a0=i*(M+1)+m, a1=a0+1, b0=a0+(M+1), b1=b0+1; idx.push(a0,b0,a1,a1,b0,b1); }
      const gm=new THREE.BufferGeometry(); gm.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); gm.setIndex(idx); gm.computeVertexNormals(); const lp=new THREE.Mesh(gm,lapelMat); lp.castShadow=true; lp.frustumCulled=false; upper.add(lp);
      const edge=pts=>{ const c=pts.map(([x,y])=>new THREE.Vector3(sx*x-REF[0],y-REF[1],zF(x,y)-0.0050-REF[2])); const tb=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),40,0.0013,5),edgeMat); tb.frustumCulled=false; upper.add(tb); };
      edge(Bd); edge(Ad); }
    // 前襟中线 + 两粒扣
    { const c=[]; for(let y=1.15;y>=0.905;y-=0.025) c.push(new THREE.Vector3(0-REF[0],y-REF[1],zF(0,y)-0.0030-REF[2])); const tb=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),24,0.0014,5),edgeMat); tb.frustumCulled=false; upper.add(tb);
      for(const y of [1.075,0.995]){ const bt=new THREE.Mesh(new THREE.SphereGeometry(0.0082,14,10),std('#2a303c',0.35)); bt.scale.set(1,1,0.55); bt.position.set(0-REF[0],y-REF[1],zF(0,y)-0.0042-REF[2]); bt.frustumCulled=false; bt.castShadow=true; upper.add(bt); } }
    // 领座（后颈一圈，前面留出翻领开口）
    { const cm=std(style===1?'#8fadd0':'#aeb2ba',0.75); cm.side=THREE.DoubleSide; const col=new THREE.Mesh(new THREE.CylinderGeometry(0.066,0.058,0.028,28,1,true,Math.PI+0.95,Math.PI*2-1.9),cm); col.position.set(0,1.318-NECK[1],0.017-NECK[2]); col.frustumCulled=false; col.castShadow=true; bone('J_Bip_C_Neck').add(col); } }
  // —— 坐姿 ——
  rot('J_Bip_L_UpperArm',0,0,1.25); rot('J_Bip_R_UpperArm',0,0,-1.25); rot('J_Bip_L_LowerArm',0,-1.25,0); rot('J_Bip_R_LowerArm',0,1.25,0);
  // —— 经典黑色尖头高跟浅口鞋（程序化蒙皮网格，替换 VRoid 原乐福鞋）：杏仁尖头、低鞋口露出脚背、约 5cm 细跟 ——
  let LEGLIFT=0;
  { m.traverse(o=>{ if(!o.isSkinnedMesh||!o.geometry||o.geometry.userData.ankled) return; const P=o.geometry.attributes.position; if(!P||P.count<5000) return;   // 脚踝塑形（一次性，几何共享）
      for(let i=0;i<P.count;i++){ const y=P.getY(i); if(y<0.045||y>0.26) continue; const x=P.getX(i), z=P.getZ(i); const xc=(x<0?-1:1)*0.0475, zc=0.03;
        const bump=Math.exp(-Math.pow((y-0.10)/0.045,2)); P.setX(i,xc+(x-xc)*(1-0.20*bump)); P.setZ(i,zc+(z-zc)*(1-0.13*bump)); }
      P.needsUpdate=true; o.geometry.userData.ankled=true; });
    m.traverse(o=>{ if(o.isMesh&&o.material&&/Shoes/.test(o.material.name||'')) o.visible=false; });
    let proto=null; m.traverse(o=>{ if(o.isSkinnedMesh&&!proto) proto=o; }); const bones=proto.skeleton.bones;
    const YP=0.103,ZP=0.025,YT=0.040,ZT=-0.085,YB0=0.011,ZV=-0.075,LZ=0.034,OW=0.032,CXA=0.0475;
    const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
    const cr=(tab,z)=>{ if(z<=tab[0][0]) return tab[0][1]; if(z>=tab[tab.length-1][0]) return tab[tab.length-1][1];
      let i=0; while(z>tab[i+1][0]) i++; const p0=tab[Math.max(0,i-1)],p1=tab[i],p2=tab[i+1],p3=tab[Math.min(tab.length-1,i+2)]; const h=p2[0]-p1[0]; const t=(z-p1[0])/h;
      const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*h, m2=(p3[1]-p1[1])/(p3[0]-p1[0])*h; const t2=t*t,t3=t2*t;
      return (2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2; };
    const HW=[[-0.174,0],[-0.166,0.0035],[-0.156,0.0095],[-0.144,0.0175],[-0.130,0.027],[-0.11,0.0365],[-0.09,0.0415],[-0.065,0.0445],[-0.04,0.0445],[-0.01,0.0425],[0.02,0.040],[0.05,0.0375],[0.075,0.032],[0.09,0.0225],[0.097,0]];
    const HT=[[-0.174,0.0095],[-0.166,0.0125],[-0.156,0.019],[-0.144,0.030],[-0.130,0.0405],[-0.11,0.0475],[-0.09,0.0545],[-0.075,0.0605]];
    const YE=[[-0.075,0.0606],[-0.06,0.0585],[-0.045,0.0535],[-0.03,0.0475],[-0.01,0.043],[0.01,0.041],[0.03,0.043],[0.05,0.052],[0.07,0.062],[0.085,0.068],[0.097,0.070]];
    const secH=z=>{ const h0=cr(HT,ZV)-YB0; return z<=ZV?Math.max(0.004,cr(HT,z)-YB0):(z<ZV+LZ?h0+(0.075-h0)*ss(ZV,ZV+LZ,z):0.075); };
    const tmaxF=z=>{ if(z<=ZV) return Math.PI/2; return Math.asin(Math.min(1,Math.pow(Math.max(0,(cr(YE,z)-YB0)/secH(z)),1/EX))); };
    const EX=0.6; const wT=z=>1-ss(-0.095,-0.045,z);
    const bend=(z,y,th)=>{ const w=wT(z); const dz=z-ZT,dy=y-YT; const z2=ZT+dy*Math.sin(th)+dz*Math.cos(th), y2=YT+dy*Math.cos(th)-dz*Math.sin(th); return [z*(1-w)+z2*w, y*(1-w)+y2*w]; };
    const G=(z,y,th)=>{ const dz=z-ZP,dy=y-YP; return [ZP+dz*Math.cos(th)-dy*Math.sin(th), YP+dy*Math.cos(th)+dz*Math.sin(th)]; };
    const Gi=(zg,yg,th)=>{ const dz=zg-ZP,dy=yg-YP; return [ZP+dz*Math.cos(th)+dy*Math.sin(th), YP+dy*Math.cos(th)-dz*Math.sin(th)]; };
    const stations=[]; for(let z=-0.174;z<0.0971;z+=0.004) stations.push(Math.min(z,0.097)); stations[stations.length-1]=0.097;
    const floorOf=th=>{ let f=9; for(const z of stations){ const b=bend(z,0,th); f=Math.min(f,G(b[0],b[1],th)[1]); } return f; };
    const HEEL=0.05; const heelH=th=>G(0.074,0,th)[1]-floorOf(th);
    let lo=0.05,hi=0.8; for(let k=0;k<40;k++){ const mid=(lo+hi)/2; if(heelH(mid)<HEEL) lo=mid; else hi=mid; } const TH=(lo+hi)/2; const yF=floorOf(TH);
    LEGLIFT=(YP-yF)-0.100+0.044;   // v34：鞋底原先陷入地面约 5.7cm（细跟看不见），抬高足部使跟/掌底刚好落在地面
    const shoeMat=new THREE.MeshPhysicalMaterial({color:'#0b0b0f',roughness:0.3,metalness:0,clearcoat:0.55,clearcoatRoughness:0.25,side:THREE.DoubleSide});
    const build=(sg,S)=>{
      const iF=bones.indexOf(bone('J_Bip_'+S+'_Foot')), iT=bones.indexOf(bone('J_Bip_'+S+'_ToeBase'));
      const mkMesh=(pos,idx,flat,wfun)=>{ let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); if(flat) g=g.toNonIndexed(); g.computeVertexNormals();
        const P=g.getAttribute('position'); const si=[],sw=[]; for(let i=0;i<P.count;i++){ const w=wfun?wfun(P.getZ(i)):0; si.push(iF,iT,0,0); sw.push(1-w,w,0,0); }
        g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4)); g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
        const me=new THREE.SkinnedMesh(g,shoeMat); me.castShadow=true; me.frustumCulled=false; me.bindMode=proto.bindMode; proto.parent.add(me); me.bind(proto.skeleton,proto.bindMatrix); return me; };
      const NJ=18; const XA=X=>sg*(CXA+X);
      for(const side of [1,-1]){ const pos=[],idx=[]; const rows=[];
        stations.forEach(z=>{ const hw=cr(HW,z), H=secH(z), tm=tmaxF(z); const row=[]; for(let j=0;j<=NJ;j++){ const t=tm*j/NJ; const X=side*hw*Math.pow(Math.cos(t),EX), y=YB0+H*Math.pow(Math.sin(t),EX); row.push(pos.length/3); pos.push(XA(X),y,z); } rows.push(row); });
        for(let i=0;i<rows.length-1;i++) for(let j=0;j<NJ;j++){ const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j],d=rows[i+1][j+1]; idx.push(a,c,b,b,c,d); }
        mkMesh(pos,idx,false,wT); }
      { const pos=[],idx=[]; stations.forEach(z=>{ const hw=cr(HW,z)+0.001; const ya=0.0078*Math.exp(-Math.pow((z-0.0)/0.05,2)); for(const [X,y] of [[-hw,YB0],[hw,YB0],[-hw,ya],[hw,ya]]) pos.push(XA(X),y,z); });
        for(let i=0;i<stations.length-1;i++){ const a=i*4,b=a+4; for(const [p,q,r,s] of [[0,1,4,5],[2,3,6,7],[0,2,4,6],[1,3,5,7]]) idx.push(a+p,a+q,b+p,a+q,b+q,b+p); }
        mkMesh(pos,idx,false,wT); }
      { const zf0=0.058,zf1=0.093,yt=0.002; const gb=G(zf1,yt,TH); const zbB=gb[0]-0.002, zbF=zbB-0.0125; const fb=Gi(zbB,yF,TH), ff=Gi(zbF,yF,TH);
        const T=[[-0.0125,yt,zf0],[0.0125,yt,zf0],[0.0125,yt,zf1],[-0.0125,yt,zf1]];
        const Bt=[[-0.0040,ff[1],ff[0]],[0.0040,ff[1],ff[0]],[0.0040,fb[1],fb[0]],[-0.0040,fb[1],fb[0]]];
        const mid=T.map((t,k)=>[t[0]+(Bt[k][0]-t[0])*0.5,t[1]+(Bt[k][1]-t[1])*0.5,t[2]+(Bt[k][2]-t[2])*0.5]);   // 中段
        const cx=0, cz=(mid[0][2]+mid[2][2])/2; const wm=mid.map(p=>[cx+(p[0]-cx)*0.72,p[1],cz+(p[2]-cz)*0.72]);   // 收腰：细跟中段更细
        const R=[T,wm,Bt]; const pos=[]; for(const r of R) for(const [x,y,z] of r) pos.push(XA(x),y,z);
        const idx=[0,1,2,0,2,3, 8,10,9,8,11,10]; for(let q=0;q<2;q++) for(let e=0;e<4;e++){ const a=q*4+e,b=q*4+(e+1)%4,c=a+4,d=b+4; idx.push(a,c,d,a,d,b); }
        mkMesh(pos,idx,true,null); }
    };
    build(-1,'L'); build(1,'R');
    for(const S of ['L','R']){ rot('J_Bip_'+S+'_Foot',-TH,0,0); rot('J_Bip_'+S+'_ToeBase',TH,0,0); }
    m.userData.pumpInfo={TH,yF,LEGLIFT}; }
  m.updateMatrixWorld(true); const wp=n=>{ const v=new THREE.Vector3(); bone(n).getWorldPosition(v); return v; }; const LTH=wp('J_Bip_L_UpperLeg').distanceTo(wp('J_Bip_L_LowerLeg'));
  const LA=Math.acos(Math.max(-1,Math.min(1,Math.cos(1.5)-LEGLIFT/LTH)));
  rot('J_Bip_L_UpperLeg',LA,0,0); rot('J_Bip_R_UpperLeg',LA,0,0); rot('J_Bip_L_LowerLeg',-LA,0,0); rot('J_Bip_R_LowerLeg',-LA,0,0);
  rot('J_Bip_C_Head',-0.05,0,0);
  return m;
}
