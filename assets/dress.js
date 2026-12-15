// 接待员「换装」：ANA 地勤/客室风制服（浅灰西装 + 炭灰铅笔裙 + 领巾 + 肉色连裤袜）与低位盘发（程序化生成）
// 基础人物：VRoid Project「AvatarSample_D」（CC0），见页脚署名；此处所有发型、领巾、袖子均为本站自建几何体，不含任何航空公司标识
export function buildReceptionist(THREE, SkeletonUtils, scene, style){
  const m=SkeletonUtils.clone(scene);
  const HAIR = style===1 ? '#3a2316' : '#07070a';
  const JACKET = style===1 ? new THREE.Color(0.80,0.93,1.0) : new THREE.Color(1,1,1);
  const jacketSleeve = style===1 ? '#b4cce6' : '#c9ccd2';
  m.traverse(o=>{ if(o.isMesh){ o.frustumCulled=false; o.castShadow=true; o.receiveShadow=false; if(o.material){ o.material=o.material.clone(); const mt=o.material; mt.metalness=0; mt.roughness=0.85; mt.envMapIntensity=0;
      const nm=mt.name||'';
      if(/Tops/.test(nm)) mt.color.copy(JACKET);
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
  const hairMat=new THREE.MeshPhysicalMaterial({map:strand,bumpMap:strand,bumpScale:0.6,color:HAIR,roughness:0.55,metalness:0,clearcoat:0.08,clearcoatRoughness:0.6,side:THREE.DoubleSide});
  const C=[0,1.480,0.004], RX=0.108, RY=0.128, RZF=0.118, RZB=0.128;
  const lowTab=[[0,1.532],[0.7,1.526],[1.25,1.512],[1.55,1.490],[1.95,1.440],[2.5,1.405],[Math.PI,1.395]];
  const lowY=a=>{ a=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI); if(a>Math.PI) a=2*Math.PI-a; for(let i=1;i<lowTab.length;i++){ if(a<=lowTab[i][0]){ const t=(a-lowTab[i-1][0])/(lowTab[i][0]-lowTab[i-1][0]); const s=t*t*(3-2*t); return lowTab[i-1][1]+(lowTab[i][1]-lowTab[i-1][1])*s; } } return lowTab[lowTab.length-1][1]; };
  const NA=72, NV=22; const pts=[],idx=[];
  const surf=(a,phi,lift)=>{ const ap=a>Math.PI?a-2*Math.PI:a; const puff=1+0.07*Math.exp(-Math.pow(ap/0.75,2))*Math.max(0,Math.sin(phi));  // 前额处微微隆起
    const cp=Math.cos(phi); const rx=(RX+lift)*puff, rz=((Math.cos(a)>0?RZF:RZB)+lift);
    return [rx*cp*Math.sin(a), C[1]+(RY+lift)*Math.sin(phi), C[2]-rz*cp*Math.cos(a)*(1+0.5*(puff-1))]; };
  for(let i=0;i<=NA;i++){ const a=i/NA*Math.PI*2; const yb=lowY(a); const sb=Math.max(-0.9,Math.min(0.97,(yb-C[1])/RY)); const pb=Math.asin(sb);
    for(let j=0;j<=NV;j++){ const t=j/NV; const phi=pb+(Math.PI/2-pb)*Math.pow(t,0.9); const p=surf(a,phi,0.0); pts.push(p[0]-HEAD[0],p[1]-HEAD[1],p[2]-HEAD[2]); } }
  for(let i=0;i<NA;i++)for(let j=0;j<NV;j++){ const a=i*(NV+1)+j,b=(i+1)*(NV+1)+j; idx.push(a,b,a+1, b,b+1,a+1); }
  const hg=new THREE.BufferGeometry(); hg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); hg.setIndex(idx); { const uv=[]; for(let i=0;i<=NA;i++)for(let j=0;j<=NV;j++) uv.push(i/NA*14,j/NV); hg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); } hg.computeVertexNormals();
  const hair=new THREE.Mesh(hg,hairMat); hair.castShadow=true; hair.frustumCulled=false; bone('J_Bip_C_Head').add(hair);
  // 偏分线：从前额发际沿头皮向后，浅色细线
  { const side=1; const cur=[]; for(let k=0;k<=14;k++){ const t=k/14; const a=side*(0.36*(1-t)); const phi=Math.asin(Math.max(-0.9,Math.min(0.97,(lowY(a)-C[1])/RY)))+(Math.PI/2-0.12-Math.asin((lowY(a)-C[1])/RY))*Math.pow(t,0.9); const p=surf(a,phi,0.0012); cur.push(new THREE.Vector3(p[0]-HEAD[0],p[1]-HEAD[1],p[2]-HEAD[2])); }
    const part=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cur),24,0.0016,5),new THREE.MeshStandardMaterial({color:style===1?'#8a6a58':'#5b4a48',roughness:0.7})); bone('J_Bip_C_Head').add(part); }
  // 低位发髻（盘在颈后，带发网圈）
  { const g=new THREE.Group(); const bun=new THREE.Mesh(new THREE.SphereGeometry(0.047,28,20),hairMat); bun.scale.set(1.05,0.92,0.92); g.add(bun);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.034,0.013,10,28),hairMat); ring.rotation.x=0; ring.position.z=0.012; g.add(ring);
    const pin=new THREE.Mesh(new THREE.CylinderGeometry(0.0035,0.0035,0.085,6),std('#1b1b1f',0.35)); pin.rotation.z=Math.PI/2; pin.position.set(0,0.0,0.03); /* 无发簪 */
    g.position.set(0-HEAD[0],1.425-HEAD[1],0.112-HEAD[2]); bone('J_Bip_C_Head').add(g); }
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
  // —— 西装长袖（浅灰/浅蓝）+ 袖口蓝线（式样参考，无标识）——
  const sleeveMat=std(jacketSleeve,0.82); sleeveMat.side=THREE.DoubleSide; sleeveMat.emissive=new THREE.Color(jacketSleeve).multiplyScalar(0.22); const stripeMat=std('#2a5cc0',0.5);
  for(const s of [-1,1]){ const L=s<0?'L':'R';
    const mk=(r0,r1,len)=>{ const gm=new THREE.CylinderGeometry(r1,r0,len,20,1,true); gm.rotateZ(Math.PI/2*(s<0?1:-1)); return gm; };
    const up=bone('J_Bip_'+L+'_UpperArm'), lo=bone('J_Bip_'+L+'_LowerArm');
    const a=new THREE.Mesh(mk(0.050,0.041,0.225),sleeveMat); a.position.set(s*0.108,0,0); up.add(a);
    const sh=new THREE.Mesh(new THREE.SphereGeometry(0.050,16,12),sleeveMat); up.add(sh);
    const el=new THREE.Mesh(new THREE.SphereGeometry(0.041,14,10),sleeveMat); lo.add(el);
    const b=new THREE.Mesh(mk(0.041,0.0365,0.150),sleeveMat); b.position.set(s*0.073,0,0); lo.add(b);
    const st=new THREE.Mesh(mk(0.0392,0.0392,0.010),stripeMat); st.position.set(s*0.122,0,0); lo.add(st);
    const st2=new THREE.Mesh(mk(0.0398,0.0398,0.004),stripeMat); st2.position.set(s*0.122,0,0); lo.add(st2);
    for(const o of [a,sh,el,b,st,st2]){ o.castShadow=true; o.frustumCulled=false; } }
  // —— 坐姿 ——
  rot('J_Bip_L_UpperArm',0,0,1.25); rot('J_Bip_R_UpperArm',0,0,-1.25); rot('J_Bip_L_LowerArm',0,-1.25,0); rot('J_Bip_R_LowerArm',0,1.25,0);
  rot('J_Bip_L_UpperLeg',1.5,0,0); rot('J_Bip_R_UpperLeg',1.5,0,0); rot('J_Bip_L_LowerLeg',-1.5,0,0); rot('J_Bip_R_LowerLeg',-1.5,0,0);
  rot('J_Bip_C_Head',-0.05,0,0);
  return m;
}
