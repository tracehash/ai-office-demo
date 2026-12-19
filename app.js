import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { buildReceptionist } from './assets/dress.js?v=39';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePeopleKit, PEOPLE } from './assets/people.js?v=39';
import { buildCreative } from './assets/creative.js?v=39';

// ---------- 数据（优先读取 bots.json，失败时使用内置名单） ----------
const FALLBACK = {
  title: '31V 的 AI 团队',
  statuses: {
    working:{label:'工作中',color:'#2f9e5b'}, thinking:{label:'思考中',color:'#7b5cd6'},
    browsing:{label:'浏览网页',color:'#2b7bd8'}, help:{label:'需要帮助',color:'#e0662f'},
    idle:{label:'空闲',color:'#8a94a0'}, done:{label:'已完成',color:'#e3a316'},
    meeting:{label:'群聊中',color:'#0d9488'}, focus:{label:'专注',color:'#be185d'} },
  bots: [
    ['aiorg','AI落地顾问','AI与组织','#0ea5a4',['梳理AI落地路径','设计试点流程']],
    ['marshall','Marshall·幕僚长','工作推进','#2563eb',['跟进本周待办','整理会议纪要']],
    ['oakley','Oakley · 首席助理','首席助理','#7c3aed',['安排日程提醒','整理文件目录']],
    ['herald','Herald·首席资讯官','资讯早报','#dc2626',['整理今日早报','筛选行业资讯']],
    ['social','社会活动','公关幕僚','#db2777',['准备活动发言稿','整理活动日程']],
    ['emba','EMBA教授','课程学习','#92400e',['讲解案例框架','梳理课程笔记']],
    ['feynman','费曼学习法','学习教练','#16a34a',['用大白话讲概念','出三道自测题']],
    ['damo','反思达摩','复盘反思','#ea580c',['复盘本周学习','提炼经验教训']],
    ['bugcheck','漏洞检查器','逻辑审查','#475569',['检查方案逻辑','列出反方观点']],
    ['health','健康专家','健康管理','#10b981',['制定运动计划','整理饮食建议']],
    ['urban','城市更新和交通规划师','城市交通','#0284c7',['研究公交线网','整理规划案例']],
    ['bus','道路客运行业','行业研究','#ca8a04',['整理行业动态','对比运营模式']],
    ['design','平面设计师','设计','#e11d48',['设计海报初稿','调整配色方案']],
    ['film','电影&写作','创作','#9333ea',['构思短文提纲','润色文章段落']],
    ['humanity','人文学科教授','人文','#a16207',['讲解历史脉络','整理读书笔记']],
    ['fashion','时尚穿搭','形象','#f472b6',['搭配本周造型','推荐配饰']],
    ['advisor','学习Advicor','学习规划','#4f46e5',['制定学习计划','安排复习节奏']],
    ['kb','文章知识库管理员','知识库','#0f766e',['归档新文章','撰写中文摘要']],
    ['finance','财经助手','财经资讯','#15803d',['整理财经要闻','跟踪市场动态']],
    ['life','生活助理','生活事务','#84cc16',['安排日常出行预约','整理生活采购清单']],
  ].map(([id,name,role,color,tasks],i)=>({id,name,short:id==='oakley'?name:name.split('·')[0].trim(),role,color,tasks,dispatcher:id==='marshall',seat:id==='oakley'?'directorOffice':undefined}))
};
async function loadData(){
  try{ const r = await fetch('bots.json',{cache:'no-store'}); if(!r.ok) throw 0; const j = await r.json(); if(!j.bots?.length) throw 0; return j; }
  catch(e){ return FALLBACK; }
}

const isMobile = matchMedia('(max-width:760px)').matches || /Mobi|Android/i.test(navigator.userAgent);
const rand = (a,b)=>a+Math.random()*(b-a);
const pick = a=>a[Math.floor(Math.random()*a.length)];

// ---------- 场景 ----------
const container = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style,{position:'absolute',top:'0',left:'0',pointerEvents:'none'});
container.appendChild(labelRenderer.domElement);
// Bot 标签层：屏幕空间防重叠布局 + 引导线
const leaderCv=document.createElement('canvas'); leaderCv.id='leaders'; container.appendChild(leaderCv);
const leaderCtx=leaderCv.getContext('2d');
const labelLayer=document.createElement('div'); labelLayer.id='labels'; container.appendChild(labelLayer);

const scene = new THREE.Scene();
const DAY_BG = new THREE.Color('#e9e1d3'), NIGHT_BG = new THREE.Color('#15100c');
scene.background = DAY_BG.clone();

const camera = new THREE.OrthographicCamera(-1,1,1,-1,0.1,300);
const CAM_WIDE = new THREE.Vector3(15, 34, 40), CAM_TALL = new THREE.Vector3(28, 50, 2.5);
let camMode = null;
camera.position.copy(CAM_WIDE);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0,0,0);
camera.lookAt(controls.target);
controls.enableDamping = true;
controls.minZoom = 0.7; controls.maxZoom = 4;
controls.maxPolarAngle = Math.PI*0.42; controls.minPolarAngle = Math.PI*0.12;
controls.screenSpacePanning = true;
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
function resize(){
  const w = innerWidth, h = innerHeight, narrow = w <= 760, tall = h > w*1.15;
  const mode = tall ? 'tall' : 'wide';
  if(mode !== camMode){ camMode = mode; camera.position.copy(controls.target).add(tall ? CAM_TALL : CAM_WIDE); camera.zoom = 1; camera.lookAt(controls.target); }
  // 计算场景在相机坐标下的范围，并放进“可用区域”（扣除顶栏、页脚、右侧面板）
  camera.updateMatrixWorld();
  const inv = camera.matrixWorldInverse; let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; const v=new THREE.Vector3();
  for(const X of [-20.6,20.6]) for(const Y of [0,3.6]) for(const Z of [-13.6,13.6]){ v.set(X,Y,Z).applyMatrix4(inv); x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y); }
  const padL = 12, padR = narrow ? 12 : 280, padT = narrow ? 100 : 64, padB = narrow ? 44 : 40;
  const aw = w-padL-padR, ah = h-padT-padB;
  let upp = Math.max((x1-x0)/aw, (y1-y0)/ah);      // 每像素对应的世界单位
  const cx = (x0+x1)/2, cy = (y0+y1)/2;
  const sx = padL + aw/2, sy = padT + ah/2;          // 可用区域中心（像素）
  camera.left = cx - sx*upp; camera.right = cx + (w-sx)*upp;
  camera.top = cy + sy*upp; camera.bottom = cy - (h-sy)*upp;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h); labelRenderer.setSize(w,h);
  const dpr=Math.min(devicePixelRatio,2); leaderCv.width=w*dpr; leaderCv.height=h*dpr; leaderCv.style.width=w+'px'; leaderCv.style.height=h+'px'; leaderCtx.setTransform(dpr,0,0,dpr,0,0);
}
resize(); addEventListener('resize', resize);

const hemi = new THREE.HemisphereLight('#fff3e2','#8f8070',1.45); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe6c4', 2.1);
sun.position.set(18,30,12); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-26,right:26,top:22,bottom:-22,near:1,far:80});
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;   // v34：墙脚阴影痤疮（总监室墙底明暗闪烁）
scene.add(sun);

// ---------- 材质工具 ----------
const matCache = {};
const M = (color, opts={}) => { const k = color+JSON.stringify(opts); return matCache[k] ||= new THREE.MeshStandardMaterial({color, roughness:0.85, metalness:0.0, ...opts}); };
function box(w,h,d,color,x,y,z,parent=scene,opts){ const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), M(color,opts)); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
function cyl(rt,rb,h,color,x,y,z,parent=scene,seg=12){ const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg), M(color)); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow=true; parent.add(m); return m; }
const roomEls={};
// 批量平移/镜像：把一段代码新建的物体整体搬位（用于“顶格”调整布局）
function shiftNew(n0,dx,dz){ for(const c of scene.children.slice(n0)){ c.position.x+=dx; c.position.z+=dz; } }
function shiftBooks(b0,dx,dz){ for(let i=b0;i<bookList.length;i++){ bookList[i][0]+=dx; bookList[i][2]+=dz; } }
const roomList=[];
function roomLabel(text,x,y,z){ const d=document.createElement('div'); roomEls[text]=d; roomList.push({el:d,pos:new THREE.Vector3(x,y,z),w:0,h:0}); d.className='room'; d.textContent=text; const o=new CSS2DObject(d); o.position.set(x,y,z); scene.add(o); }

// ---------- 材质与程序化纹理（全部用小画布生成，手机友好） ----------
function canvasTex(size, draw, rx=1, ry=1){
  const c=document.createElement('canvas'); c.width=c.height=size; draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); t.anisotropy=4; return t;
}
function speckle(ctx,s,bg,dots){ ctx.fillStyle=bg; ctx.fillRect(0,0,s,s); for(const [col,n,r0,r1] of dots){ ctx.fillStyle=col; for(let i=0;i<n;i++){ ctx.beginPath(); ctx.arc(Math.random()*s,Math.random()*s,rand(r0,r1),0,Math.PI*2); ctx.fill(); } } }
function veins(ctx,s,bg,vein,n,alpha){ ctx.fillStyle=bg; ctx.fillRect(0,0,s,s); ctx.strokeStyle=vein; ctx.lineCap='round';
  for(let i=0;i<n;i++){ ctx.globalAlpha=rand(alpha*0.4,alpha); ctx.lineWidth=rand(0.6,2.4); ctx.beginPath(); let x=rand(-20,s), y=rand(-20,s); ctx.moveTo(x,y);
    for(let k=0;k<5;k++){ x+=rand(10,70); y+=rand(-30,60); ctx.quadraticCurveTo(x-rand(0,30),y-rand(-20,20),x,y); } ctx.stroke(); } ctx.globalAlpha=1; }
const TX = {
  terrazzo: canvasTex(256,(c,s)=>speckle(c,s,'#e4ded4',[['#c9c1b4',260,0.8,2.2],['#f7f4ee',160,0.8,2.4],['#9b958c',90,0.6,1.6],['#b86b4b',26,0.8,1.8],['#5a74b8',18,0.8,1.6]]),9,6),
  concrete: canvasTex(128,(c,s)=>speckle(c,s,'#9e9a94',[['#8f8b85',220,0.5,1.6],['#aeaaa4',200,0.5,1.8],['#85817b',30,1,2.5]]),6,1),
  nero: canvasTex(256,(c,s)=>veins(c,s,'#151515','#f2f2f2',14,0.85)),
  creamMarble: canvasTex(256,(c,s)=>veins(c,s,'#ebe5d6','#7f9a83',16,0.7)),
  walnut: canvasTex(128,(c,s)=>{ c.fillStyle='#5a3824'; c.fillRect(0,0,s,s); for(let i=0;i<46;i++){ c.strokeStyle=pick(['#4a2c1b','#6a4530','#3f2516']); c.globalAlpha=rand(0.25,0.6); c.lineWidth=rand(0.6,2); c.beginPath(); const y=rand(0,s); c.moveTo(0,y); c.bezierCurveTo(s*0.3,y+rand(-6,6),s*0.6,y+rand(-6,6),s,y+rand(-3,3)); c.stroke(); } c.globalAlpha=1; }),
};
const MAT = {
  terrazzo: new THREE.MeshStandardMaterial({map:TX.terrazzo, roughness:0.55}),
  concrete: new THREE.MeshStandardMaterial({map:TX.concrete, roughness:0.95}),
  nero: new THREE.MeshStandardMaterial({map:TX.nero, roughness:0.25, metalness:0.1}),
  creamMarble: new THREE.MeshStandardMaterial({map:TX.creamMarble, roughness:0.3}),
  walnut: new THREE.MeshStandardMaterial({map:TX.walnut, roughness:0.6}),
  walnutDark: new THREE.MeshStandardMaterial({map:TX.walnut, color:'#a88a78', roughness:0.55}),
  amberGlass: new THREE.MeshStandardMaterial({color:'#e0902f', emissive:'#c0661a', emissiveIntensity:0.25, transparent:true, opacity:0.78, roughness:0.15}),
  glass: new THREE.MeshStandardMaterial({color:'#cfe0e6', transparent:true, opacity:0.22, roughness:0.05}),
};
const C = { walnut:'#5a3824', walnutDark:'#3b2416', cream:'#efe7d8', boucle:'#f3ede2', caramel:'#a85f2a', caramelHi:'#bd7438', blue:'#2443a6', blueDeep:'#1b3184', rust:'#b4532a', black:'#1d1d1d', metal:'#2a2a2a', paleBlue:'#a9c4d6' };
function boxM(w,h,d,mat,x,y,z,parent=scene,shadow=true){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; parent.add(m); return m; }
// 发光体（灯带/灯盘），昼夜切换时调节亮度
const glowMats=[];
function glowMat(color,day=0.7,nightI=2.2){ const m=new THREE.MeshStandardMaterial({color:'#fff6e6',emissive:color,emissiveIntensity:day}); m.userData={day,night:nightI}; glowMats.push(m); return m; }
const warmGlow = glowMat('#ffc98a',0.6,2.4);
function lightStrip(x,y,z,h,axis='z'){ const g=new THREE.Mesh(new THREE.BoxGeometry(axis==='z'?0.1:0.06,h,axis==='z'?0.06:0.1),warmGlow); g.position.set(x,y,z); scene.add(g); }
function ceilingDisc(x,z,r,sx=1,y=4.05){ const g=new THREE.Group(); g.position.set(x,y,z); g.scale.set(sx,1,1); scene.add(g);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r,0.07,8,40),glowMat('#ffbf73',0.45,2.8)); ring.material.color.set('#e8cfa8'); ring.rotation.x=Math.PI/2; g.add(ring);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(r,40),new THREE.MeshBasicMaterial({color:'#ffe2b8',transparent:true,opacity:0.18,side:THREE.DoubleSide,depthWrite:false})); disc.rotation.x=Math.PI/2; g.add(disc); return g; }
function art(x,y,z,w,h,colors,face='z'){ // 带框挂画（抽象色块）
  const g=new THREE.Group(); g.position.set(x,y,z); if(face==='x') g.rotation.y=Math.PI/2; scene.add(g);
  boxM(w+0.12,h+0.12,0.06,M(C.black),0,0,0,g,false);
  const t=canvasTex(128,(c,s)=>{ c.fillStyle='#f1ebe0'; c.fillRect(0,0,s,s); colors.forEach((col,i)=>{ c.fillStyle=col; c.globalAlpha=0.9; c.beginPath(); c.arc(rand(25,103),rand(25,103),rand(14,34),0,Math.PI*2); c.fill(); }); c.globalAlpha=1; c.fillStyle='#1d1d1d'; c.fillRect(18,96,92,3); });
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:0.9})); p.position.z=0.035; g.add(p); return g; }

// ---------- 地面与墙 ----------
const FX=20, FZ=13;
boxM(FX*2+0.6,0.5,FZ*2+0.6,MAT.walnutDark,0,-0.25,0); // 底座（胡桃木）
const floor = boxM(FX*2,0.06,FZ*2,MAT.terrazzo,0,0.03,0); floor.castShadow=false;   // 地板薄板不投影：避免与贴地墙面互相自遮挡
// 宝蓝色地毯与走道
// 总监室：克林顿时期椭圆形办公室风格（矩形房间版）——深色木地板 + 椭圆形深蓝地毯（中心为通用金色徽章，非真实总统徽章）
const DIR={x0:-20,x1:-11,z0:-13,z1:-4,cx:-15.5,cz:-8.5};   // 总监室室内：x -20~-11，z -13~-4（9×9，已恢复原尺寸）
const TX_CARPET=canvasTex(128,(c,s)=>{ c.fillStyle='#2f5bb8'; c.fillRect(0,0,s,s); for(let i=0;i<900;i++){ c.fillStyle=Math.random()<0.5?'rgba(255,255,255,0.05)':'rgba(0,0,40,0.07)'; c.fillRect(Math.random()*s,Math.random()*s,1.5,1.5); } c.strokeStyle='rgba(0,0,50,0.06)'; for(let y=0;y<s;y+=4){ c.beginPath(); c.moveTo(0,y); c.lineTo(s,y); c.stroke(); } },6,6);
const dirFloor=new THREE.Mesh(new THREE.BoxGeometry(9,0.04,9),new THREE.MeshStandardMaterial({map:TX_CARPET,roughness:1}));   // 满铺蓝色地毯（比椭圆地毯的深海军蓝更亮）
dirFloor.position.set(DIR.cx,0.08,DIR.cz); dirFloor.receiveShadow=true; scene.add(dirFloor);
function starPath(c,R,r,n=5){ c.beginPath(); for(let i=0;i<n*2;i++){ const a=-Math.PI/2+i*Math.PI/n, rr=i%2?r:R; c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } c.closePath(); }
function rugTexture(){ const S=1024, cv=document.createElement('canvas'); cv.width=cv.height=S; const c=cv.getContext('2d'); const R=S/2; c.translate(R,R);
  const disc=(f,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(0,0,R*f,0,Math.PI*2); c.fill(); };
  disc(1,'#efe2b6'); disc(0.96,'#c9a24e'); disc(0.945,'#e6d08e'); disc(0.80,'#b0443a'); disc(0.785,'#c9a24e'); disc(0.77,'#14275e');
  for(let i=0;i<56;i++){ const a=i/56*Math.PI*2; c.save(); c.rotate(a); c.fillStyle='#5f7f3d'; c.beginPath(); c.ellipse(R*0.87,0,R*0.028,R*0.011,0.5,0,Math.PI*2); c.fill(); c.fillStyle='#7d9a52'; c.beginPath(); c.ellipse(R*0.87,R*0.022,R*0.022,R*0.009,-0.5,0,Math.PI*2); c.fill(); c.restore(); }
  for(let i=0;i<14;i++){ const a=i/14*Math.PI*2; c.fillStyle='#b0443a'; c.beginPath(); c.arc(Math.cos(a)*R*0.87,Math.sin(a)*R*0.87,R*0.008,0,Math.PI*2); c.fill(); }
  c.fillStyle='#1a3373'; for(let i=0;i<40;i+=2){ const a0=i/40*Math.PI*2, a1=(i+1)/40*Math.PI*2; c.beginPath(); c.moveTo(0,0); c.arc(0,0,R*0.75,a0,a1); c.closePath(); c.fill(); }
  c.fillStyle='#d8b45a'; for(let i=0;i<13;i++){ const a=i/13*Math.PI*2; c.save(); c.translate(Math.cos(a)*R*0.52,Math.sin(a)*R*0.52); starPath(c,R*0.03,R*0.013); c.fill(); c.restore(); }
  disc(0.24,'#d8b45a'); disc(0.225,'#f1e7c8'); disc(0.21,'#12255f'); c.fillStyle='#d8b45a';
  for(let i=0;i<28;i++){ const a=i/28*Math.PI*2; c.beginPath(); c.arc(Math.cos(a)*R*0.185,Math.sin(a)*R*0.185,R*0.008,0,Math.PI*2); c.fill(); }
  starPath(c,R*0.14,R*0.058); c.fill(); disc(0.03,'#12255f');
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
{ const g=new THREE.CircleGeometry(1,72); g.rotateX(-Math.PI/2); const rug=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:rugTexture(),roughness:0.95})); rug.scale.set(4.15,1,3.8); rug.position.set(DIR.cx,0.112,DIR.cz); rug.receiveShadow=true; scene.add(rug); }
box(8,0.04,7.6,C.blueDeep,15.5,0.08,-8.2).castShadow=false;            // 会议室：宝蓝地毯
box(21.4,0.04,11.6,'#1f4d3a',-0.25,0.08,-7.1).castShadow=false;        // 开放工位区：整块深祖母绿地毯
// 混凝土外墙 + 胡桃木护墙板
// 外墙：开放工位区背后两段改为落地玻璃幕墙（见下方“东京塔景观窗”）
boxM(9,3.4,0.4,MAT.concrete,15.5,1.7,-FZ-0.2);   // （总监室西、北外墙的落地窗洞见总监室墙体部分）
boxM(0.4,3.4,11.0,MAT.concrete,-FX-0.2,1.7,7.7);
for(let z=2.3;z<=12.8;z+=0.42) boxM(0.08,2.2,0.3,MAT.walnut,-FX+0.05,1.15,z,scene,false); // 休息区木格栅墙（北段 z -4~2.2 保留为落地玻璃幕墙）
// 挂画与竖向灯带
art(-FX+0.16,2.3,4.3,2.4,1.3,['#2443a6','#e3c7a0','#b4532a'],'x');   // 挂画移到休息区沙发上方的木格栅墙（避开图书角嵌入式书架，完整可见）

// ---------- 东京塔景观窗（落地玻璃幕墙 + 窗外实景照片） ----------
// 照片：Tokyoship《Tokyo Minato Panorama》，CC BY-SA 3.0，经裁切/拼接/调色（见 README）
const viewMats=[]; let cityLightsMat=null; let cityViewPlane=null;
{
  const loader=new THREE.TextureLoader();
  const base=loader.load('assets/tokyotower.jpg', t=>buildCityLights(t.image));
  base.colorSpace=THREE.SRGBColorSpace; base.anisotropy=4;
  const lightsCv=document.createElement('canvas'); lightsCv.width=1600; lightsCv.height=259;
  const lightsTex=new THREE.CanvasTexture(lightsCv); lightsTex.colorSpace=THREE.SRGBColorSpace;
  cityLightsMat=new THREE.MeshBasicMaterial({map:lightsTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  // 夜景：在照片里“楼宇”像素处撒暖色窗灯（避开天空与公园绿地）
  function buildCityLights(img){
    const W=lightsCv.width,H=lightsCv.height; const sc=document.createElement('canvas'); sc.width=W; sc.height=H; const sx=sc.getContext('2d'); sx.drawImage(img,0,0,W,H);
    const px=sx.getImageData(0,0,W,H).data; const c=lightsCv.getContext('2d'); c.clearRect(0,0,W,H);
    // 粗网格统计“绿地”比例：绿地（树林）所在格子不放灯；天空（上部/高亮）也不放
    const CS=12, GX=Math.ceil(W/CS), GY=Math.ceil(H/CS), green=new Float32Array(GX*GY);
    for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2){ const k=(y*W+x)*4; if(px[k+1]>px[k]+3 && px[k+1]>=px[k+2]) green[((y/CS)|0)*GX+((x/CS)|0)]+=4/(CS*CS); }
    const parkAt=(x,y)=>{ const gx=(x/CS)|0, gy=(y/CS)|0; for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const v=green[(gy+dy)*GX+gx+dx]; if(v>0.07) return true; } return false; };
    for(let i=0;i<6500;i++){ const x=Math.random()*W|0, y=(H*0.3+Math.random()*H*0.7)|0, k=(y*W+x)*4;
      const bright=(px[k]+px[k+1]+px[k+2])/3; if(bright>215 || parkAt(x,y)) continue;
      if(Math.abs(x-W*0.5012)<W*0.02 && y<H*0.76) continue;   // 塔身区域留给下面的塔灯
      c.fillStyle=pick(['rgba(255,196,120,','rgba(255,220,160,','rgba(255,170,90,','rgba(220,235,255,'])+rand(0.45,0.95)+')'; c.fillRect(x,y,rand(1,2.2),rand(1,1.8)); }
    // 远处天际线的暮色柔光
    const g=c.createLinearGradient(0,H*0.22,0,H*0.42); g.addColorStop(0,'rgba(255,140,70,0)'); g.addColorStop(1,'rgba(255,140,70,0.22)'); c.fillStyle=g; c.fillRect(0,H*0.22,W,H*0.2);
    // 东京塔夜间橙色灯光：按照片中塔的位置画发光轮廓（塔心 x≈0.501W，塔尖≈0.02H，塔脚≈0.74H）
    const cx=W*0.5012, P=(dx,fy)=>[cx+dx*W, fy*H];
    const half=[[0.0006,0.02],[0.0013,0.18],[0.0045,0.20],[0.0045,0.235],[0.0035,0.25],[0.004,0.47],[0.0068,0.49],[0.0068,0.51],[0.0058,0.53],[0.0062,0.61],[0.0095,0.67],[0.0155,0.74]];
    c.save(); c.beginPath();
    half.forEach(([dx,fy],i)=>{ const [x,y]=P(dx,fy); i?c.lineTo(x,y):c.moveTo(x,y); });
    [...half].reverse().forEach(([dx,fy])=>{ const [x,y]=P(-dx,fy); c.lineTo(x,y); }); c.closePath();
    const tg=c.createLinearGradient(0,H*0.02,0,H*0.74); tg.addColorStop(0,'rgba(255,235,190,1)'); tg.addColorStop(0.3,'rgba(255,170,70,1)'); tg.addColorStop(1,'rgba(255,110,30,1)');
    c.shadowColor='rgba(255,140,40,0.9)'; c.shadowBlur=20; c.fillStyle=tg; c.fill(); c.fill(); c.restore();
    // 塔周围的光晕
    const halo=c.createRadialGradient(cx,H*0.45,2,cx,H*0.45,H*0.45); halo.addColorStop(0,'rgba(255,140,50,0.35)'); halo.addColorStop(1,'rgba(255,140,50,0)'); c.fillStyle=halo; c.fillRect(cx-H*0.5,0,H,H);
    lightsTex.needsUpdate=true;
  }
  // 同一张照片，不同墙用不同裁切（u/v 偏移），避免拉伸
  function viewPlane(w,h,u0,u1,v0,v1){
    const geo=new THREE.PlaneGeometry(w,h); const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){ uv.setXY(i, u0+(u1-u0)*uv.getX(i), v0+(v1-v0)*uv.getY(i)); }
    const m=new THREE.MeshBasicMaterial({map:base,toneMapped:false}); viewMats.push(m);
    const g=new THREE.Group(); g.add(new THREE.Mesh(geo,m)); const l=new THREE.Mesh(geo,cityLightsMat); l.position.z=0.01; g.add(l); return g;
  }
  const IMG_AR=1600/259; cityViewPlane=viewPlane;
  // 后墙 x∈[-11,11]（22×3.4）
  { const w=22, h=3.5, vs=(1/IMG_AR)*(IMG_AR*h/w); // 竖向所占比例
    const vspan=(w/h)>IMG_AR ? IMG_AR/(w/h) : 1; const v0=(1-vspan)/2;   // 全幅横向，东京塔位于正中
    const p=viewPlane(w,h,0,1,v0,v0+vspan); p.position.set(0,h/2,-FZ-0.35); scene.add(p); }
  // 左墙 z∈[-4.2,2.2]（6.4×3.4），以东京塔为中心裁切
  { const w=6.4, h=3.5, vspan=1, uspan=(w/h)*vspan/IMG_AR, uc=0.5012;   // 以东京塔为中心裁切
    const p=viewPlane(w,h,uc-uspan/2,uc+uspan/2,0,vspan); p.rotation.y=Math.PI/2; p.position.set(-FX-0.35,h/2,-1.0); scene.add(p);
    // 休息区落地窗的窗外景色：港区高层俯瞰彩虹桥、东京湾与台场天际线（Fg2《Tokyo Rainbow Bridge M4852》，公有领域）
    const mt=new THREE.TextureLoader().load('assets/rainbow.jpg'); mt.colorSpace=THREE.SRGBColorSpace; mt.anisotropy=4;
    const MAR=1920/1236, mw=w, mh=h, muspan=Math.min(1,(mw/mh)/MAR);
    const mg=new THREE.PlaneGeometry(mw,mh); const muv=mg.attributes.uv;
    for(let i=0;i<muv.count;i++){ muv.setXY(i, 0.5+(muv.getX(i)-0.5)*muspan, muv.getY(i)); }
    const mm=new THREE.MeshBasicMaterial({map:mt,toneMapped:false,side:THREE.DoubleSide}); viewMats.push(mm);
    const mp=new THREE.Mesh(mg,mm); mp.rotation.y=Math.PI/2; mp.position.set(-FX-0.34,mh/2,-1.0); scene.add(mp); }
  // 玻璃、青铜色竖梃、胡桃木窗台、顶部横梁
  const glassM=new THREE.MeshStandardMaterial({color:'#c9dbe2',transparent:true,opacity:0.16,roughness:0.04,metalness:0.35,depthWrite:false});
  const bronze=M('#2e261e',{metalness:0.55,roughness:0.4});
  function curtain(len,alongX,cx,cz){
    const g=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:0.03,3.4,alongX?0.03:len),glassM); g.position.set(cx,1.7,cz); g.renderOrder=2; scene.add(g);
    const n=Math.round(len/1.38); for(let i=0;i<=n;i++){ const t=-len/2+i*len/n; boxM(alongX?0.06:0.09,3.4,alongX?0.09:0.06,bronze,alongX?cx+t:cx,1.7,alongX?cz:cz+t,scene,false); }
    boxM(alongX?len:0.14,0.08,alongX?0.14:len,bronze,cx,3.38,cz,scene,false);
    boxM(alongX?len+0.04:0.34,0.12,alongX?0.34:len+0.04,MAT.walnut,alongX?cx:cx+0.08,0.08,alongX?cz+0.08:cz,scene,false);
  }
  curtain(22,true,0,-FZ-0.02);
  curtain(6.4,false,-FX-0.02,-1.0);
}
for(const z of [3,12.4]) lightStrip(-FX+0.12,1.6,z,2.4,'x');
// 玻璃隔断（黑色金属框）
function glassWall(w,d,x,z,h=2.4){ boxM(w,h,d,MAT.glass,x,h/2,z,scene,false); box(w+0.02,0.08,d+0.02,C.metal,x,h,z); box(w+0.02,0.08,d+0.02,C.metal,x,0.04,z);
  const n=Math.max(1,Math.round(Math.max(w,d)/1.8)); for(let i=0;i<=n;i++){ const t=-0.5+i/n; box(0.05,h,0.05,C.metal,x+(w>d?t*w:0),h/2,z+(w>d?0:t*d)); } }
// 会议室：门开在西侧（朝开放工位区，门洞 z -5.7 ~ -4.5）；南墙封闭（与前台顶格）
glassWall(0.1,7.3,11,-9.35); glassWall(0.1,0.5,11,-4.25); glassWall(9,0.1,15.5,-4);
{ const m=C.metal, gz0=-5.7, gz1=-4.5;
  box(0.08,2.4,0.08,m,11,1.2,gz0); box(0.08,2.4,0.08,m,11,1.2,gz1); box(0.08,0.08,gz1-gz0,m,11,2.4,(gz0+gz1)/2);
  const hg=new THREE.Group(); hg.position.set(11.04,0,gz0+0.04); hg.rotation.y=Math.PI/2+Math.PI*0.42; scene.add(hg);      // 玻璃门扇半开，铰链在北侧
  boxM(1.12,2.3,0.05,MAT.glass,0.58,1.18,0,hg,false); boxM(1.12,0.16,0.06,MAT.walnut,0.58,0.1,0,hg,false); boxM(1.12,0.1,0.06,MAT.walnut,0.58,2.28,0,hg,false); box(0.05,2.32,0.05,m,0,1.18,0,hg); box(0.05,2.32,0.05,m,1.16,1.18,0,hg); box(1.16,0.05,0.05,m,0.58,2.34,0,hg); box(0.03,0.3,0.05,'#c9a24e',1.05,1.05,0,hg);
  // 门框：胡桃木门套 + 门楣，让西侧入口在默认视角里清楚可辨
  boxM(0.16,2.5,0.1,MAT.walnut,11,1.25,gz0-0.05,scene,false); boxM(0.16,2.5,0.1,MAT.walnut,11,1.25,gz1+0.05,scene,false); boxM(0.18,0.14,gz1-gz0+0.3,MAT.walnut,11,2.53,(gz0+gz1)/2,scene,false);
  boxM(0.3,0.03,gz1-gz0+0.2,MAT.walnut,11,0.075,(gz0+gz1)/2,scene,false); }
// （休息区已顶格总监室南墙，不再需要矮墙）

roomLabel('总监室 · V办',-15.5,0.2,-4.35); roomLabel('会议室',15.5,1.2,-8.5); roomLabel('开放工位区',0,0.2,-0.6);
roomLabel('休息区',-15.5,0.2,-1.7); roomLabel('前台 · 茶水间',16.9,0.2,11.6);   // v35：洽谈角移到岛台南侧，标签移到其南侧空地，保持可读
roomLabel('图书角',-13.2,0.2,12.5); roomLabel('专注舱',5.3,2.4,8.0);

// ---------- 家具 ----------
const screens = [];
function chair(parent,x,z,rotY=0,color=C.black,seatH=0.48){ const c=new THREE.Group(); c.position.set(x,0,z); c.rotation.y=rotY; parent.add(c);
  box(0.66,0.12,0.62,color,0,seatH,0,c); box(0.66,0.62,0.1,color,0,seatH+0.35,-0.3,c); cyl(0.04,0.04,seatH-0.06,'#3a3a3a',0,(seatH-0.06)/2,0,c,6); cyl(0.3,0.3,0.03,'#3a3a3a',0,0.02,0,c,10); return c; }
function desk(x,z,{w=1.8,dir=false}={}){
  const g = new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  boxM(w,0.08,1,dir?MAT.walnutDark:MAT.walnut,0,0.78,0,g);
  // 胡桃木抽屉柜 + 黑色金属侧腿
  const pw=0.48; boxM(pw,0.74,0.92,MAT.walnut,w/2-pw/2-0.02,0.37,0,g);
  for(const y of [0.2,0.42,0.62]) box(pw-0.1,0.02,0.02,'#c9a27e',w/2-pw/2-0.02,y,0.47,g);
  box(0.05,0.74,0.9,C.metal,-w/2+0.04,0.37,0,g);
  if(dir) boxM(pw,0.74,0.92,MAT.walnut,-w/2+pw/2+0.02,0.37,0,g);
  // 显示器（朝向坐在后面的 Bot）
  box(0.08,0.32,0.08,C.metal,0,0.98,-0.05,g);
  const scrMat = new THREE.MeshStandardMaterial({color:'#111111', emissive:'#2f9e5b', emissiveIntensity:0.6});
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.95,0.55,0.05), scrMat); s.position.set(0,1.36,-0.08); s.castShadow=true; g.add(s);
  box(0.5,0.03,0.18,'#d8d2c6',0,0.835,-0.32,g);
  if(dir){ cyl(0.11,0.09,0.3,'#e9e3d6',-w/2+0.45,0.97,0.25,g,10); box(0.35,0.06,0.25,C.caramel,0.15,0.85,0.25,g); }
  else cyl(0.1,0.08,0.18,pick(['#e9e3d6',C.rust,C.blue]),-w/2+0.3,0.91,0.28,g,8);
  chair(g,0,-0.95,0,dir?'#2f2420':C.black);
  return {group:g, screen:scrMat};
}
// 书本：全部收集后用一个 InstancedMesh 绘制（手机友好）
const BOOK_COLS=['#7a1f1f','#8e2a22','#5e1717','#1d2b4f','#22336b','#1f4a32','#2d5a3c','#e9dfc8','#d9cdb2','#1a1a1a','#b08a3e','#6b3f22','#2443a6','#b4532a'];
const bookList=[];
function addBooks({run,from,to,y,front,back,maxH=0.5,stack=false}){
  const depthMax=Math.abs(front-back);
  if(stack){ // 横放一摞
    let yy=y+0.005; const n=3+Math.floor(Math.random()*4), len=Math.min(to-from,0.42);
    for(let k=0;k<n && yy<y+maxH;k++){ const t=rand(0.04,0.07), L=len*rand(0.75,1), D=Math.min(depthMax*0.85,rand(0.22,0.3));
      const c=(from+to)/2+rand(-0.02,0.02); bookList.push(run==='x'?[c,yy+t/2,(front+back)/2+ (front>back?1:-1)*(depthMax-D)/2 ,L,t,D]:[(front+back)/2+(front>back?1:-1)*(depthMax-D)/2,yy+t/2,c,D,t,L]); yy+=t; }
    return; }
  let p=from;
  while(p<to-0.04){ const t=rand(0.045,0.09); if(p+t>to) break; const h=Math.min(maxH,rand(0.6,1)*maxH), D=Math.min(depthMax*0.92,rand(0.24,0.34));
    const zc=front-(front>back?1:-1)*D/2;
    bookList.push(run==='x'?[p+t/2,y+h/2,zc,t,h,D]:[zc,y+h/2,p+t/2,D,h,t]);
    p+=t+(Math.random()<0.08?0.06:0.003); }
}
function flushBooks(){
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:0.75}),bookList.length);
  const d=new THREE.Object3D(); const col=new THREE.Color();
  bookList.forEach(([x,y,z,sx,sy,sz],i)=>{ d.position.set(x,y,z); d.scale.set(sx,sy,sz); d.updateMatrix(); im.setMatrixAt(i,d.matrix); im.setColorAt(i,col.set(pick(BOOK_COLS))); });
  im.castShadow=!isMobile; im.receiveShadow=true; scene.add(im); return im;
}
function plant(x,z,s=1){ cyl(0.28*s,0.22*s,0.6*s,'#2a2a2a',x,0.3*s,z,scene,10); const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.55*s,0),M('#4f7a46',{flatShading:true})); f.position.set(x,1.0*s,z); f.castShadow=true; scene.add(f); const f2=f.clone(); f2.scale.setScalar(0.7); f2.position.y+=0.55*s; scene.add(f2); }
function loungeChair(x,z,rotY,color=C.boucle){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotY; scene.add(g);
  const seat=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.5,0.42,14),M(color,{roughness:1})); seat.position.y=0.3; seat.castShadow=true; g.add(seat);
  const back=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.58,0.62,14,1,false,Math.PI*0.6,Math.PI*0.8),M(color,{roughness:1,side:THREE.DoubleSide})); back.position.y=0.72; back.scale.set(1,1,1); back.castShadow=true; g.add(back);
  return g; }
function roundTable(x,z,r,topMat,h=0.72){ const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,0.07,28),topMat); t.position.set(x,h,z); t.castShadow=true; t.receiveShadow=true; scene.add(t); cyl(0.07,0.07,h,C.walnutDark,x,h/2,z,scene,8); cyl(0.35,0.35,0.04,C.walnutDark,x,0.02,z,scene,14); }

// 总监室（克林顿时期风格）：奶油色墙面 + 金色窗帘与窗饰；壁炉与拱形书柜在南墙，西侧为带门的玻璃隔断（门通向西侧走道）；沙发按奥巴马时期（驼色素面对坐沙发）
const GILT='#c9a24e', WALL_C='#eadfc0', TRIM_C='#f6f1e4';
const MAT_WALLC=new THREE.MeshStandardMaterial({color:WALL_C,roughness:0.9}), MAT_TRIM=new THREE.MeshStandardMaterial({color:TRIM_C,roughness:0.6});
const MAT_GILT=new THREE.MeshStandardMaterial({color:GILT,roughness:0.35,metalness:0.6});
const MAT_DRAPE=new THREE.MeshStandardMaterial({map:canvasTex(128,(c,s)=>{ for(let i=0;i<16;i++){ c.fillStyle=i%2?'#7a2233':'#5a1626'; c.fillRect(i*s/16,0,s/16+1,s); } const g=c.createLinearGradient(0,0,0,s); g.addColorStop(0,'rgba(255,210,200,0.12)'); g.addColorStop(1,'rgba(20,0,6,0.22)');   /* 总监室窗帘改为深酒红（保留原条纹样式）*/ c.fillStyle=g; c.fillRect(0,0,s,s); },1,1),roughness:0.7});
const XC=DIR.cx, XW=DIR.x0, XE=DIR.x1, RW=XE-XW, ZC=DIR.cz;
const D2R=Math.PI/180;
// 西墙（原北墙内容逆时针转 90°）：奶油色墙板 + 白色护墙/腰线/顶部线脚；三扇落地窗 + 金色窗帘 + 帷幔；两面旗
const WL=DIR.z1-DIR.z0;   // 西墙长度 9
const WIN_Z=[ZC-2.3,ZC,ZC+2.3], WIN_HW=0.7, WIN_Y0=0.95, WIN_Y1=3.0;   // 窗洞：宽 1.4，高 0.95~3.0
const GLASS_WIN=new THREE.MeshStandardMaterial({color:'#c9dbe2',transparent:true,opacity:0.16,roughness:0.04,metalness:0.35,depthWrite:false});   // 与大楼外立面同款的透明玻璃
const WEST_PIERS=[]; { let za=DIR.z0; for(const wz of WIN_Z){ WEST_PIERS.push([za,wz-WIN_HW-0.06]); za=wz+WIN_HW+0.06; } WEST_PIERS.push([za,DIR.z1]); }
// 西墙：窗下矮墙 + 窗上墙 + 窗间墙垛（室内奶油色墙板，外侧混凝土外墙同样开洞）
boxM(0.1,WIN_Y0-0.03,WL,MAT_WALLC,XW+0.05,(WIN_Y0-0.03)/2,ZC,scene,false);   /* v34：矮墙顶面略低于腰线 B 顶面(0.95)，消除共面 z-fighting */ boxM(0.1,3.4-WIN_Y1,WL,MAT_WALLC,XW+0.05,(WIN_Y1+3.4)/2,ZC,scene,false);
for(const [za,zb] of WEST_PIERS) boxM(0.1,WIN_Y1-WIN_Y0,zb-za,MAT_WALLC,XW+0.05,(WIN_Y0+WIN_Y1)/2,(za+zb)/2,scene,false);
{ const cx=-FX-0.2; boxM(0.4,WIN_Y0,9.2,MAT.concrete,cx,WIN_Y0/2,-8.8); boxM(0.4,3.4-WIN_Y1,9.2,MAT.concrete,cx,(WIN_Y1+3.4)/2,-8.8);
  WEST_PIERS.forEach(([za,zb],i)=>{ const a0=i===0?DIR.z0-0.4:za, b0=i===WEST_PIERS.length-1?DIR.z1+0.2:zb; boxM(0.4,WIN_Y1-WIN_Y0,b0-a0,MAT.concrete,cx,(WIN_Y0+WIN_Y1)/2,(a0+b0)/2,scene,false); }); }
{ const w=9,h=3.5,uspan=(w/h)/(1600/259),uc=0.3; const pv=cityViewPlane(w,h,uc-uspan/2,uc+uspan/2,0,1); pv.rotation.y=Math.PI/2; pv.position.set(-FX-0.4,h/2,ZC); scene.add(pv); }   // 窗外：与大楼其他落地窗同一套城市实景
boxM(0.14,0.9,WL,MAT_TRIM,XW+0.07,0.45,ZC,scene,false); boxM(0.18,0.06,WL,MAT_TRIM,XW+0.09,0.92,ZC,scene,false); boxM(0.26,0.2,WL,MAT_TRIM,XW+0.13,3.3,ZC,scene,false);
const WIN_H=WIN_Y1-WIN_Y0, WIN_YC=(WIN_Y0+WIN_Y1)/2;
for(const wz of WIN_Z){
  const gl=new THREE.Mesh(new THREE.BoxGeometry(0.03,WIN_H,WIN_HW*2),GLASS_WIN); gl.position.set(XW+0.1,WIN_YC,wz); gl.renderOrder=2; scene.add(gl);   // 真·透明玻璃：看得到窗外，窗外也看得到室内
  boxM(0.16,0.07,1.54,MAT_TRIM,XW+0.1,WIN_Y0-0.02,wz,scene,false); boxM(0.16,0.07,1.54,MAT_TRIM,XW+0.1,WIN_Y1+0.02,wz,scene,false);
  for(const sz of [-0.73,0.73]) boxM(0.16,WIN_H+0.1,0.07,MAT_TRIM,XW+0.1,WIN_YC,wz+sz,scene,false);
  boxM(0.1,WIN_H,0.04,MAT_TRIM,XW+0.12,WIN_YC,wz,scene,false);
  for(const y of [1.6,2.3]) boxM(0.1,0.035,1.4,MAT_TRIM,XW+0.12,y,wz,scene,false);
  const sw=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.09,6,16,Math.PI),MAT_DRAPE); sw.rotation.z=Math.PI; sw.rotation.y=Math.PI/2; sw.scale.set(1,0.55,1); sw.position.set(XW+0.26,3.05,wz); scene.add(sw);
}
for(const [dz,w] of [[DIR.z0+0.3,0.6],[ZC-1.15,0.8],[ZC+1.15,0.8],[DIR.z1-0.3,0.6]]){ boxM(0.2,2.95,w,MAT_DRAPE,XW+0.2,1.58,dz,scene,false); boxM(0.24,0.12,w-0.1,MAT_GILT,XW+0.2,0.12,dz,scene,false); }
boxM(0.3,0.3,WL,MAT_DRAPE,XW+0.25,3.2,ZC,scene,false); boxM(0.34,0.05,WL,MAT_GILT,XW+0.25,3.04,ZC,scene,false);
// 旗帜（通用样式：深蓝金星 / 酒红金星）
function flagTex(bg){ return canvasTex(128,(c,s)=>{ c.fillStyle=bg; c.fillRect(0,0,s,s); c.fillStyle='#d8b45a'; c.translate(s/2,s*0.45); starPath(c,s*0.2,s*0.085); c.fill(); c.setTransform(1,0,0,1,0,0); c.fillRect(0,s-6,s,6); },1,1); }
function flag(x,z,bg){ cyl(0.2,0.24,0.1,GILT,x,0.05,z,scene,10); cyl(0.025,0.025,3.0,'#5a3a1a',x,1.55,z,scene,6); const f=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),MAT_GILT); f.position.set(x,3.08,z); scene.add(f);
  const cl=new THREE.Mesh(new THREE.BoxGeometry(0.03,1.1,0.62),new THREE.MeshStandardMaterial({map:flagTex(bg),roughness:0.85})); cl.position.set(x,2.35,z+0.33); cl.castShadow=true; scene.add(cl); }
flag(XW+0.45,ZC-1.95,'#14275e'); flag(XW+0.45,ZC+1.95,'#7a1f2b');
// 北墙：落地窗（与大楼北立面同款玻璃 + 城市实景），室内奶油色线脚、金色窗帘；墙垛处放玻璃展示柜与艺术品
const NZ=DIR.z0, NW_P=[[-20,-18.5],[-16.3,-14.4],[-12.2,-11]], NW_W=[[-18.5,-16.3],[-14.4,-12.2]];
for(const [xa,xb] of NW_P){ const cx=(xa+xb)/2, w=xb-xa;
  boxM(w,3.4,0.1,MAT_WALLC,cx,1.7,NZ+0.05,scene,false); boxM(w,0.9,0.14,MAT_TRIM,cx,0.45,NZ+0.07,scene,false); boxM(w,0.06,0.18,MAT_TRIM,cx,0.92,NZ+0.09,scene,false);
  boxM(w+(xa<=-20?0.4:0),3.4,0.4,MAT.concrete,cx-(xa<=-20?0.2:0),1.7,-FZ-0.2,scene,false); }
boxM(RW,0.4,0.1,MAT_WALLC,XC,3.2,NZ+0.05,scene,false); boxM(RW,0.2,0.26,MAT_TRIM,XC,3.3,NZ+0.13,scene,false);
boxM(9,0.4,0.4,MAT.concrete,XC,3.2,-FZ-0.2,scene,false); boxM(9,0.08,0.4,MAT.concrete,XC,0.04,-FZ-0.2,scene,false);
{ const w=9,h=3.5,uspan=(w/h)/(1600/259),uc=0.72; const pv=cityViewPlane(w,h,uc-uspan/2,uc+uspan/2,0,1); pv.position.set(XC,h/2,-FZ-0.4); scene.add(pv); }
for(const [xa,xb] of NW_W){ const cx=(xa+xb)/2, ww=xb-xa, zf=NZ+0.12;
  const gl=new THREE.Mesh(new THREE.BoxGeometry(ww,2.92,0.03),GLASS_WIN); gl.position.set(cx,1.54,NZ+0.05); gl.renderOrder=2; scene.add(gl);
  for(const sx of [-1,1]) boxM(0.1,2.96,0.16,MAT_TRIM,cx+sx*(ww/2-0.05),1.54,zf,scene,false);
  boxM(ww,0.1,0.16,MAT_TRIM,cx,3.0,zf,scene,false); boxM(ww,0.06,0.16,MAT_TRIM,cx,0.11,zf,scene,false);
  boxM(0.07,2.92,0.1,MAT_TRIM,cx,1.54,zf-0.02,scene,false); for(const y of [0.95,2.3]) boxM(ww-0.1,0.05,0.1,MAT_TRIM,cx,y,zf-0.02,scene,false);
  boxM(ww+0.5,0.3,0.26,MAT_DRAPE,cx,3.1,NZ+0.2,scene,false); boxM(ww+0.54,0.05,0.3,MAT_GILT,cx,2.93,NZ+0.2,scene,false);
  for(const sx of [-1,1]){ boxM(0.36,2.9,0.2,MAT_DRAPE,cx+sx*(ww/2-0.18),1.48,NZ+0.2,scene,false); boxM(0.4,0.05,0.24,MAT_GILT,cx+sx*(ww/2-0.18),1.2,NZ+0.2,scene,false); boxM(0.4,0.1,0.24,MAT_GILT,cx+sx*(ww/2-0.18),0.07,NZ+0.2,scene,false); }
}
{ // 中央墙垛：玻璃门展示柜（陈列书籍、花瓶、半身像）+ 柜顶浑天仪
  const cx=-15.35, zc=NZ+0.2, cw=1.2, dark=M('#2a1c14');
  boxM(cw+0.1,0.55,0.44,MAT_TRIM,cx,0.28,zc,scene,false); for(const sx of [-1,1]) boxM(0.06,1.85,0.44,MAT_TRIM,cx+sx*(cw/2+0.02),1.48,zc,scene,false);
  boxM(cw+0.1,0.08,0.46,MAT_TRIM,cx,2.44,zc,scene,false); boxM(cw+0.2,0.06,0.5,MAT_TRIM,cx,2.5,zc,scene,false);
  boxM(cw,1.85,0.02,dark,cx,1.48,NZ+0.12,scene,false);
  const sh=[0.58,1.1,1.62]; for(const y of sh) boxM(cw,0.025,0.38,MAT.glass,cx,y,zc,scene,false);
  const gf=boxM(cw,1.85,0.015,MAT.glass,cx,1.48,zc+0.2,scene,false); gf.renderOrder=3;
  addBooks({run:'x',from:cx-cw/2+0.04,to:cx-0.1,y:0.6,front:NZ+0.4,back:NZ+0.14,maxH:0.4});
  cyl(0.1,0.13,0.3,'#1d2b4f',cx+0.3,0.75,zc,scene,14); cyl(0.04,0.1,0.14,'#1d2b4f',cx+0.3,0.97,zc,scene,14);
  box(0.2,0.1,0.2,'#f1ece0',cx-0.3,1.17,zc); { const b=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),M('#f1ece0',{roughness:0.6})); b.scale.set(0.85,1.1,0.8); b.position.set(cx-0.3,1.37,zc); scene.add(b); }
  cyl(0.12,0.12,0.03,'#c9a24e',cx+0.28,1.13,zc,scene,14); { const v=new THREE.Mesh(new THREE.SphereGeometry(0.1,12,10),M('#7a1f2b',{roughness:0.5})); v.position.set(cx+0.28,1.26,zc); scene.add(v); }
  addBooks({run:'x',from:cx-cw/2+0.04,to:cx+cw/2-0.04,y:1.64,front:NZ+0.4,back:NZ+0.14,maxH:0.36}); addBooks({run:'x',from:cx-cw/2+0.04,to:cx+cw/2-0.04,y:1.12,front:NZ+0.4,back:NZ+0.14,maxH:0.01,stack:true});
  const arm=new THREE.Group(); arm.position.set(cx,2.78,zc); scene.add(arm); const gm=MAT_GILT;
  for(const [rx,ry] of [[0,0],[Math.PI/2,0],[Math.PI/3,Math.PI/4]]){ const rg=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.012,6,28),gm); rg.rotation.set(rx,ry,0); arm.add(rg); }
  arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.05,10,8),gm)); cyl(0.04,0.07,0.1,'#c9a24e',cx,2.58,zc,scene,10);
}
{ // 西北墙垛：金框油画（下方为西墙角柜）
  const land=canvasTex(128,(c,s)=>{ const g=c.createLinearGradient(0,0,0,s); g.addColorStop(0,'#8fb4d8'); g.addColorStop(0.5,'#ecd7a8'); g.addColorStop(0.58,'#6d8a56'); g.addColorStop(1,'#3d5a2f'); c.fillStyle=g; c.fillRect(0,0,s,s); c.fillStyle='#4f6b3f'; for(let i=0;i<7;i++){ c.beginPath(); c.arc(i*s/6,s*0.62,rand(14,26),0,Math.PI*2); c.fill(); } },1,1);
  const g=new THREE.Group(); g.position.set(-19.2,2.15,NZ+0.17); scene.add(g); boxM(0.95,1.15,0.06,MAT_GILT,0,0,0,g,false);
  const pic=new THREE.Mesh(new THREE.PlaneGeometry(0.8,1.0),new THREE.MeshStandardMaterial({map:land,roughness:0.8})); pic.position.z=0.035; g.add(pic); }
// 南墙（壁炉墙）：墙面为单面材质——朝室内一侧可见，从相机一侧看会“剖开”，不遮挡室内
function southPanelTex(){ const W=1024,H=484, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
  c.fillStyle='#eadfc0'; c.fillRect(0,0,W,H); const k=H/3.4;
  c.fillStyle='#f6f1e4'; c.fillRect(0,0,W,0.2*k); c.fillRect(0,H-0.92*k,W,0.92*k); c.fillRect(0,H-0.95*k,W,0.06*k);
  c.strokeStyle='rgba(120,100,60,0.35)'; c.lineWidth=2; for(let i=0;i<8;i++){ const x=(i+0.5)*W/8; c.strokeRect(x-W/8*0.4,H-0.82*k,W/8*0.8,0.62*k); }
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
const SZ=DIR.z1;   // 南墙室内面
const southWall=new THREE.Mesh(new THREE.PlaneGeometry(RW,3.4),new THREE.MeshStandardMaterial({map:southPanelTex(),roughness:0.9})); southWall.rotation.y=Math.PI; southWall.position.set(XC,1.7,SZ); scene.add(southWall);
const sb=(wu,h,wd,mat,u,y,d,shadow=true)=>boxM(wu,h,wd,mat,XC+u,y,SZ-d,scene,shadow);
// 东墙（朝办公大厅一侧，壁炉墙）：整组内容放进 eastG，做“剖切”——相机在东墙外侧（默认视角）时整组隐藏，从室内一侧看完整可见
const eastG=new THREE.Group(); scene.add(eastG); let jibHinge=null;
const EX=XE;          // 东墙室内面 x
const EZC=DIR.cz;     // 东墙沿 z 的中心
const eb=(wl,h,wd,mat,u,y,d,shadow=true)=>boxM(wd,h,wl,mat,EX-d,y,EZC+u,eastG,shadow);
const ecyl=(rt,rb,h,color,u,y,d,seg=12)=>{ const m=cyl(rt,rb,h,color,EX-d,y,EZC+u,eastG,seg); return m; };
{
  // 墙面：奶油色 + 白色护墙/腰线/顶部线脚（单面，朝室内 -x）
  // 东墙面带隐形门洞（拱顶，位于北端 z -12.9 ~ -11.9）；Shape 局部 x 从北端起向南，y 为高度
  const wtex=southPanelTex(); wtex.repeat.set(1/9,1/3.4);
  const wshape=new THREE.Shape(); wshape.moveTo(0,0); wshape.lineTo(9,0); wshape.lineTo(9,3.4); wshape.lineTo(0,3.4); wshape.lineTo(0,0);
  const hole=new THREE.Path(); hole.moveTo(0.18,0); hole.lineTo(1.07,0); hole.lineTo(1.07,2.1); hole.absarc(0.625,2.1,0.445,0,Math.PI,false); hole.lineTo(0.18,0); wshape.holes.push(hole);
  const wall=new THREE.Mesh(new THREE.ShapeGeometry(wshape),new THREE.MeshStandardMaterial({map:wtex,roughness:0.9})); wall.rotation.y=-Math.PI/2; wall.position.set(EX,0,DIR.z0); eastG.add(wall);
  // 壁炉
  eb(2.0,1.2,0.38,MAT_TRIM,0,0.7,0.19); eb(2.5,0.09,0.5,MAT_TRIM,0,1.34,0.25);
  eb(1.15,0.78,0.1,M('#15100c'),0,0.5,0.39);
  const fire=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.5),glowMat('#ff8a3a',0.8,2.6)); fire.rotation.y=-Math.PI/2; fire.position.set(EX-0.45,0.36,EZC); eastG.add(fire);
  eb(1.25,0.06,0.06,MAT_GILT,0,0.92,0.42);
  for(const du of [-0.85,0.85]) ecyl(0.03,0.05,0.38,GILT,du,1.58,0.3,8); ecyl(0.14,0.14,0.04,GILT,0,1.4,0.3,12); box(0.16,0.26,0.2,'#f1e7c8',EX-0.3,1.52,EZC,eastG);
  const land=canvasTex(128,(c,s)=>{ const g=c.createLinearGradient(0,0,0,s); g.addColorStop(0,'#a9c9e4'); g.addColorStop(0.5,'#f1dcb2'); g.addColorStop(0.55,'#7d9660'); g.addColorStop(1,'#4d6a3a'); c.fillStyle=g; c.fillRect(0,0,s,s); c.fillStyle='#6f8a5a'; c.beginPath(); c.moveTo(0,s*0.62); c.quadraticCurveTo(s*0.3,s*0.45,s*0.6,s*0.6); c.quadraticCurveTo(s*0.85,s*0.5,s,s*0.58); c.lineTo(s,s); c.lineTo(0,s); c.fill(); },1,1);
  const pf=new THREE.Group(); pf.position.set(EX-0.12,2.35,EZC); pf.rotation.y=-Math.PI/2; eastG.add(pf); boxM(1.85,1.15,0.06,MAT_GILT,0,0,0,pf,false);
  const pic=new THREE.Mesh(new THREE.PlaneGeometry(1.65,0.95),new THREE.MeshStandardMaterial({map:land,roughness:0.8})); pic.position.z=0.035; pf.add(pic);
  // 壁炉两侧拱形书柜
  const darkBack=M('#2a1c14');
  for(const [bu,bw] of [[-2.6,1.3],[2.6,1.3],[3.95,0.8]]){
    eb(bw+0.2,0.5,0.4,MAT_TRIM,bu,0.25,0.2); for(const s of [-1,1]) eb(0.1,2.1,0.4,MAT_TRIM,bu+s*(bw/2+0.05),1.55,0.2);
    const shp=new THREE.Shape(); shp.moveTo(-bw/2,0.5); shp.lineTo(bw/2,0.5); shp.lineTo(bw/2,2.1); shp.absarc(0,2.1,bw/2,0,Math.PI,false); shp.lineTo(-bw/2,0.5);
    const back=new THREE.Mesh(new THREE.ShapeGeometry(shp),darkBack); back.rotation.y=-Math.PI/2; back.position.set(EX-0.02,0,EZC+bu); eastG.add(back);
    const arch=new THREE.Mesh(new THREE.CylinderGeometry(bw/2+0.1,bw/2+0.1,0.4,16,1,false,0,Math.PI),MAT_TRIM); arch.rotation.z=Math.PI/2; arch.position.set(EX-0.2,2.1,EZC+bu); eastG.add(arch);
    for(const y of [0.5,0.95,1.4,1.85]) eb(bw,0.04,0.34,MAT_TRIM,bu,y,0.17);
    for(const y of [0.52,0.97,1.42]) addBooks({run:'z',from:EZC+bu-bw/2+0.04,to:EZC+bu+bw/2-0.04,y,front:EX-0.36,back:EX-0.1,maxH:0.38});
  }

  // 室内门：深色桃花心木实木门（凸起嵌板）、半圆拱顶；奶油色门套 + 拱心石；黄铜合页与球形门把。铰链在北侧，向室内打开，通向大厅（东侧）
  const doorTex=(()=>{ const W=256,H=768,cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
    const g=c.createLinearGradient(0,0,W,0); g.addColorStop(0,'#5a2b19'); g.addColorStop(0.5,'#693420'); g.addColorStop(1,'#552917'); c.fillStyle=g; c.fillRect(0,0,W,H);
    for(let i=0;i<70;i++){ c.strokeStyle=Math.random()<0.5?'rgba(30,12,6,0.28)':'rgba(150,80,45,0.18)'; c.lineWidth=0.7+Math.random()*1.6; const x=Math.random()*W; c.beginPath(); c.moveTo(x,0); c.bezierCurveTo(x+rand(-8,8),H*0.3,x+rand(-8,8),H*0.7,x+rand(-6,6),H); c.stroke(); }
    const panel=(path)=>{ c.save(); path(); c.fillStyle='rgba(120,60,35,0.35)'; c.fill(); c.lineWidth=5; c.strokeStyle='rgba(20,8,3,0.75)'; c.stroke(); c.restore();
      c.save(); path(); c.clip(); c.lineWidth=7; c.strokeStyle='rgba(190,115,75,0.55)'; path(); c.translate(2,2); path(); c.stroke(); c.restore(); };
    panel(()=>{ c.beginPath(); c.moveTo(34,230); c.lineTo(34,130); c.arc(128,130,94,Math.PI,2*Math.PI,false); c.lineTo(222,230); c.closePath(); });
    panel(()=>{ c.beginPath(); c.rect(34,262,188,200); }); panel(()=>{ c.beginPath(); c.rect(34,494,188,236); });
    c.strokeStyle='rgba(20,8,3,0.8)'; c.lineWidth=3; c.strokeRect(1.5,1.5,W-3,H-3);
    const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.repeat.set(1/0.85,1/2.525); return t; })();
  const lf=new THREE.Shape(); lf.moveTo(0,0); lf.lineTo(0.85,0); lf.lineTo(0.85,2.1); lf.absarc(0.425,2.1,0.425,0,Math.PI,false); lf.lineTo(0,0);
  jibHinge=new THREE.Group(); jibHinge.position.set(EX-0.03,0,DIR.z0+0.2); jibHinge.rotation.y=-Math.PI/2; eastG.add(jibHinge);
  const leaf=new THREE.Mesh(new THREE.ShapeGeometry(lf),new THREE.MeshStandardMaterial({map:doorTex,roughness:0.42,metalness:0.05,side:THREE.DoubleSide})); leaf.castShadow=false; jibHinge.add(leaf);
  for(const y of [0.35,1.2,2.0]) { const h=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.14,0.02),MAT_GILT); h.position.set(0.012,y,0.014); jibHinge.add(h); }
  for(const sz of [1,-1]){ const kn=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,10),MAT_GILT); kn.position.set(0.73,1.0,sz*0.07); jibHinge.add(kn);
    const pl=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.22,0.015),MAT_GILT); pl.position.set(0.76,1.0,sz*0.012); jibHinge.add(pl);
    const nk=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.07,6),MAT_GILT); nk.rotation.x=Math.PI/2; nk.position.set(0.73,1.0,sz*0.04); jibHinge.add(nk); }
  { // 奶油色门套（拱形线脚）+ 拱心石 + 两侧柱础
    const o=new THREE.Shape(); o.moveTo(0.10,0); o.lineTo(1.15,0); o.lineTo(1.15,2.1); o.absarc(0.625,2.1,0.525,0,Math.PI,false); o.lineTo(0.10,0);
    const ih=new THREE.Path(); ih.moveTo(0.18,0); ih.lineTo(0.18,2.1); ih.absarc(0.625,2.1,0.445,Math.PI,0,true); ih.lineTo(1.07,0); ih.lineTo(0.18,0); o.holes.push(ih);
    const cg=new THREE.Mesh(new THREE.ExtrudeGeometry(o,{depth:0.05,bevelEnabled:false}),MAT_TRIM); cg.rotation.y=-Math.PI/2; cg.position.set(EX,0,DIR.z0); eastG.add(cg);
    const ks=new THREE.Shape(); ks.moveTo(-0.075,-0.12); ks.lineTo(0.075,-0.12); ks.lineTo(0.105,0.12); ks.lineTo(-0.105,0.12); ks.closePath();
    const kk=new THREE.Mesh(new THREE.ExtrudeGeometry(ks,{depth:0.075,bevelEnabled:false}),MAT_TRIM); kk.rotation.y=-Math.PI/2; kk.position.set(EX,2.56,DIR.z0+0.625); eastG.add(kk);
    for(const u of [0.14,1.11]){ const pb=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.18,0.13),MAT_TRIM); pb.position.set(EX-0.035,0.09,DIR.z0+u); eastG.add(pb); } }
}
// 金黄色翼背椅（壁炉前两侧，面朝室内）
// 壁炉前两把翼背椅：分列壁炉南北两侧，斜向对方（互相斜对面可见）；北侧坐幕僚长，南侧坐生活助理
const WING_S={x:EX-1.3,z:EZC+1.6}, WING_N={x:WING_S.x,z:2*EZC-WING_S.z};   // 以壁炉中轴 z=EZC 为对称轴：北侧（幕僚长）完全镜像南侧（生活助理）
const wingFace=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
wingChair(WING_N.x,WING_N.z,wingFace(WING_N,WING_S)); wingChair(WING_S.x,WING_S.z,wingFace(WING_S,WING_N));
// 南墙（原壁炉墙）：同色系嵌入式拱形书架 + 装饰（半身像、花瓶、台灯、画框），单面剖切墙
{
  const darkBack=M('#2a1c14');
  const brass=M('#c9a24e',{metalness:0.65,roughness:0.3});
  const bust=(u,y)=>{ const b=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),M('#f1ece0',{roughness:0.6})); b.scale.set(0.85,1.1,0.8); b.position.set(XC+u,y+0.2,SZ-0.2); scene.add(b); box(0.14,0.07,0.12,'#e9e3d6',XC+u,y+0.035,SZ-0.2); };
  const vase=(u,y,col)=>{ const v=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(0.1,0.02),new THREE.Vector2(0.13,0.15),new THREE.Vector2(0.06,0.32),new THREE.Vector2(0.07,0.38)],10),M(col,{roughness:0.3})); v.position.set(XC+u,y,SZ-0.2); scene.add(v); };
  const frame=(u,y,col)=>{ box(0.3,0.36,0.03,M('#6b4a22'),XC+u,y+0.2,SZ-0.2); box(0.22,0.28,0.01,col,XC+u,y+0.2,SZ-0.215); };
  const lamp=(u,y)=>{ cyl(0.015,0.015,0.3,'#c9a24e',XC+u,y+0.15,SZ-0.2,scene,6); cyl(0.07,0.07,0.03,'#c9a24e',XC+u,y+0.015,SZ-0.2,scene,10); const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.13,0.14,12,1,true),glowMat('#ffc982',0.5,2.4)); sh.material.side=THREE.DoubleSide; sh.position.set(XC+u,y+0.36,SZ-0.2); scene.add(sh); };
  const niches=[[-3.0,'books'],[0,'decor'],[3.0,'books']];
  for(const [bu,kind] of niches){
    const bw=1.5; sb(bw+0.2,0.5,0.4,MAT_TRIM,bu,0.25,0.2); for(const s of [-1,1]) sb(0.1,2.1,0.4,MAT_TRIM,bu+s*(bw/2+0.05),1.55,0.2);
    const shp=new THREE.Shape(); shp.moveTo(-bw/2,0.5); shp.lineTo(bw/2,0.5); shp.lineTo(bw/2,2.1); shp.absarc(0,2.1,bw/2,0,Math.PI,false); shp.lineTo(-bw/2,0.5);
    const back=new THREE.Mesh(new THREE.ShapeGeometry(shp),darkBack); back.rotation.y=Math.PI; back.position.set(XC+bu,0,SZ-0.02); scene.add(back);
    const arch=new THREE.Mesh(new THREE.CylinderGeometry(bw/2+0.1,bw/2+0.1,0.4,16,1,false,-Math.PI/2,Math.PI),MAT_TRIM); arch.geometry.rotateX(-Math.PI/2); arch.position.set(XC+bu,2.1,SZ-0.2); scene.add(arch);
    for(const y of [0.5,0.95,1.4,1.85,2.3]) sb(bw,0.04,0.34,MAT_TRIM,bu,y,0.17);
    if(kind==='books'){ for(const y of [0.52,0.97,1.42,1.87]) addBooks({run:'x',from:XC+bu-bw/2+0.04,to:XC+bu+bw/2-0.04,y,front:SZ-0.36,back:SZ-0.1,maxH:0.38}); }
    else {
      addBooks({run:'x',from:XC+bu-bw/2+0.04,to:XC+bu-0.1,y:0.52,front:SZ-0.36,back:SZ-0.1,maxH:0.38}); vase(bu+0.42,0.52,'#1d2b4f');
      bust(bu-0.4,0.97); frame(bu+0.32,0.97,'#b9c7d6');
      lamp(bu-0.42,1.42); addBooks({run:'x',from:XC+bu-0.1,to:XC+bu+bw/2-0.04,y:1.42,front:SZ-0.36,back:SZ-0.1,maxH:0.38});
      vase(bu,1.87,'#7a1f2b');
    }
  }
  // 书架之间的墙面：两幅金框小画
  for(const u of [-1.5,1.5]){ const g=new THREE.Group(); g.position.set(XC+u,2.2,SZ-0.04); g.rotation.y=Math.PI; scene.add(g); boxM(0.62,0.8,0.05,MAT_GILT,0,0,0,g,false); box(0.5,0.68,0.01,u<0?'#3b5a7a':'#7a5a3a',0,0,-0.03,g); }
}
// 总统式大办公桌（深色木、前挡板、绿色桌垫）+ 深色高背皮椅
const DESK_X=XW+1.5;   // 办公桌靠西墙，桌面长边沿南北，Oakley 坐在西侧面向东
const dirDesk = desk(DESK_X,ZC,{w:2.9,dir:true}); dirDesk.group.rotation.y=Math.PI/2;
{ const g=dirDesk.group; boxM(1.55,0.66,0.05,MAT.walnutDark,0,0.38,0.5,g,false); box(1.35,0.46,0.02,'#7a5230',0,0.38,0.53,g); box(1.42,0.03,0.03,GILT,0,0.64,0.54,g); box(1.42,0.03,0.03,GILT,0,0.12,0.54,g); cyl(0.13,0.13,0.025,GILT,0,0.38,0.55,g,16).rotation.x=Math.PI/2;
  /* 绿色桌垫：在显示器与座椅之间、键盘下方 */ box(0.9,0.006,0.42,'#2f5a3e',0,0.823,-0.27,g); box(0.7,0.55,0.1,'#2f2420',0,1.3,-1.25,g); }
// 沙发：奥巴马时期风格——驼色素面（无条纹）、两张相对而坐（沿东西方向相对，长边朝向壁炉墙），带米色抱枕
function obamaSofa(x,z,rotY){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotY; scene.add(g);
  const L=2.6, D=0.95, CAM='#b9955d', CAM2='#c7a56d', PIL='#a18968';
  for(const sx of [-1,1]) box(0.08,0.12,0.08,'#3b2416',sx*(L/2-0.1),0.06,D/2-0.1,g), box(0.08,0.12,0.08,'#3b2416',sx*(L/2-0.1),0.06,-D/2+0.1,g);
  box(L,0.3,D,CAM,0,0.22,0,g); for(const i of [-1,0,1]) box(L/3-0.2,0.16,D-0.25,CAM2,i*(L-0.56)/3,0.42,0.1,g);   // v35：坐垫顶面 0.58→0.50（≈膝高）
  box(L-0.06,0.62,0.26,CAM,0,0.74,-D/2+0.13,g); for(const i of [-1,0,1]){ const b=box(L/3-0.22,0.42,0.18,CAM2,i*(L-0.56)/3,0.78,-D/2+0.36,g); b.rotation.x=-0.18; }
  for(const sx of [-1,1]) box(0.28,0.52,D,CAM,sx*(L/2-0.14),0.58,0,g);
  for(const sx of [-1,1]){ const p=box(0.4,0.36,0.12,PIL,sx*(L/2-0.55),0.85,-D/2+0.5,g); p.rotation.set(-0.3,sx*0.35,sx*0.1); }
  return g; }
const SOFA_CX=-15.0, SOFA_CZ=-8.5, SOFA_DZ=1.5;
obamaSofa(SOFA_CX,SOFA_CZ-SOFA_DZ,0); obamaSofa(SOFA_CX,SOFA_CZ+SOFA_DZ,Math.PI);
// 椭圆形咖啡桌（深色木，长边沿东西向，桌上红花）+ 沙发西侧边几与台灯
{ const t=new THREE.Mesh(new THREE.CylinderGeometry(0.75,0.75,0.07,28),MAT.walnutDark); t.scale.set(1,1,0.55); t.position.set(SOFA_CX,0.45,SOFA_CZ); t.castShadow=true; t.receiveShadow=true; scene.add(t);
  const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.4,0.4,16),MAT.walnut); lg.scale.set(1,1,0.5); lg.position.set(SOFA_CX,0.22,SOFA_CZ); scene.add(lg);
  cyl(0.1,0.07,0.1,'#e9e3d6',SOFA_CX,0.54,SOFA_CZ,scene,10); for(const [dx,dz] of [[-0.05,0],[0.06,0.03],[0,-0.05]]){ const f=new THREE.Mesh(new THREE.SphereGeometry(0.06,6,5),M('#b0252a')); f.position.set(SOFA_CX+dx,0.64,SOFA_CZ+dz); scene.add(f); }
  for(const sz of [SOFA_CZ-SOFA_DZ,SOFA_CZ+SOFA_DZ]){ const sx=-13.1; cyl(0.3,0.3,0.05,'#6a4328',sx,0.62,sz,scene,14); cyl(0.05,0.05,0.6,'#3b2416',sx,0.3,sz,scene,6); cyl(0.2,0.2,0.04,'#3b2416',sx,0.03,sz,scene,10);
    cyl(0.07,0.1,0.22,'#e9e3d6',sx,0.76,sz,scene,10); const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.2,0.22,12,1,true),glowMat('#ffd9a0',0.5,2.2)); sh.material.side=THREE.DoubleSide; sh.position.set(sx,1.0,sz); scene.add(sh); } }
// 金黄色翼背椅（壁炉两侧，面朝室内，克林顿时期）
function wingChair(x,z,rotY){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotY; scene.add(g); const Y='#d8ae42';
  for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.07,0.2,0.07,'#3b2416',sx*0.33,0.1,sz*0.3,g);
  box(0.78,0.26,0.72,Y,0,0.33,0,g); box(0.5,0.1,0.5,'#e6bf55',0,0.5,0.06,g); box(0.78,0.95,0.16,Y,0,0.95,-0.3,g);
  for(const sx of [-1,1]){ box(0.14,0.46,0.66,Y,sx*0.34,0.58,0.02,g); box(0.14,0.62,0.2,Y,sx*0.34,0.9,-0.24,g); } return g; }
// 墙边家具（随北墙内容逆时针转 90°）：矮柜+台灯 → 西北角（西墙北端），金色花盆绿植 → 西南角（西墙南端）
{ const cx0=XW+0.3, cz0=DIR.z0+0.65; boxM(0.5,0.93,1.2,MAT.walnut,cx0,0.465,cz0);   /* v34：柜顶 0.9→0.93，避免与腰线 A 顶面(0.9)共面闪烁 */ for(const y of [0.25,0.45,0.65]) box(0.02,0.03,0.5,GILT,cx0+0.26,y,cz0); cyl(0.08,0.11,0.22,'#e9e3d6',cx0,1.03,cz0-0.3,scene,10); const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.2,0.22,12,1,true),glowMat('#ffd9a0',0.5,2.2)); sh.material.side=THREE.DoubleSide; sh.position.set(cx0,1.27,cz0-0.3); scene.add(sh); }
{ const px=XW+0.65, pz=DIR.z1-0.95; cyl(0.3,0.22,0.55,GILT,px,0.3,pz,scene,12); const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.55,0),M('#4f7a46',{flatShading:true})); f.position.set(px,1.1,pz); f.castShadow=true; scene.add(f); const f2=f.clone(); f2.scale.setScalar(0.7); f2.position.y+=0.55; scene.add(f2); }
// 会议室：长胡桃木桌、深色椅、椭圆发光穹顶、黑色大理石电视墙
boxM(8.6,3.4,0.08,MAT.nero,15.5,1.7,-FZ+0.06,scene,false);
boxM(6,0.1,2.2,MAT.walnut,15.5,0.8,-7.8);
for(const x of [13.6,17.4]) boxM(0.5,0.75,1.4,MAT.walnutDark,x,0.38,-7.8);
for(const x of [13.2,14.75,16.25,17.8]) for(const [z,r] of [[-9.4,0],[-6.2,Math.PI]]) chair(scene,x,z,r,'#262626');
const btcCanvas = document.createElement('canvas'); btcCanvas.width=1024; btcCanvas.height=512;
const btcTex = new THREE.CanvasTexture(btcCanvas); btcTex.colorSpace = THREE.SRGBColorSpace; btcTex.anisotropy = 4;
box(5.64,2.94,0.15,'#0d0d0d',15.5,1.86,-12.75);
const btcScreen = new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.7), new THREE.MeshBasicMaterial({map:btcTex, toneMapped:false}));
btcScreen.position.set(15.5,1.86,-12.66); scene.add(btcScreen);
lightStrip(11.6,1.7,-FZ+0.12,3.0); lightStrip(19.4,1.7,-FZ+0.12,3.0);
// 开放工位
const deskSlots=[]; const cols=[-8,-5.33,-2.67,0,2.67,5.33,8], rows=[-8.6,-3];   // v31：去掉靠专注舱的一排，改为 2 排 × 7 列
for(const z of rows) for(const x of cols) deskSlots.push({x,z});
plant(9.4,-12,1); plant(9.4,4.9,0.9);
const _lg0=scene.children.length;
// 休息区：焦糖皮沙发、黑色大理石茶几、圆形宝蓝地毯（铁锈红圈）、奶油色布克雷单椅、白色玻璃吊灯组
const rugOuter=new THREE.Mesh(new THREE.CylinderGeometry(3.5,3.5,0.03,40),M(C.rust)); rugOuter.position.set(-15.5,0.08,8.4); rugOuter.receiveShadow=true; scene.add(rugOuter);
const rugIn=new THREE.Mesh(new THREE.CylinderGeometry(3.15,3.15,0.035,40),M(C.blue)); rugIn.position.set(-15.5,0.09,8.4); rugIn.receiveShadow=true; scene.add(rugIn);
box(4.0,0.40,0.62,C.caramel,-15.5,0.20,10.65); box(4.0,0.6,0.2,C.caramel,-15.5,0.66,10.86); box(0.26,0.6,0.62,C.caramel,-17.37,0.36,10.65); box(0.26,0.6,0.62,C.caramel,-13.63,0.36,10.65);   // v35：靠背与扶手（此前误入注释，已恢复）；座面顶 0.40，坐垫顶 ≈0.49≈膝高；座深按大腿长缩短
for(const x of [-16.64,-15.5,-14.36]) box(1.1,0.09,0.50,C.caramelHi,x,0.445,10.59);   // v35：坐垫深 0.50 ≈ 大腿长，前缘 z≈10.34
boxM(2.4,0.38,1.2,MAT.nero,-15.5,0.28,8.2);            // 黑色大理石茶几
boxM(0.6,0.5,0.6,MAT.nero,-18.3,0.25,11.2);            // 大理石边几
loungeChair(-18.6,8.2,Math.PI/2); loungeChair(-12.4,8.2,-Math.PI/2);
const pendantM=glowMat('#fff0d8',0.5,2.6);
for(const [dx,dz,y,r] of [[0,0,3.3,0.32],[0.6,0.3,3.6,0.26],[-0.55,0.35,3.5,0.28],[0.25,-0.5,3.75,0.22],[-0.3,-0.4,3.2,0.24]]){
  const p=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),pendantM); p.position.set(-15.5+dx,y,8.2+dz); scene.add(p);
  cyl(0.012,0.012,4.6-y,'#222222',-15.5+dx,y+(4.6-y)/2,8.2+dz,scene,4); }
plant(-19.2,12.3,1.1);
shiftNew(_lg0,0,-6.2);   // 休息区顶格总监室南墙（整体北移 6.2）
{ // 休息区扩大：圆形地毯放大并向北延伸到总监室南墙（书架墙，z=-4）前；北侧增加两把单椅
  rugOuter.scale.set(4.4/3.5,1,4.4/3.5); rugIn.scale.set(4.05/3.15,1,4.05/3.15);
  rugOuter.position.z-=1.3; rugIn.position.z-=1.3;      // 地毯中心 z 2.2 → 0.9，北缘 ≈ -3.5
  loungeChair(-17.7,-2.3,0); loungeChair(-13.3,-2.3,0);
}
const _lb0=scene.children.length, _lbb=bookList.length;
// 图书角：浅蓝书架、蓝色圆桌、四把奶油色单椅
{ const pb=M(C.paleBlue); boxM(0.06,2.36,5.2,pb,-9.57,1.18,9.8); for(const z of [7.2,12.4]) boxM(0.5,2.36,0.06,pb,-9.35,1.18,z); box(0.5,0.05,5.2,'#93b2c6',-9.35,0.12,9.8); box(0.5,0.05,5.2,'#93b2c6',-9.35,2.34,9.8); }
for(let i=0;i<4;i++) addBooks({run:'z', from:7.4, to:12.2, y:0.15+i*0.55, front:-9.1, back:-9.55, maxH:0.4});
for(let i=1;i<4;i++) box(0.5,0.04,5.2,'#93b2c6',-9.35,i*0.55+0.12,9.8);
roundTable(-5.8,9.8,0.85,M(C.blue,{roughness:0.5}));
for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) loungeChair(-5.8+Math.sin(a)*1.45,9.8+Math.cos(a)*1.45,a+Math.PI,C.boucle);
{ // 嵌入式拱形书架：在西墙前做一段与墙面齐平的胡桃木护墙，书架嵌入其中的拱形壁龛（顶部为圆拱）
  const sh=new THREE.Shape(); sh.moveTo(-2.9,0); sh.lineTo(2.9,0); sh.lineTo(2.9,3.4); sh.lineTo(-2.9,3.4); sh.lineTo(-2.9,0);
  const hole=new THREE.Path(); hole.moveTo(-2.62,0); hole.lineTo(2.62,0); hole.lineTo(2.62,2.15); hole.absellipse(0,2.15,2.62,1.05,0,Math.PI,false); hole.lineTo(-2.62,0); sh.holes.push(hole);
  const wg=new THREE.ExtrudeGeometry(sh,{depth:0.89,bevelEnabled:false,curveSegments:32});
  const wall=new THREE.Mesh(wg,MAT.walnut); wall.rotation.y=-Math.PI/2; wall.position.set(-9.06,0,9.8); wall.castShadow=true; wall.receiveShadow=true; scene.add(wall);
  const ar=new THREE.Shape(); ar.moveTo(-2.62,2.0); ar.lineTo(2.62,2.0); ar.lineTo(2.62,2.15); ar.absellipse(0,2.15,2.62,1.05,0,Math.PI,false); ar.lineTo(-2.62,2.0);
  const back=new THREE.Mesh(new THREE.ShapeGeometry(ar,32),M(C.paleBlue)); back.rotation.y=Math.PI/2; back.position.set(-9.52,0,9.8); scene.add(back);
  const trim=new THREE.Mesh(new THREE.TorusGeometry(1,0.05,6,40,Math.PI),M('#c9a24e',{metalness:0.5,roughness:0.4})); trim.scale.set(2.62,1.05,1); trim.rotation.y=Math.PI/2; trim.position.set(-9.04,2.15,9.8); scene.add(trim); }
shiftNew(_lb0,-10,0); shiftBooks(_lbb,-10,0);   // 西侧图书角（v15 西移）保留
plant(-18.7,12.55,0.95);   // v34：图书角落单盆栽移到书架南端/西南墙角，不挡动线
// 原来的图书角：恢复到 v15 之前的位置（第四排工位 x -8、-4.8 所在处）
{ const pb=M(C.paleBlue); boxM(0.06,2.36,5.2,pb,-9.57,1.18,9.8); for(const z of [7.2,12.4]) boxM(0.5,2.36,0.06,pb,-9.35,1.18,z); box(0.5,0.05,5.2,'#93b2c6',-9.35,0.12,9.8); box(0.5,0.05,5.2,'#93b2c6',-9.35,2.34,9.8); }
for(let i=0;i<4;i++) addBooks({run:'z', from:7.4, to:12.2, y:0.15+i*0.55, front:-9.1, back:-9.55, maxH:0.4});
for(let i=1;i<4;i++) box(0.5,0.04,5.2,'#93b2c6',-9.35,i*0.55+0.12,9.8);
const _st0=scene.children.length;   // v32：蓝色圆桌 + 四把奶油色圆凳整体西移 0.8
{
roundTable(-5.8,9.8,0.85,M(C.blue,{roughness:0.5}));
for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) loungeChair(-5.8+Math.sin(a)*1.45,9.8+Math.cos(a)*1.45,a+Math.PI,C.boucle);
shiftNew(_st0,-0.8,0); }
// 图书角长条沙发垫：沿书架背面（西侧）摆放的长凳（胡桃木底座 + 燕麦米色软垫 + 两个靠垫），与浅蓝书架、奶油色单椅协调
{ const bx=-10.08, bz=9.8, L=3.0;   // 移到书架背面一侧（西侧），靠垫贴书架背面
  boxM(0.62,0.3,L,MAT.walnut,bx,0.15,bz);
  for(const sz of [-1,1]) for(const sx of [-1,1]) box(0.06,0.08,0.06,'#3b2416',bx+sx*0.24,0.04,bz+sz*(L/2-0.12));
  const cush=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.16,L+0.04),M('#e3d3b4',{roughness:1})); cush.position.set(bx,0.38,bz); cush.castShadow=true; cush.receiveShadow=true; scene.add(cush);
  for(const dz of [-0.95,0.95]){ const p=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.4,0.46),M('#c9b48c',{roughness:1})); p.position.set(bx+0.24,0.64,bz+dz); p.rotation.z=0.18; p.castShadow=true; scene.add(p); } }
const _rdx0=scene.children.length, _rdxb=bookList.length;
// 阅读角（原禅意庭院位置）：矮书柜、焦糖皮扶手椅、大理石边几、黄铜落地灯、奶油色地毯
box(4.4,0.035,4.0,'#e6dccb',0.8,0.075,10.7);
{ const pb=M(C.paleBlue); boxM(4.4,1.18,0.05,pb,0.8,0.59,8.15); for(const x of [-1.4,3.0]) boxM(0.05,1.18,0.45,pb,x,0.59,8.35); for(const y of [0.03,0.6,1.17]) box(4.4,0.04,0.45,'#93b2c6',0.8,y,8.35); }
addBooks({run:'x', from:-1.3, to:2.9, y:0.05, front:8.56, back:8.2, maxH:0.5});
addBooks({run:'x', from:-1.3, to:2.9, y:0.62, front:8.56, back:8.2, maxH:0.5});
loungeChair(-0.3,10.9,Math.PI/2+0.3,C.caramel); loungeChair(2.0,10.9,-Math.PI/2-0.3,C.caramel);
boxM(0.6,0.5,0.6,MAT.nero,0.85,0.25,11.6);
cyl(0.1,0.08,0.2,'#e9e3d6',0.85,0.6,11.6,scene,10);
{ const brass=M('#b58a3c',{metalness:0.6,roughness:0.35}); const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.7,6),brass); pole.position.set(2.8,0.85,12.2); scene.add(pole);
  const shade=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.3,14,1,true),glowMat('#ffcf8a',0.5,2.4)); shade.position.set(2.8,1.75,12.2); scene.add(shade); cyl(0.2,0.2,0.04,'#b58a3c',2.8,0.02,12.2,scene,12); }
shiftNew(_rdx0,-3.3,0); shiftBooks(_rdxb,-3.3,0);   // v32：为西侧新增的第 3 个专注舱让位，阅读角整体西移 3.3
// ===== v35：专注舱西侧改为创意区 =====
{ const rm=[];
  // 白色圆凳 + 蓝色圆桌（_st0 组）
  for(const c of scene.children.slice(_st0,_rdx0)) if(c.position.x>-9.6) rm.push(c);   // 保留高柜西侧长凳
  // 阅读角：奶油地毯、矮书柜（含书）、落地灯 —— 保留两把橙色扶手椅、黑色茶几（含杯）
  const rd=scene.children.slice(_rdx0);
  const keep=(c)=>{ const q=c.position; const x=q.x, z=q.z; // 阅读角局部：椅 (-3.6,10.9)/(-1.3,10.9)，黑几 (-2.45,11.6)
    return c.type==='Group' && Math.abs(z-10.9)<0.3 && (Math.abs(x+3.6)<0.3||Math.abs(x+1.3)<0.3) || (Math.abs(x+2.45)<0.35 && Math.abs(z-11.6)<0.35 && !(c.geometry&&c.geometry.type==='BoxGeometry'&&c.scale.x!==1)); };
  const kept=[];
  for(const c of rd){ if(keep(c)) kept.push(c); else rm.push(c); }
  for(const c of rm) scene.remove(c);
  // 橙色扶手椅 + 黑色茶几 → 高柜浅蓝色图书柜（x≈-9.35）西侧，南北向布置，两椅隔几相对
  const chairs=kept.filter(c=>c.type==='Group').sort((a,b)=>a.position.x-b.position.x);
  const tbl=kept.filter(c=>c.type!=='Group');
  const NX=-12.0;
  if(chairs[0]){ chairs[0].position.set(NX,0,8.45); chairs[0].rotation.y=0; }          // 北侧椅，面朝南
  if(chairs[1]){ chairs[1].position.set(NX,0,11.15); chairs[1].rotation.y=Math.PI; }   // 南侧椅，面朝北
  for(const c of tbl){ c.position.x += NX-(-2.45); c.position.z += 9.8-11.6; }
  // 矮书柜的书（实例化）：删除位于阅读角矮柜处的书
  for(let i=bookList.length-1;i>=0;i--){ const b=bookList[i]; if(b[0]>-5.0&&b[0]<0.1&&b[2]>7.9&&b[2]<8.8) bookList.splice(i,1); }
  // 高柜浅蓝色图书柜：整体绕自身中心转 180°，书脊朝西
  const CX=-9.35;
  for(const c of scene.children){ const q=c.position; if(q.x>-9.75&&q.x<-8.95&&q.z>7.0&&q.z<12.6&&c.type!=='Group'){ q.x=2*CX-q.x; q.z=2*9.8-q.z; c.rotation.y+=Math.PI; } }
  for(const b of bookList){ if(b[0]>-9.7&&b[0]<-9.0&&b[2]>7.0&&b[2]<12.6){ b[0]=2*CX-b[0]; b[2]=2*9.8-b[2]; } }
}
const _pd0=scene.children.length;
// 专注舱：暖木墙 + 玻璃门
for(const bx of [2.0,5.3,8.6]){
  boxM(0.12,2.4,4.6,MAT.walnut,bx-1.55,1.2,10.3);            // 侧墙
  boxM(3.1,2.4,0.06,MAT.glass,bx,1.2,12.6,scene,false); box(3.12,0.06,0.08,C.metal,bx,2.4,12.6);
  box(3.2,0.12,0.14,C.walnutDark,bx,2.45,8.0); box(0.14,0.12,4.7,C.walnutDark,bx-1.55,2.45,10.3);
  box(1.6,0.06,0.7,C.walnut,bx,0.74,8.5); cyl(0.04,0.04,0.72,C.metal,bx,0.37,8.5,scene,6);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.45,12),M(C.caramel)); st.position.set(bx,0.23,9.4); scene.add(st);
  lightStrip(bx+1.2,1.3,8.1,2.0);
}
// 专注舱整体旋转 180°（以舱中心 z=10.3 镜像）：玻璃门朝北、对着开放工位区，后墙在南侧
for(const c of scene.children.slice(_pd0)){ c.position.z=20.6-c.position.z; }
boxM(0.12,2.4,4.6,MAT.walnut,10.15,1.2,10.3);
for(const bx of [2.0,5.3,8.6]){
  const back=new THREE.Mesh(new THREE.PlaneGeometry(3.1,2.4),MAT.walnut); back.rotation.y=Math.PI; back.position.set(bx,1.2,12.55); scene.add(back);   // 单面后墙：朝舱内可见，从南侧相机看不遮挡
  box(0.05,2.4,0.05,C.metal,bx-1.55,1.2,8.0); box(0.05,2.4,0.05,C.metal,bx+1.55,1.2,8.0); box(0.05,2.4,0.05,C.metal,bx,1.2,8.0);
  for(const dx of [-0.18,0.18]) box(0.03,0.55,0.04,'#c9a24e',bx+dx,1.1,7.94);   // 门把手（黄铜）
// 专注舱西侧内墙：白板（胡桃木细框 + 白色板面 + 笔槽）+ 24 小时工业风数字时钟（实时，每分钟更新）
{ const clockTexs=[];
  const cc=document.createElement('canvas'); cc.width=256; cc.height=128;
  function drawPodClock(){ const c=cc.getContext('2d'); c.fillStyle='#0d0f11'; c.fillRect(0,0,256,128);
    const t=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false});
    c.fillStyle='#ffb454'; c.font='bold 84px "DejaVu Sans Mono",monospace'; c.textAlign='center'; c.textBaseline='middle'; c.shadowColor='rgba(255,170,80,0.8)'; c.shadowBlur=14; c.fillText(t,128,68); c.shadowBlur=0;
    for(const tx of clockTexs) tx.needsUpdate=true; }
  for(const wx of [0.45+0.065,3.75+0.065,7.05+0.065]){
    // 白板：沿 z 方向，靠北侧
    const bz=9.55; boxM(0.04,1.05,1.7,MAT.walnut,wx+0.02,1.55,bz); const wb=new THREE.Mesh(new THREE.PlaneGeometry(1.62,0.97),M('#f7f6f2',{roughness:0.35})); wb.rotation.y=Math.PI/2; wb.position.set(wx+0.045,1.55,bz); scene.add(wb);
    boxM(0.09,0.03,1.5,MAT.walnutDark,wx+0.06,0.99,bz); for(const [dz,col] of [[-0.3,'#2b5fb3'],[0,'#c0392b'],[0.3,'#222']]) box(0.025,0.02,0.16,col,wx+0.07,1.02,bz+dz);
    // 时钟：南侧，靠近工位
    const cz=11.25; box(0.06,0.42,0.8,'#2b2e31',wx+0.03,1.78,cz); box(0.02,0.46,0.84,'#4a4e52',wx+0.01,1.78,cz);
    const ct=new THREE.CanvasTexture(cc); ct.colorSpace=THREE.SRGBColorSpace; clockTexs.push(ct);
    const cp=new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.36),new THREE.MeshBasicMaterial({map:ct,toneMapped:false})); cp.rotation.y=Math.PI/2; cp.position.set(wx+0.065,1.78,cz); scene.add(cp);
    for(const dz of [-0.36,0.36]) for(const dy of [-0.18,0.18]) box(0.012,0.025,0.025,'#8a8f94',wx+0.062,1.78+dy,cz+dz); }
  drawPodClock(); setInterval(drawPodClock,15000); }
}
// 前台 · 茶水间：奶油色墙 + “31V AI 团队”标识、琥珀色玻璃前台、咖啡吧、焦糖皮椅
// 前台 logo 墙：奶油色实墙，北面紧贴会议室南侧玻璃隔断（z=-3.95）
boxM(8.4,2.8,0.3,M(C.cream),15.6,1.4,-3.8);
lightStrip(11.9,1.4,-3.62,2.4); lightStrip(19.3,1.4,-3.62,2.4);
const signCanvas=document.createElement('canvas'); signCanvas.width=1280; signCanvas.height=400;
{ const c=signCanvas.getContext('2d'); c.clearRect(0,0,1280,400);
  // 31V 标志：三圆 + 弧形横条（矢量重绘；黄铜渐变 + 深胡桃描边投影，配胡桃木与琥珀色墙面；不带原蓝底）
  const S=0.78, MW=(388-66)*S, MH=(413-77)*S;
  const mark=(ctx)=>{ ctx.beginPath(); ctx.arc(151,137,60,0,Math.PI*2); ctx.moveTo(361,137); ctx.arc(301,137,60,0,Math.PI*2); ctx.moveTo(287,255); ctx.arc(227,255,60,0,Math.PI*2);
    ctx.moveTo(66,368); ctx.bezierCurveTo(66,345,95,340,120,343); ctx.bezierCurveTo(200,352,300,352,360,350); ctx.bezierCurveTo(380,350,388,368,388,405); ctx.bezierCurveTo(300,396,180,398,98,411); ctx.bezierCurveTo(74,413,66,392,66,368); ctx.closePath(); };
  const FF='800 190px "Helvetica Neue","Noto Sans CJK SC","PingFang SC",Arial,sans-serif';
  c.font=FF; if('letterSpacing' in c) c.letterSpacing='8px'; const TW=c.measureText('31V AI').width; const GAP=84;
  const x0=(1280-(MW+GAP+TW))/2, cy=196;
  c.save(); c.translate(x0-66*S, cy-MH/2-77*S); c.scale(S,S);
  c.save(); c.translate(6,8); c.fillStyle='rgba(40,22,10,0.38)'; mark(c); c.fill('nonzero'); c.restore();
  const g=c.createLinearGradient(60,70,400,420); g.addColorStop(0,'#f6dd9b'); g.addColorStop(0.35,'#d4a24e'); g.addColorStop(0.7,'#b07d2e'); g.addColorStop(1,'#8a5d1e');
  c.fillStyle=g; mark(c); c.fill('nonzero');
  c.lineWidth=5; c.lineJoin='round'; c.strokeStyle='#5a3a17'; mark(c); c.stroke();
  c.lineWidth=2; c.strokeStyle='rgba(255,243,208,0.7)'; c.save(); c.translate(-1.5,-1.5); mark(c); c.stroke(); c.restore();
  c.restore();
  // 文字 “31V AI”：深胡桃，位于标志右侧，与标志垂直居中
  c.fillStyle='#3b2416'; c.textAlign='left'; c.textBaseline='alphabetic'; c.font=FF; if('letterSpacing' in c) c.letterSpacing='8px';
  const baseY=cy+190*0.36; c.fillText('31V AI',x0+MW+GAP,baseY);
  c.fillStyle='#b88a4a'; c.fillRect(x0+MW+GAP+4,baseY+30,TW-12,7); }
const signTex=new THREE.CanvasTexture(signCanvas); signTex.colorSpace=THREE.SRGBColorSpace; signTex.anisotropy=8;
const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.625),new THREE.MeshBasicMaterial({map:signTex,transparent:true,toneMapped:false}));
sign.position.set(15.5,1.95,-3.63); scene.add(sign);
const _rdc0=scene.children.length;
{ // v32：去掉磨砂琥珀前板与下方挡板，改为四条纤细收锥的中古风桌腿（胡桃木 + 黄铜脚套），露出接待员的腿、丝袜与高跟鞋
  const legWood=MAT.walnut, brass=M('#b58a3c',{metalness:0.6,roughness:0.35});
  for(const lx of [13.6,17.6]) for(const lz of [5.0,5.8]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.022,1.0,12),legWood); leg.position.set(lx,0.05+0.5,lz); leg.castShadow=true; scene.add(leg);
    const tip=new THREE.Mesh(new THREE.CylinderGeometry(0.0235,0.02,0.07,12),brass); tip.position.set(lx,0.035,lz); tip.castShadow=true; scene.add(tip); } }
boxM(4.8,0.08,1.15,MAT.walnut,15.6,1.09,5.4);
{ // 前台台面：两台略大的签到平板（斜立在支架上，屏幕朝向客人一侧）+ 日本盆栽 + 黄铜小台灯
  const ty=1.17, tz=5.55;
  function pad(px){ const g=new THREE.Group(); g.position.set(px,ty,tz); scene.add(g);
    box(0.6,0.02,0.2,'#3a3a3a',0,0.01,-0.16,g);                                  // 支架底座
    box(0.06,0.22,0.03,'#3a3a3a',0,0.11,-0.17,g);                               // 支架立柱
    const t=new THREE.Group(); t.position.set(0,0.24,0); t.rotation.x=-0.42; g.add(t);   // 顶部向北（接待员一侧）后倾，屏幕朝南（+z）客人来向
    box(0.56,0.38,0.025,'#1a1a1a',0,0,0,t); box(0.51,0.33,0.006,'#9ec6e8',0,0,0.015,t); }
  pad(14.9); pad(16.1);
  cyl(0.03,0.03,0.28,'#c9a24e',13.65,ty+0.14,tz-0.05,scene,8); cyl(0.08,0.08,0.02,'#c9a24e',13.65,ty+0.01,tz-0.05,scene,10);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.14,0.12,12,1,true),glowMat('#ffd9a0',0.45,2.0)); sh.material.side=THREE.DoubleSide; sh.position.set(13.65,ty+0.36,tz-0.05); scene.add(sh);
  { // 日本盆栽：浅陶盆 + 松树造型
    const bx=17.2, bz=tz; boxM(0.52,0.08,0.3,M('#3b4a52',{roughness:0.6}),bx,ty+0.05,bz); box(0.46,0.02,0.24,'#5a4632',bx,ty+0.1,bz);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.045,0.34,6),M('#5a3a22')); trunk.position.set(bx-0.03,ty+0.27,bz); trunk.rotation.z=0.25; scene.add(trunk);
    const br=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.025,0.2,6),M('#5a3a22')); br.position.set(bx+0.12,ty+0.36,bz); br.rotation.z=-0.9; scene.add(br);
    for(const [dx,dy,sx,sy] of [[-0.12,0.46,0.2,0.07],[0.2,0.42,0.15,0.06],[0.04,0.36,0.13,0.05]]){ const f=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),M('#3f6b3a',{flatShading:true})); f.scale.set(sx,sy,sx*0.8); f.position.set(bx+dx,ty+dy,bz); f.castShadow=true; scene.add(f); } }
}
{ // 前台后方：两把办公椅 + 两位静态接待员（装饰，不计入 bots、不参与状态与路径）
  function receptionistProc(cx,suit,hair,style){ const cz=4.25, skin='#f6dccb', fz=cz+0.0;
    chair(scene,cx,cz,0,'#3a3a3a',0.5);
    // 修身西装：收腰外套、及膝裙、白衬衫翻领
    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.24,0.22,14),M(suit,{roughness:0.7})); skirt.position.set(cx,0.62,cz-0.02); scene.add(skirt);
    const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.16,0.5,14),M(suit,{roughness:0.65})); torso.scale.z=0.72; torso.position.set(cx,0.96,cz-0.03); torso.castShadow=true; scene.add(torso);
    box(0.12,0.3,0.015,'#f7f4ee',cx,1.0,cz+0.09);
    for(const sx of [-1,1]){ const lp=box(0.07,0.26,0.015,suit,cx+sx*0.075,1.02,cz+0.1); lp.rotation.z=sx*0.35; }   // 翻领
    box(0.035,0.07,0.012,'#9b3448',cx,1.08,cz+0.1);                                                               // 领结
    for(const sx of [-1,1]){ const arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.045,0.3,4,8),M(suit,{roughness:0.65})); arm.position.set(cx+sx*0.22,0.93,cz+0.03); arm.rotation.x=-0.35; scene.add(arm);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),M(skin)); hand.position.set(cx+sx*0.2,0.76,cz+0.17); scene.add(hand); }   // 双手自然放在台内工作面上
    cyl(0.045,0.05,0.1,skin,cx,1.25,cz-0.02,scene,10);
    // 面部：略椭圆脸型、眉眼、睫毛、腮红、唇色
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.165,20,16),M(skin,{roughness:0.6})); head.scale.set(0.92,1.08,0.95); head.position.set(cx,1.45,cz-0.02); head.castShadow=true; scene.add(head);
    const front=cz-0.02+0.15;
    for(const sx of [-1,1]){
      const w=new THREE.Mesh(new THREE.SphereGeometry(0.026,10,8),M('#fbfaf7')); w.scale.set(1.25,0.8,0.4); w.position.set(cx+sx*0.06,1.465,front); scene.add(w);
      const iris=new THREE.Mesh(new THREE.SphereGeometry(0.016,10,8),M('#4a2f22')); iris.scale.z=0.4; iris.position.set(cx+sx*0.06,1.463,front+0.008); scene.add(iris);
      const pu=new THREE.Mesh(new THREE.SphereGeometry(0.008,8,6),M('#0d0a09')); pu.scale.z=0.4; pu.position.set(cx+sx*0.06,1.463,front+0.013); scene.add(pu);
      const hi=new THREE.Mesh(new THREE.SphereGeometry(0.005,6,5),M('#ffffff')); hi.position.set(cx+sx*0.06+0.006,1.47,front+0.016); scene.add(hi);
      const lash=box(0.06,0.008,0.008,'#1a1210',cx+sx*0.06,1.487,front+0.004); lash.rotation.z=sx*0.12;
      const brow=box(0.065,0.009,0.008,hair,cx+sx*0.062,1.512,front-0.002); brow.rotation.z=sx*0.18;
      const blush=new THREE.Mesh(new THREE.CircleGeometry(0.028,12),new THREE.MeshBasicMaterial({color:'#f0a3a0',transparent:true,opacity:0.45})); blush.position.set(cx+sx*0.1,1.415,front-0.012); blush.rotation.y=sx*0.35; scene.add(blush); }
    const nose=new THREE.Mesh(new THREE.SphereGeometry(0.014,8,6),M('#f0cdb9')); nose.scale.set(0.8,1,0.8); nose.position.set(cx,1.435,front+0.012); scene.add(nose);
    const lip=new THREE.Mesh(new THREE.SphereGeometry(0.03,10,8),M('#c8546a',{roughness:0.4})); lip.scale.set(1.3,0.45,0.35); lip.position.set(cx,1.378,front-0.004); scene.add(lip);
    // 头发：光泽黑发；style 0 = 低发髻，style 1 = 利落波波头
    const hm=M(hair,{roughness:0.28,metalness:0.08});
    const cap=new THREE.Mesh(new THREE.SphereGeometry(0.178,20,16,0,Math.PI*2,0,Math.PI*0.46),hm); cap.scale.set(0.95,1.1,0.98); cap.position.set(cx,1.465,cz-0.045); cap.rotation.x=-0.3; scene.add(cap);
    if(style===0){ const bun=new THREE.Mesh(new THREE.SphereGeometry(0.075,12,10),hm); bun.position.set(cx,1.43,cz-0.2); scene.add(bun);
      for(const sx of [-1,1]){ const side=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),hm); side.scale.set(0.45,1.6,0.8); side.position.set(cx+sx*0.15,1.42,cz-0.05); scene.add(side); } }
    else { const bob=new THREE.Mesh(new THREE.SphereGeometry(0.185,20,16,0,Math.PI*2,0,Math.PI*0.62),hm); bob.scale.set(1.0,1.15,1.0); bob.position.set(cx,1.45,cz-0.06); scene.add(bob);
      const cap2=new THREE.Mesh(new THREE.SphereGeometry(0.18,20,16,0,Math.PI*2,0,Math.PI*0.44),hm); cap2.scale.set(0.96,1.1,0.98); cap2.position.set(cx,1.47,cz-0.035); cap2.rotation.x=-0.32; scene.add(cap2); }
  }
  // 接待员：VRoid Project「AvatarSample_D」（CC0 / 允许再分发与修改，无需署名）——ANA 风制服 + 低位盘发 + 肉色连裤袜、坐姿；加载失败时回退到程序化小人
  let recepPromise=null;
  function receptionist(cx,suit,hair,style){ const cz=4.25;
    recepPromise = recepPromise || new GLTFLoader().loadAsync('assets/receptionist.glb?v=39');
    chair(scene,cx,cz,0,'#3a3a3a',0.5);   // 办公椅同步创建（随前台区整体北移 6.4）
    recepPromise.then(gltf=>{
      const SC=1.3; const m=buildReceptionist(THREE,SkeletonUtils,gltf.scene,style);   // 换装/盘发/坐姿见 assets/dress.js
      const g=new THREE.Group(); g.position.set(cx,0.66-0.91*SC+0.105,cz-0.08-6.4); g.rotation.y=Math.PI; g.scale.setScalar(SC); g.add(m); scene.add(g);   // 异步加载，需自行加上前台区整体北移量 6.4
    }).catch(()=>{ receptionistProc(cx,suit,hair,style); });
  }
  receptionist(14.6,'#26324f','#1a1412',0); receptionist(16.6,'#4a4d55','#221a16',1);
}
// 双面茶水岛台（与原等候座位对调，移到西侧）：两侧均可使用；两台同款咖啡机 + 两台同款嵌入式冰箱，交叉对角摆放
{ const ix=12.8, iz=9.9, IL=3.2, IW=1.2;
  boxM(IW-0.1,0.95,IL,MAT.walnut,ix,0.48,iz);
  boxM(IW,0.06,IL+0.1,MAT.nero,ix,0.98,iz);
  const fridge=(side,z)=>{ const fx=ix+side*(IW/2-0.04); box(0.04,0.8,0.62,'#d9dde1',fx,0.46,z); box(0.02,0.5,0.03,'#8a8f96',fx+side*0.03,0.55,z-side*0.22); box(0.02,0.06,0.5,'#2f3338',fx+side*0.03,0.82,z); };
  // 咖啡机：仿 Victoria Arduino Eagle（飞鹰）——抛光镀铬流线机身、飞鹰造型顶盖、冲煮头、手柄、蒸汽棒、杯架，黑色点缀；两台相同，正面朝各自一侧
  const CHR=M('#e6eaed',{metalness:0.55,roughness:0.22}), CHR2=M('#c9ced3',{metalness:0.5,roughness:0.28}), BLK=M('#151515',{roughness:0.4}), RED=M('#9e1b2a',{roughness:0.35});
  const coffee=(side,z)=>{ const g=new THREE.Group(); g.position.set(ix+side*0.1,1.01,z); g.rotation.y=side*Math.PI/2; scene.add(g);   // 局部 +z 朝向该侧
    const add=(m)=>{ m.castShadow=true; g.add(m); return m; };
    const B=(w,h,d,mat,x,y,zz)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,zz); return add(m); };
    const C=(rt,rb,h,mat,x,y,zz,rx=0)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),mat); m.position.set(x,y,zz); m.rotation.x=rx; return add(m); };
    B(0.62,0.04,0.5,CHR2,0,0.02,0);                                   // 底座
    B(0.58,0.34,0.4,CHR,0,0.21,-0.02);                                 // 流线机身
    for(const sx of [-1,1]){ const wing=B(0.05,0.36,0.44,CHR2,sx*0.3,0.22,-0.02); wing.rotation.z=sx*0.08; }   // 两侧流线侧板
    B(0.6,0.05,0.42,CHR2,0,0.4,-0.02);
    const top=new THREE.Mesh(new THREE.SphereGeometry(0.26,18,10,0,Math.PI*2,0,Math.PI/2),CHR); top.scale.set(1.15,0.28,0.8); top.position.set(0,0.425,-0.03); add(top);   // 飞鹰造型弧顶
    B(0.4,0.012,0.26,BLK,0,0.432,0.02);                                // 顶部杯架（暖杯盘）
    B(0.58,0.03,0.05,RED,0,0.37,0.19);                                 // 红色饰条
    for(const gx of [-0.13,0.13]){                                     // 双冲煮头
      C(0.055,0.06,0.1,CHR2,gx,0.26,0.2,Math.PI/2);
      C(0.045,0.045,0.03,BLK,gx,0.2,0.24,Math.PI/2);
      const pf=C(0.012,0.012,0.16,BLK,gx,0.19,0.33,Math.PI/2);          // 手柄
      C(0.05,0.045,0.035,CHR,gx,0.2,0.25,Math.PI/2); }
    for(const sx of [-1,1]){ const w=C(0.008,0.008,0.2,CHR2,sx*0.28,0.2,0.2); w.rotation.z=sx*0.25; }   // 蒸汽棒
    B(0.5,0.015,0.14,CHR2,0,0.05,0.2);                                 // 接水盘
    for(const sx of [-0.18,-0.06,0.06,0.18]) B(0.006,0.004,0.12,'#6d7378',sx,0.06,0.2);
    for(const gx of [-0.13,0.13]){ C(0.03,0.026,0.05,M('#f4f1ea',{roughness:0.3}),gx,0.085,0.21); }       // 浓缩杯
    B(0.2,0.06,0.01,BLK,0,0.3,-0.225); };                              // 背面显示屏

  fridge(-1,iz+0.9); coffee(-1,iz-0.9);   // 西侧：北边咖啡机、南边冰箱
  fridge( 1,iz-0.9); coffee( 1,iz+0.9);   // 东侧：北边冰箱、南边咖啡机（与西侧交叉）
  for(const z of [-0.15,0.15]) cyl(0.08,0.07,0.16,pick(['#efe7d8',C.rust,C.blue]),ix,1.09,iz+z,scene,8); }
// 等候座位（两把焦糖单椅 + 大理石小几）移到东侧原茶水台位置，朝西
loungeChair(19.0,9.2,-Math.PI/2,C.caramel); loungeChair(19.0,10.8,-Math.PI/2,C.caramel);
boxM(0.6,0.55,0.6,MAT.nero,19.0,0.28,10.0);
plant(19.3,12.4,1);   // 茶水岛西侧绿植已移走，只保留东侧等候区旁一盆
shiftNew(_rdc0,0,-6.4);   // 前台靠近会议室南墙（整体北移 6.4）
{ // 前台 · 茶水间区域扩大：地面铺一块浅色区域地毯，从前台 logo 墙一直延伸到南侧洽谈角
  const rz=new THREE.Mesh(new THREE.BoxGeometry(8.6,0.02,15.6),M('#e3d8c4')); rz.position.set(15.6,0.065,4.0); rz.receiveShadow=true; scene.add(rz);
  const rb=new THREE.Mesh(new THREE.BoxGeometry(8.9,0.015,15.9),M('#cdbfa6')); rb.position.set(15.6,0.06,4.0); rb.receiveShadow=true; scene.add(rb); }
// 洽谈角（填补前台南侧空出的角落）：圆桌 + 四把单椅 + 奶油色圆地毯（v34：整组移到茶水岛东侧）
const _gp0=scene.children.length;
{ const rg=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,0.03,36),M('#e6dccb')); rg.position.set(17.6,0.08,10.0); rg.receiveShadow=true; scene.add(rg);
  roundTable(17.6,10.0,0.8,M(C.blue,{roughness:0.5})); for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) loungeChair(17.6+Math.sin(a)*1.4,10.0+Math.cos(a)*1.4,a+Math.PI,C.caramel);
  plant(19.4,12.4,1.1); }
shiftNew(_gp0,-3.8,-2.5);   // v35：17.6,10.0 → 13.8,7.5，位于 前台·茶水 岛台（x 12.2~13.4，z 1.85~5.15）南侧旁边，紧靠但不压岛台；西缘 11.5 不进走道   // 17.6,10.0 → 16.2,3.5：紧挨 前台·茶水 岛台东侧（岛台 x 12.2~13.4，等候椅在 x 19.0）
buildCreative({THREE,scene,MAT,canvasTex,glowMat,plant,roomLabel});   // v34：创意区（专注舱与开放工位之间）
{ // v36：前台·茶水间最南侧绿植 (15.6,9.9) 与开放工位区落单绿植 (9.4,4.9) → 橙色圆凳组（中心 13.8,7.5，地毯半径 2.3）南侧，南北向并排
  const mv=(fx,fz,tx,tz)=>{ for(const c of scene.children){ if(Math.abs(c.position.x-fx)<0.05&&Math.abs(c.position.z-fz)<0.05&&(c.geometry&&(c.geometry.type==='CylinderGeometry'||c.geometry.type==='IcosahedronGeometry'))){ c.position.x+=tx-fx; c.position.z+=tz-fz; } } };
  mv(15.6,9.9,13.8,10.55); mv(9.4,4.9,13.8,11.65);
  mv(13.8,10.55,14.95,11.65);
  mv(13.8,11.65,13.3,11.65); mv(14.95,11.65,14.45,11.65);
  mv(13.3,11.65,12.8,11.65); mv(14.45,11.65,13.95,11.65); }   // v39：两盆再同时西移 0.5   // v38：两盆同时西移 0.5   // v37：较大那盆（靠北）移到较小那盆东侧，东西向并排紧挨
const signBack=sign;

// 东墙剖切：默认视角（相机在东墙外侧）隐藏东墙整组及其书本；相机位于室内一侧时显示
const eastBookList=bookList.filter(b=>b[0] > XE-0.45 && b[0] < XE+0.05 && b[2] > DIR.z0 && b[2] < DIR.z1);
const otherBooks=bookList.filter(b=>!eastBookList.includes(b));
bookList.length=0; bookList.push(...otherBooks); const otherBooksMesh=flushBooks();
bookList.length=0; bookList.push(...eastBookList); const eastBooks=flushBooks();
// 总监室南墙：墙体 + 墙上书架/装饰 + 书本，按视角显隐（默认视角隐藏，从室内朝南正对南墙时显示）
const southG=new THREE.Group(); scene.add(southG);
for(const c of scene.children.slice()){ if(c===southG||c===eastG) continue; const q=c.getWorldPosition(new THREE.Vector3());
  if(q.x>DIR.x0-0.2 && q.x<DIR.x1+0.2 && q.z>SZ-0.6 && q.z<SZ+0.1) southG.attach(c); }
const southBooks=(()=>{ const keep=[], sbk=[]; for(const b of otherBooks){ (b[0]>DIR.x0-0.2 && b[0]<DIR.x1+0.2 && b[2]>SZ-0.6 && b[2]<SZ+0.1 ? sbk : keep).push(b); }
  scene.remove(otherBooksMesh); bookList.length=0; bookList.push(...keep); flushBooks(); bookList.length=0; bookList.push(...sbk); return flushBooks(); })();
const _sv=new THREE.Vector3();
function southCutaway(){ camera.getWorldDirection(_sv);
  const show = camera.position.z < SZ-0.3 && _sv.z > 0.45;   // 相机在南墙北侧（室内）且视线朝南
  southG.visible=show; southBooks.visible=show; }
function eastCutaway(){ const show=camera.position.x < XE-0.05; eastG.visible=show; eastBooks.visible=show; }
// 隐形门演示：每 60 秒打开约 6 秒（可用 window.__office.jibOpen=true/false 强制）
function jibUpdate(t){ if(!jibHinge) return; let o=window.__office&&window.__office.jibOpen; if(o===undefined||o===null){ const ph=t%60; o=ph>40&&ph<46; } const target=o?-Math.PI/2-1.35:-Math.PI/2; jibHinge.rotation.y+=(target-jibHinge.rotation.y)*0.08; }
// 暖光灯（2700K），夜间点亮
const lamps=[]; const lampBulbMat=glowMat('#ffd29a',0.3,2.2);
for(const [x,z] of [[-15.5,-8.5],[15.5,-8],[-15.5,2.0],[15.5,1.0],[0,-6],[0,2],[-15,10],[7,10]]){
  const l=new THREE.PointLight('#ffb46b',0,15,1.2); l.position.set(x,3.6,z); scene.add(l); lamps.push(l);
}

// ---------- 汇率屏（会议室大屏：美元兑人民币汇率） ----------
const FX_REFRESH_MS = 15*60*1000;   // 每 15 分钟刷新
let fxState={rate:null,time:null,srcDate:null,tried:false,stale:false,prev:null,prevDate:null,prevSource:null};
function fxNow(){ return new Date().toLocaleTimeString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'}); }
function fxToday(){ return new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}); }
function fxDayShift(d,n){ const t=new Date(d+'T00:00:00Z'); t.setUTCDate(t.getUTCDate()+n); return t.toISOString().slice(0,10); }
// 涨跌配色（中国习惯：红涨绿跌）；上涨=美元升值/人民币贬值
const FX_UP='#ff4d4f', FX_DOWN='#22c55e', FX_FLAT='#e2e8f0';
function fxTrend(){ if(!fxState.rate||!fxState.prev) return null; const d=fxState.rate-fxState.prev; const r4=Math.round(d*10000); return {d, pct:d/fxState.prev*100, dir: r4>0?1:(r4<0?-1:0)}; }
function fxArrow(c,cx,cy,dir,col){
  c.fillStyle=col; c.beginPath();
  if(dir>0){ c.moveTo(cx,cy-46); c.lineTo(cx+40,cy+2); c.lineTo(cx+15,cy+2); c.lineTo(cx+15,cy+46); c.lineTo(cx-15,cy+46); c.lineTo(cx-15,cy+2); c.lineTo(cx-40,cy+2); }
  else if(dir<0){ c.moveTo(cx,cy+46); c.lineTo(cx+40,cy-2); c.lineTo(cx+15,cy-2); c.lineTo(cx+15,cy-46); c.lineTo(cx-15,cy-46); c.lineTo(cx-15,cy-2); c.lineTo(cx-40,cy-2); }
  else { c.rect(cx-38,cy-8,76,16); }
  c.closePath(); c.fill();
}
function drawFX(){
  const c=btcCanvas.getContext('2d'); const W=1024,H=512; const FF='"Noto Sans CJK SC","PingFang SC",sans-serif';
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0b1730'); g.addColorStop(1,'#13294b'); c.fillStyle=g; c.fillRect(0,0,W,H);
  // 标题行（顶部，避开前排机器人头部）
  c.fillStyle='#16a34a'; c.beginPath(); c.arc(84,62,38,0,Math.PI*2); c.fill();
  c.fillStyle='#fff'; c.font='bold 50px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('$',84,65);
  c.textAlign='left'; c.font='bold 46px '+FF; c.fillText('美元 / 人民币 汇率',142,62);
  c.textAlign='right'; c.fillStyle='#94a3b8'; c.font='24px '+FF; c.fillText('红涨 · 绿跌',W-52,64);
  c.fillStyle='rgba(148,163,184,0.28)'; c.fillRect(52,112,W-104,2);
  c.textAlign='left';
  const tr=fxTrend();
  if(fxState.rate){
    const r=fxState.rate; const col=tr? (tr.dir>0?FX_UP:tr.dir<0?FX_DOWN:FX_FLAT) : '#e2e8f0';
    const rateTxt='1 美元 = '+r.toFixed(4)+' 人民币'; c.font='bold 66px '+FF; const tw=c.measureText(rateTxt).width; const aw=tr?92:0; const x0=Math.max(40,(W-(aw+tw))/2);
    if(tr) fxArrow(c,x0+34,186,tr.dir,col);
    const tx=x0+aw; c.fillStyle=col; c.textBaseline='middle'; c.fillText(rateTxt,tx,188);
    c.font='38px '+FF;
    if(tr){ const sg=tr.d>0?'+':(tr.d<0?'−':''); c.fillText('较昨收 '+(tr.dir>0?'▲ ':tr.dir<0?'▼ ':'— ')+sg+Math.abs(tr.d).toFixed(4)+'（'+sg+Math.abs(tr.pct).toFixed(2)+'%）',tx,258); }
    else { c.fillStyle='#94a3b8'; c.fillText('昨收数据获取中…',tx,258); }
    c.fillStyle='#e2e8f0'; c.font='34px '+FF;
    c.fillText('1 人民币 ≈ '+(1/r).toFixed(4)+' 美元',tx,322);
    c.fillStyle='#94a3b8'; c.font='22px '+FF; c.textBaseline='alphabetic';
    if(fxState.prev) c.fillText('昨收 '+fxState.prev.toFixed(4)+'（'+fxState.prevDate+'，'+fxState.prevSource+'）',tx,372);
    c.fillText('更新于 '+fxState.time.slice(0,5)+(fxState.srcDate?'（数据日期 '+fxState.srcDate+'）':'')+' · 来源 '+fxState.source+(fxState.stale?' · 暂用上次数据':''),52,494);
  } else {
    c.fillStyle='#cbd5e1'; c.font='bold 84px '+FF; c.textBaseline='middle'; c.fillText(fxState.tried?'汇率暂不可用':'汇率加载中…',70,210);
    c.fillStyle='#94a3b8'; c.font='34px '+FF; c.fillText('稍后自动重试 · 每 15 分钟刷新',70,300);
  }
  btcTex.needsUpdate=true;
  if(roomEls['会议室']) roomEls['会议室'].textContent = fxState.rate ? '会议室 · 1美元='+fxState.rate.toFixed(4)+'人民币'+(tr&&tr.dir>0?' ▲':tr&&tr.dir<0?' ▼':'') : (fxState.tried ? '会议室 · 汇率暂不可用' : '会议室');
  roomList.forEach(r=>r.w=0);   // 文本变化后重新测量宽度
}
async function fxGet(url){
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),8000);
  try{ const r=await fetch(url,{signal:ctl.signal,cache:'no-store'}); if(!r.ok) throw 0; return await r.json(); }
  finally{ clearTimeout(t); }
}
// 昨收：Frankfurter 历史序列（取今天之前最近一个交易日）→ 备用 currency-api 按日期快照；结果缓存 6 小时，失败时用旧缓存
async function fetchPrev(){
  const today=fxToday();
  try{ const c=JSON.parse(localStorage.getItem('fxPrev')||'null'); if(c && c.today===today && Date.now()-c.at<6*3600e3) return c; }catch(e){}
  let out=null;
  try{ const j=await fxGet('https://api.frankfurter.dev/v1/'+fxDayShift(today,-12)+'..'+today+'?base=USD&symbols=CNY');
    const ds=Object.keys(j.rates||{}).filter(d=>d<today).sort(); if(ds.length){ const d=ds[ds.length-1]; const v=Number(j.rates[d].CNY); if(isFinite(v)&&v>0) out={rate:v,date:d,source:'Frankfurter'}; } }catch(e){}
  if(!out){ for(let k=1;k<=4&&!out;k++){ const d=fxDayShift(today,-k); try{ const j=await fxGet('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@'+d+'/v1/currencies/usd.json'); const v=Number(j&&j.usd&&j.usd.cny); if(isFinite(v)&&v>0) out={rate:v,date:d,source:'currency-api'}; }catch(e){} } }
  if(out){ out.today=today; out.at=Date.now(); try{ localStorage.setItem('fxPrev',JSON.stringify(out)); }catch(e){} return out; }
  try{ const c=JSON.parse(localStorage.getItem('fxPrev')||'null'); if(c && c.today>=fxDayShift(today,-3)) return c; }catch(e){}
  return null;
}
async function fetchFX(){
  let rate=null, srcDate=null, source=null;
  const prevP=fetchPrev().catch(()=>null);
  try{
    const j=await fxGet('https://open.er-api.com/v6/latest/USD');
    const v=Number(j?.rates?.CNY); if(j?.result!=='success' || !isFinite(v) || v<=0) throw 0;
    rate=v; source='ExchangeRate-API';
    if(j.time_last_update_unix) srcDate=new Date(j.time_last_update_unix*1000).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
  }catch(e){
    try{
      const j=await fxGet('https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY');
      const v=Number(j?.rates?.CNY); if(!isFinite(v) || v<=0) throw 0;
      rate=v; source='Frankfurter（欧洲央行）'; srcDate=j.date||null;
    }catch(e2){}
  }
  const pv=await prevP; const pf=pv?{prev:pv.rate,prevDate:pv.date,prevSource:pv.source}:{prev:fxState.prev||null,prevDate:fxState.prevDate||null,prevSource:fxState.prevSource||null};
  if(rate){ fxState={rate,time:fxNow(),srcDate,source,tried:true,stale:false,...pf}; }
  else if(fxState.rate){ fxState={...fxState,tried:true,stale:true,...pf}; }   // 保留上次成功的汇率
  else { fxState={...fxState,tried:true,...pf}; }
  drawFX();
}
drawFX(); fetchFX(); setInterval(fetchFX,FX_REFRESH_MS);

// ---------- Bot ----------
let DATA, STATUS;
const bots=[]; const hitMeshes=[];
const loungeSpots=[[-18.1,4.3,true],[-12.9,4.3,true],[-18.7,-0.6],[-12.3,-0.6],[-15.5,-0.8],[-17.6,-2.7],[-13.4,-2.7],[-19.3,3.8],[-11.8,5.4],[-15.5,6.3],[-17.7,-2.45,false,'chair',0],[-13.3,-2.45,false,'chair',0],[-17.6,7.9,false,'lib'],[-14.0,7.9,false,'lib'],[-17.4,11.9,false,'lib'],[-14.2,11.9,false,'lib'],[-13.3,8.0,false,'lib0'],[-13.3,11.6,false,'lib0'],[-11.0,6.6,false,'lib0'],[-13.4,6.6,false,'lib0']];
const loungeTaken=new Set();
const CORRIDOR_X=-10.2;

const PK=makePeopleKit(THREE,mergeGeometries);
new GLTFLoader().loadAsync('assets/vhead.glb?v=39').then(g=>{ g.scene.traverse(o=>{ if(o.isMesh){ o.material.metalness=0; } }); PK.setHeadTemplate(g.scene); }).catch(e=>console.warn('vhead',e));   // v32：办公室人物换用接待员同款 VRoid 精细头部
function fallbackPerson(def){ let h=0; for(const ch of def.id) h=(h*31+ch.charCodeAt(0))>>>0; const f=h%2===1;
  return f?{sex:'f',skin:'#f0c8a8',hair:['#3a2418','#a8401c','#e3c27a'][h%3],hairStyle:['bouffant','curls','bob'][h%3],top:def.color,short:true,shoes:'#1a1412',pearls:true,accent:def.color}
          :{sex:'m',skin:'#efc6a6',hair:['#2a1d14','#5a3d27','#141010'][h%3],top:['#2f3237','#1f2a44','#6b6f74'][h%3],tie:def.color,pocket:'#f4f1ea',shoes:'#141010',accent:def.color}; }
function makeBot(def, seat, deskObj){
  const g=new THREE.Group(); scene.add(g);
  const sp=PEOPLE[def.id]||fallbackPerson(def);
  const person=PK.build(sp); g.add(person.root);
  const body=person.J.torso, head=person.J.head, bulb=person.pin;
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(0.75,0.75,2.6,8),new THREE.MeshBasicMaterial({visible:false})); hit.position.y=1.2; g.add(hit);
  // 标签
  const el=document.createElement('div'); el.className='lbl'+(def.seat==='directorOffice'?' dir':'');
  el.innerHTML=`<span class="sd"></span><span class="nm">${def.short||def.name.split('·')[0]}</span><em class="dnd">勿扰</em><span class="st"></span><i class="rl">${def.role}</i>`;
  labelLayer.appendChild(el);
  const bot={lw:0,lh:0,dirty:true,ox:0,oy:0,def,g,body,head,bulb,person,hit,el,seat,desk:deskObj,status:'working',task:pick(def.tasks),pos:new THREE.Vector3(seat.x,0,seat.z),path:[],place:'desk',spot:null,next:0,phase:Math.random()*6,doneAt:0,dnd:false,continuousMin:null};
  hit.userData.bot=bot;
  el.addEventListener('click',ev=>{ev.stopPropagation(); select(bot);});
  g.position.copy(bot.pos);
  hitMeshes.push(hit); bots.push(bot);
  return bot;
}

// ---------- 规则默认值（bots.json 的 rules 优先） ----------
const allFigures=()=>bots;
let RULES=null;
const DIR_LEGEND='总监室 = V办 群聊的专属空间：常驻 Oakley（首席助理，坐总监位）、Marshall（幕僚长）与 Herald（首席资讯官），后两位分坐两张长沙发靠办公桌的一端、面对面；生活助理 平时在休息区，V办群聊活跃或与 Oakley/Marshall/Herald 协作、交接时进入总监室（翼背椅）；V办群聊有新动态时总监室亮起';
const LOUNGE_LEGEND='休息区常驻：健康专家、时尚穿搭（生活助理平时也在）坐长沙发；图书角常驻：文章知识库管理员；其他 Bot 空闲 → 休息区 / 图书角';
const DEFAULT_RULES={
  directorOffice:{bot:'oakley',legend:DIR_LEGEND,when:'V办群聊（room 3b01c934…）的实时信号 → 总监室亮起；常驻成员不受状态影响'},
  meetingRoom:{status:'meeting',trigger:'groupChat',minParticipants:2,capacity:8,when:'同一个群聊 ≥2 人，或任务交接 → 会议室',legend:'交接任务自动进会议室（群聊 ≥2 人，最多 8 人，满员留工位）',liveLegend:'交接任务自动进会议室（约30分钟内，最多 8 人，溢出留工位）',liveWhen:'交接的 ts 在 asOf 前约 30 分钟内；只使用成员 id，不显示话题'},
  focusPod:{status:'focus',trigger:'deepWork',minSeconds:30,capacity:3,overflow:'desk',when:'演示模式：连续深度工作超过 30 秒，满员留在工位',legend:'实时模式连续工作约3分钟进专注舱；开启勿扰立即进专注舱；演示模式仍为30秒',liveLegend:'实时模式连续工作约3分钟进专注舱；开启勿扰立即进专注舱；演示模式仍为30秒',liveWhen:'工作中且 continuousMin≥3 进专注舱；勿扰立即进入。舱满留工位仍显示勿扰。演示模式仍为30秒'},
  lounge:{status:['idle'],legend:LOUNGE_LEGEND},
  creative:{legend:'创意区：专注舱西侧的橙蓝撞色讨论角（橙色沙发、绘图台、草图墙），装饰区，暂不参与状态分配',when:'装饰区：不参与自动分配'},
  desk:{status:['working','thinking','browsing','help','done'],legend:'其他状态 → 自己的工位'} };
function def_title(b){ return `${b.def.name}（${b.def.role}）· ${STATUS[b.status].label}`; }
function setStatus(bot,st,task){
  const prev=bot.status; bot.status=st; if(task) bot.task=task;
  if(st==='idle') bot.task=bot.office?homeIdle(bot):'在休息区放松一下';
  if(st==='working' && prev!=='working'){            // 新的一段连续工作：按概率标记为深度工作
    bot.workSince=performance.now(); bot.deep=!bot.office && !bot.def.dispatcher && Math.random()<(DATA.demo?.deepChance??0.3);
    if(bot.deep) bot.task='深度任务：'+pick(DATA.demo?.deepTasks||['长篇研究报告撰写']); }
  if(st!=='working' && st!=='focus') bot.deep=false;
  const s=STATUS[st];
  const badge=bot.el.querySelector('.st'); badge.textContent=s.label; badge.style.background=s.color;
  bot.el.querySelector('.sd').style.background=s.color; bot.el.title=def_title(bot); bot.dirty=true;
  bot.desk.screen.emissive.set(st==='idle'?'#111827':s.color);
  bot.bulb.material.emissive.set(s.color);
  if(st==='done'){ confetti(bot.g.position.clone().add(new THREE.Vector3(0,2.2,0))); bot.doneAt=performance.now(); }
  // 走动：空闲去休息区，其他状态回工位
  routeBot(bot);
  refreshList(bot); if(selected===bot) showCard(bot);
}
function homeIdle(b){ return b.resident==='lounge'?'在休息区（常驻）':b.resident==='library'?'在图书角（常驻）':b.resident==='life'?(b.lifeAt==='dir'?'在总监室协助':'在休息区（常驻）'):'在总监室待命'; }
function seatAisle(bot){ return bot.creativeSeat ? new THREE.Vector3(-4.5,0,6.4) : bot.wing ? new THREE.Vector3(-9.9,0,-12.35) : new THREE.Vector3(bot.seat.x,0,bot.seat.z-1.4); }   // 翼背椅座位：过道点在总监室东门（拱门 z≈-12.35）外的大厅
// ---------- 空间规则：状态 → 去处 ----------
// 会议室座位（站在椅子后方，面向长桌）与专注舱
const MEET_SEATS=[[14.75,-9.9],[14.75,-5.7],[16.25,-9.9],[16.25,-5.7],[13.2,-9.9],[13.2,-5.7],[17.8,-9.9],[17.8,-5.7]];
const meetTaken=new Set();
const PODS=[[2.0,11.2],[5.3,11.2],[8.6,11.2]]; const podTaken=new Set();   // 专注舱：门朝北（开放工位区），坐在舱内南侧的桌前
const EAST_X=10.6;   // 工位区与会议室/专注舱之间的走道
const V=(x,z)=>new THREE.Vector3(x,0,z);
function kindOf(bot){ return bot.place.replace('walking-',''); }
function wantKind(bot){
  const st=bot.status;
  if(st==='idle') return bot.wing ? 'desk' : 'lounge';   // 幕僚长/生活助理空闲时也留在翼背椅
  if(st==='meeting' && bot.meeting) return 'meeting';
  if(st==='focus'){ if(bot.pod!=null) return 'pod'; return PODS.some((_,i)=>!podTaken.has(i)) ? 'pod' : 'desk'; }
  return 'desk';
}
function routeIn(bot,kind){            // 从工位过道出发到目的地的路径（含过道点 a）
  const a=seatAisle(bot);
  if(kind==='desk') return bot.creativeSeat==='draw' ? [a,V(-9.6,6.4),V(-9.6,11.35),V(bot.seat.x,bot.seat.z)] : bot.creativeSeat ? [a,V(-0.25,6.4),V(-0.25,12.55),V(bot.seat.x,12.55),V(bot.seat.x,bot.seat.z)]    :   /* v37：设计师经西侧走道；规划师经东侧外绕到南侧进入 */ bot.wing ? [a,V(-11.75,-12.35),V(-12.15,-11.3),V(bot.seat.x,bot.seat.z)] : [a,V(bot.seat.x,bot.seat.z)];   // 经东墙拱门进出总监室
  if(kind==='lounge'){ const [sx,sz,,tag]=loungeSpots[bot.spot]; return [a,V(CORRIDOR_X,a.z),V(CORRIDOR_X,(tag==='lib'||tag==='lib0')?4.2:-2.0),...((tag==='lib'||tag==='lib0')?[]:[V(-12,-2.0)]),V(sx,sz)]; }
  if(kind==='meeting'){ const [sx,sz]=MEET_SEATS[bot.mseat]; const far=sz<-8;
    return [a,V(EAST_X,a.z),V(EAST_X,-4.8),V(11.9,-4.8),...(far?[V(19.2,-4.8),V(19.2,-9.9),V(sx,-9.9)]:[V(sx,-4.8),V(sx,sz)])]; }   // 会议室门在西侧（z -4.8）
  if(kind==='pod'){ const [px,pz]=PODS[bot.pod]; return [a,V(EAST_X,a.z),V(EAST_X,6.9),V(px,6.9),V(px,9.0),V(px,pz)]; }
  return [a];
}
function release(bot,kind){
  if(kind==='lounge' && bot.spot!=null){ loungeTaken.delete(bot.spot); bot.spot=null; }
  if(kind==='meeting' && bot.mseat!=null){ meetTaken.delete(bot.mseat); bot.mseat=null; }
  if(kind==='pod' && bot.pod!=null){ podTaken.delete(bot.pod); bot.pod=null; }
}
function allocate(bot,kind){
  if(kind==='lounge'){ const i=loungeSpots.findIndex((_,k)=>!loungeTaken.has(k)); if(i<0) return false; loungeTaken.add(i); bot.spot=i; }
  if(kind==='meeting'){ const i=MEET_SEATS.findIndex((_,k)=>!meetTaken.has(k)); if(i<0) return false; meetTaken.add(i); bot.mseat=i; }
  if(kind==='pod'){ const i=PODS.findIndex((_,k)=>!podTaken.has(k)); if(i<0) return false; podTaken.add(i); bot.pod=i; }
  return true;
}
function routeBot(bot){
  if(bot.office) return;                                   // 首席助理常驻总监室
  let to=wantKind(bot); const from=kindOf(bot);
  bot.focusAtDesk = bot.status==='focus' && to==='desk';
  if(to===from) return;
  const out = routeIn(bot,from).reverse().slice(1);       // 先原路回到自己工位过道
  release(bot,from);
  if(!allocate(bot,to)){ to='desk'; bot.focusAtDesk=bot.status==='focus'; if(from==='desk'){ return; } }
  bot.path=[...out,...routeIn(bot,to).slice(1)];
  bot.place='walking-'+to;
}

// ---------- 彩带与调度特效 ----------
const CONF_MAX=600;
const confMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16,0.09),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),CONF_MAX);
confMesh.frustumCulled=false; scene.add(confMesh);
const confParts=[]; const dummy=new THREE.Object3D(); const confColors=['#ef4444','#f59e0b','#10b981','#3b82f6','#a855f7','#ec4899','#fde047'];
for(let i=0;i<CONF_MAX;i++){ confMesh.setColorAt(i,new THREE.Color(pick(confColors))); dummy.scale.setScalar(0); dummy.updateMatrix(); confMesh.setMatrixAt(i,dummy.matrix); }
let confCursor=0;
function confetti(p){
  const n=isMobile?40:70;
  for(let k=0;k<n;k++){ const i=confCursor++%CONF_MAX; confParts[i]={p:p.clone(),v:new THREE.Vector3(rand(-2.5,2.5),rand(3,6.5),rand(-2.5,2.5)),r:new THREE.Euler(rand(0,6),rand(0,6),0),w:rand(4,10),life:rand(1.8,2.6)}; }
}
function updateConfetti(dt){
  let any=false;
  for(let i=0;i<CONF_MAX;i++){ const c=confParts[i]; if(!c) continue; any=true;
    c.life-=dt; if(c.life<=0||c.p.y<0.05){ confParts[i]=null; dummy.scale.setScalar(0); dummy.updateMatrix(); confMesh.setMatrixAt(i,dummy.matrix); continue; }
    c.v.y-=7*dt; c.v.multiplyScalar(0.985); c.p.addScaledVector(c.v,dt); c.r.x+=c.w*dt; c.r.y+=c.w*0.7*dt;
    dummy.position.copy(c.p); dummy.rotation.copy(c.r); dummy.scale.setScalar(1); dummy.updateMatrix(); confMesh.setMatrixAt(i,dummy.matrix); }
  confMesh.instanceMatrix.needsUpdate=true;
  return any;
}
const dispatches=[];
const orbGeo=new THREE.SphereGeometry(0.22,12,8);
function dispatch(from,to,onArrive){
  const a=from.g.position.clone().setY(1.75), b=to.g.position.clone().setY(1.75);
  const mid=a.clone().lerp(b,0.5); mid.y+=5+a.distanceTo(b)*0.15;
  const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)),new THREE.LineDashedMaterial({color:'#fbbf24',dashSize:0.4,gapSize:0.25,transparent:true,opacity:0.9}));
  line.computeLineDistances(); line.visible=!namesHidden; scene.add(line);
  const orb=new THREE.Mesh(orbGeo,new THREE.MeshBasicMaterial({color:'#fde047'})); orb.visible=!namesHidden; scene.add(orb);
  const halo=new THREE.Mesh(orbGeo,new THREE.MeshBasicMaterial({color:'#fbbf24',transparent:true,opacity:0.35})); halo.scale.setScalar(2); orb.add(halo);
  dispatches.push({curve,line,orb,t:0,dur:1.3,onArrive,fade:0});
}
function updateDispatch(dt){
  for(let i=dispatches.length-1;i>=0;i--){ const d=dispatches[i];
    if(d.t<1){ d.t=Math.min(1,d.t+dt/d.dur); d.orb.position.copy(d.curve.getPoint(d.t)); if(d.t>=1){ d.onArrive?.(); scene.remove(d.orb); } }
    else { d.fade+=dt; d.line.material.opacity=Math.max(0,0.9-d.fade*1.2); if(d.fade>0.8){ scene.remove(d.line); d.line.geometry.dispose(); dispatches.splice(i,1);} }
  }
}

// ---------- 演示模式：状态自动轮换 ----------
let demoOn=true;
const NEXT={ working:[['done',3],['thinking',2],['browsing',2],['help',1],['working',1]],
  thinking:[['working',4],['browsing',2],['help',1]], browsing:[['working',3],['thinking',2],['done',1]],
  help:[['working',3],['thinking',1]], done:[['idle',4],['working',2]], idle:[['idle',2],['working',1]] };
function weighted(list){ const tot=list.reduce((s,[,w])=>s+w,0); let r=Math.random()*tot; for(const [k,w] of list){ if((r-=w)<=0) return k; } return list[0][0]; }
const BUSY_SPECIAL=b=>b.status==='meeting'||b.status==='focus';
function freeCrew(){ return bots.filter(b=>!b.def.dispatcher && !b.place.startsWith('walking') && !BUSY_SPECIAL(b)); }
// 会议室规则：同一群聊中的 bot（≥2 位）一起进会议室
const meetings=[]; let lastGroup=null;
function meetingSlots(members){               // 已占座位的成员不重复占用名额
  const cap=Math.min(RULES.meetingRoom.capacity, MEET_SEATS.length);
  let held=0; for(const b of members) if(b&&b.mseat!=null&&meetTaken.has(b.mseat)) held++;
  return Math.max(0, cap-(meetTaken.size-held));
}
function startMeeting(group,topic,members,extra){
  const r=RULES.meetingRoom;
  const handoff=!!(extra&&extra.handoff);
  members=members.filter(b=>b&&!b.office).slice(0, meetingSlots(members));
  if(members.length<r.minParticipants) return null;
  const ts=extra&&extra.ts||null;
  const mt={group,topic:handoff?null:topic,members,handoff,ts,ends:(extra&&extra.ends!=null)?extra.ends:performance.now()+rand(55,80)*1000};
  meetings.push(mt); if(!handoff&&group&&group.id) lastGroup=group.id;
  const task=handoff ? ('交接 · '+members.length+' 人'+(ts?(' · '+hhmm(new Date(ts).toISOString())):'')) : `${group.name}：${topic}`;
  for(const m of members){ m.meeting=mt; setStatus(m,'meeting',task); }
  return mt;
}
// 交接只带成员与时间，不带话题。演示与实时共用。
function startHandoff(members, ts){
  const when=ts||Date.now();
  const group={id:'handoff',name:'交接',members:members.map(b=>b&&b.def&&b.def.id).filter(Boolean)};
  return startMeeting(group, null, members, {handoff:true, ts:when});
}
function endMeeting(mt){
  meetings.splice(meetings.indexOf(mt),1);
  for(const m of mt.members){
    m.meeting=null;
    if(mt.handoff) setStatus(m,Math.random()<0.5?'done':'working',pick(m.def.tasks));
    else setStatus(m,Math.random()<0.5?'done':'working',Math.random()<0.5?'落实群聊结论：'+mt.topic:pick(m.def.tasks));
  }
}
// 专注舱规则：连续深度工作 > minSeconds 秒 → 专注舱，满员留工位
function startFocus(b,task){ b.focusEnds=performance.now()+rand(40,70)*1000; setStatus(b,'focus',task||b.task); }
function deepSeconds(b){ return Math.floor((performance.now()-(b.workSince||performance.now()))/1000); }
function specialTick(){
  if(!demoOn) return; const now=performance.now();
  for(const mt of [...meetings]) if(now>mt.ends && mt.members.every(m=>!m.place.startsWith('walking'))) endMeeting(mt);
  for(const b of bots) if(b.status==='focus' && now>b.focusEnds && !b.place.startsWith('walking')) setStatus(b,'done','完成深度任务：'+b.task.replace('深度任务：',''));
  // 深度工作计时达标 → 专注
  for(const b of bots) if(b.status==='working' && b.deep && !b.place.startsWith('walking') && deepSeconds(b)>RULES.focusPod.minSeconds) startFocus(b);
  if(!meetings.some(m=>!m.handoff)){     // 演示：始终保持一个群聊在会议室进行（交接另计）
    const free=new Set(groupPool()); const gs=(DATA.groups||[]).filter(g=>g.id!==lastGroup);
    const cands=gs.map(g=>({g,mem:g.members.map(id=>bots.find(b=>b.def.id===id)).filter(b=>b&&free.has(b))})).filter(x=>x.mem.length>=RULES.meetingRoom.minParticipants);
    if(cands.length){ const c=pick(cands); startMeeting(c.g,pick(DATA.demo?.chatTopics||['讨论']),c.mem.slice(0,4)); }
  }
  // 演示：保持一次交接可见。不抽走正在深度工作的 bot，30 秒专注规则不变。
  if(!meetings.some(m=>m.handoff)){
    const pool=groupPool().filter(b=>!b.deep);
    if(pool.length>=2){ const m1=pick(pool), m2=pick(pool.filter(b=>b!==m1)); if(m1&&m2) startHandoff([m1,m2]); }
  }
  // 保证演示中一直有人在做深度工作
  if(!bots.some(b=>b.status==='focus'||(b.status==='working'&&b.deep))){
    const c=groupPool().filter(b=>b.status==='working'); if(c.length){ const b=pick(c); b.deep=true; b.workSince=now; b.task='深度任务：'+pick(DATA.demo?.deepTasks||['长篇研究报告撰写']); refreshList(b); }
  }
}
function groupPool(){ return freeCrew().filter(b=>!b.office && b.status!=='idle'); }
function demoTick(){
  if(!demoOn) return;
  const crew=freeCrew();
  const n=1+(Math.random()<0.5?1:0);
  for(let k=0;k<n;k++){ const b=pick(crew); if(!b) continue; let st=weighted(NEXT[b.status]); if(st===b.status) continue;
    if(st==='working' && (b.status==='idle'||b.status==='done')) { doDispatch(b); continue; }
    setStatus(b,st,(st==='working'||st==='thinking'||st==='browsing')?pick(b.def.tasks):null); }
}
function doDispatch(target){
  const g=bots.find(b=>b.def.dispatcher); if(!g||!target) return;
  const task=pick(target.def.tasks);
  setStatus(g,'working','分派：'+task+' → '+target.def.name.split('·')[0]);
  dispatch(g,target,()=>{ if(demoOn && !BUSY_SPECIAL(target)) setStatus(target,'working',task); });
}
function directorTick(){
  if(!demoOn) return;
  const candidates=bots.filter(b=>!b.def.dispatcher&&(b.status==='idle'||b.status==='done'||b.status==='help')&&!b.place.startsWith('walking'));
  if(candidates.length) doDispatch(pick(candidates));
  else { const g=bots.find(b=>b.def.dispatcher); if(g&&!BUSY_SPECIAL(g)) setStatus(g,pick(['thinking','browsing','working']),pick(g.def.tasks)); }
}

// ---------- 侧边栏与卡片 ----------
const listEl=document.getElementById('botList'); const liMap=new Map();
function renderRules(live){
  const ruleColor=k=>{ if(k==='directorOffice') return '#3b2416'; if(k==='creative') return '#d9692a'; const st=[].concat(RULES[k].status)[0]; return STATUS[st]?.color||'#8a94a0'; };
  const lg=k=>(live&&RULES[k].liveLegend)||RULES[k].legend, wh=k=>(live&&RULES[k].liveWhen)||RULES[k].when||'';
  document.getElementById('rules').innerHTML='<b>空间规则</b>'+['directorOffice','meetingRoom','focusPod','lounge','creative','desk'].filter(k=>RULES[k]).map(k=>`<span title="${wh(k)}"><i style="background:${ruleColor(k)}"></i><em>${lg(k)}</em></span>`).join('');
}
function buildList(){
  document.getElementById('legend').innerHTML=Object.values(STATUS).map(x=>`<span><i style="background:${x.color}"></i>${x.label}</span>`).join('');
  const ruleColor=k=>{ if(k==='directorOffice') return '#3b2416'; if(k==='creative') return '#d9692a'; const st=[].concat(RULES[k].status)[0]; return STATUS[st]?.color||'#8a94a0'; };
  renderRules(false);
  for(const b of bots){ const li=document.createElement('li');
    li.innerHTML=`<span class="dot" style="background:${b.def.color}"></span><span class="nm">${b.def.name}<small>${b.def.role}</small></span><span class="badge"></span><em class="dnd">勿扰</em>`;
    li.onclick=()=>{ select(b); if(isMobile) document.getElementById('panel').classList.remove('open'); }; listEl.appendChild(li); liMap.set(b,li); }
}
function refreshList(b){
  b.el.classList.toggle('dnd', !!b.dnd);
  const li=liMap.get(b); if(!li) return;
  li.classList.toggle('dnd', !!b.dnd);
  const s=STATUS[b.status]; const bd=li.querySelector('.badge'); bd.textContent=s.label; bd.style.background=s.color; li.title=b.task; updateSummary();
}
function updateSummary(){ const busy=bots.filter(b=>['working','thinking','browsing'].includes(b.status)).length; document.getElementById('summary').textContent=`${bots.length} 位 · ${busy} 位忙碌`; }
let selected=null; const card=document.getElementById('card');
function showCard(b){ const s=STATUS[b.status];
  document.getElementById('cardDot').style.background=b.def.color; document.getElementById('cardName').textContent=b.def.name;
  document.getElementById('cardRole').textContent=b.def.role; const cs=document.getElementById('cardStatus'); cs.innerHTML=`<span class="badge" style="background:${s.color}">${s.label}</span>`;
  document.getElementById('cardTask').textContent=b.task;
  const ex=[];
  if(b.office) ex.push(['座位', b.resident==='sofa'?'总监室（长沙发常驻）':b.resident==='lounge'?'休息区长沙发（常驻）':b.resident==='library'?'图书角（常驻）':b.resident==='life'?(b.lifeAt==='dir'?'总监室翼背椅（V办活跃/协作中）':'休息区长沙发（平时）'):'总监室（首席助理常驻）']); else if(b.wing) ex.push(['座位','总监室（翼背椅常驻）']);
  if(b.status==='meeting'&&b.meeting){
    if(b.meeting.handoff){                         // 交接：只显示人数与时间，不显示话题
      ex.push(['交接', b.meeting.members.length+' 人']);
      if(b.meeting.ts) ex.push(['时间', hhmm(new Date(b.meeting.ts).toISOString())]);
    } else {
      const g=b.meeting.group; ex.push(['群聊',g.name]); ex.push(['话题',b.meeting.topic]); ex.push(['在会议室',b.meeting.members.map(m=>m.def.short||m.def.name).join('、')]);
      const all=(g.members||[]).map(id=>bots.find(x=>x.def.id===id)).filter(Boolean); ex.push(['群成员',all.map(m=>m.def.short||m.def.name).join('、')]);
    }
  }
  if(b.dnd) ex.push(['勿扰','开启']);
  if(b.status==='focus'){
    if(b.continuousMin!=null) ex.push(['连续工作', b.continuousMin+' 分钟']);
    else if(!b.dnd) ex.push(['连续深度工作', deepSeconds(b)+' 秒']);
    if(!b.office) ex.push(['地点', b.pod!=null ? '专注舱 '+(b.pod+1)+' 号' : (b.focusAtDesk?'工位（专注舱已满）':'前往专注舱')]);
  }
  else if(b.status==='working'&&b.deep){ const sec=deepSeconds(b), th=RULES.focusPod.minSeconds; ex.push(['深度工作',`${sec} 秒（>${th} 秒进专注舱）`]); }
  document.getElementById('cardExtra').innerHTML=ex.map(([k,v])=>`<div class="card-row"><span>${k}</span><b>${v}</b></div>`).join('');
  card.classList.remove('hidden'); }
setInterval(()=>{ if(selected && (selected.status==='focus'||selected.status==='meeting'||selected.deep)) showCard(selected); },1000);
function select(b){ if(selected){ selected.el.classList.remove('sel'); selected.dirty=true; liMap.get(selected)?.classList.remove('sel'); }
  selected=b; if(!b){ card.classList.add('hidden'); return; } b.el.classList.add('sel'); b.dirty=true; liMap.get(b)?.classList.add('sel'); showCard(b); }
document.getElementById('cardClose').onclick=()=>select(null);
const ray=new THREE.Raycaster(); const ptr=new THREE.Vector2(); let downAt=null;
renderer.domElement.addEventListener('pointerdown',e=>{downAt=[e.clientX,e.clientY];});
renderer.domElement.addEventListener('pointerup',e=>{
  if(!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>8) return;
  ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1); ray.setFromCamera(ptr,camera);
  const h=ray.intersectObjects(hitMeshes,false)[0]; select(h?h.object.userData.bot:null);
});

// ---------- 控件 ----------
let night=false;
const btnDay=document.getElementById('btnDay'), btnDemo=document.getElementById('btnDemo');
function applyNight(){
  document.body.classList.toggle('night',night); btnDay.textContent=night?'☀️ 白天':'🌙 夜间';
  scene.background.copy(night?NIGHT_BG:DAY_BG);
  hemi.intensity=night?0.32:1.45; hemi.color.set(night?'#ffcf9e':'#fff3e2'); hemi.groundColor.set(night?'#3a2a1e':'#8f8070');
  sun.intensity=night?0.12:2.1; sun.color.set(night?'#ffcf9e':'#ffe6c4');
  for(const l of lamps) l.intensity=night?26:0;
  for(const m of glowMats) m.emissiveIntensity=night?m.userData.night:m.userData.day;
  for(const m of viewMats) m.color.set(night?'#5a6585':'#ffffff');   // 夜景：整体压暗偏蓝
  if(cityLightsMat) cityLightsMat.opacity=night?1:0;                   // 楼宇暖色窗灯
}
btnDay.onclick=()=>{night=!night; applyNight();};
btnDemo.onclick=()=>{demoOn=!demoOn; btnDemo.classList.toggle('on',demoOn); btnDemo.textContent=demoOn?'▶ 演示模式：开':'⏸ 演示模式：关';};
const btnNames=document.getElementById('btnNames'); let namesHidden=false; try{ namesHidden=localStorage.getItem('hideNames')==='1'; }catch(e){}
function applyNames(){ labelLayer.classList.toggle('hide-names',namesHidden); leaderCv.style.display=namesHidden?'none':''; for(const d of dispatches){ d.line.visible=!namesHidden; d.orb.visible=!namesHidden; } btnNames.textContent=namesHidden?'显示名牌':'隐藏名牌'; btnNames.classList.toggle('on',namesHidden); btnNames.setAttribute('aria-pressed',namesHidden?'true':'false'); }
btnNames.onclick=()=>{ namesHidden=!namesHidden; try{ localStorage.setItem('hideNames',namesHidden?'1':'0'); }catch(e){} applyNames(); };
applyNames();
document.getElementById('btnList').onclick=()=>document.getElementById('panel').classList.toggle('open');

// ---------- 主循环 ----------
const clock=new THREE.Clock(); const tmp=new THREE.Vector3();
// 姿势：坐（工位/总监室/沙发/专注舱/单椅）、站（会议室、休息区站位）、走
function stanceOf(b,lsp){
  if(b.seatCfg) return {mode:'sit',...b.seatCfg};
  if((b.place==='desk'||b.place==='office')&&b.creativeSeat) return {mode:'sit',seat:0.665,dz:0.05,lean:-0.06,desk:b.creativeSeat!=='draw'};   // v37：创意区圆凳（凳面 0.665）
  if(b.place==='desk'||b.place==='office') return {mode:'sit',seat:0.54,dz:0.2,lean:-0.12,desk:true};
  if(b.place==='pod') return {mode:'sit',seat:0.455,dz:0,lean:-0.1,desk:true};
  if(b.place==='lounge'&&lsp&&lsp[3]==='chair') return {mode:'sit',seat:0.51,dz:-0.08,lean:0.06};
  return {mode:'stand'};
}
function actOf(b,stc){ const st=b.status;
  if(st==='thinking') return 'think';
  if(st==='help') return 'wave';
  if(st==='done'&&performance.now()-b.doneAt<2200) return 'cheer';
  if(b.resident==='library') return 'read';
  if(b.creativeSeat==='draw'&&stc.mode==='sit'&&(st==='working'||st==='done'||st==='focus'||st==='browsing')) return 'read';   // v37：绘画，不用电脑
  if(stc.desk&&(st==='working'||st==='done'||st==='focus')) return 'type';
  if(stc.desk&&st==='browsing') return 'browse';
  return 'lap'; }
function updateBots(dt,t){
  for(const b of bots){
    if(b.path.length){
      const tgt=b.path[0]; tmp.copy(tgt).sub(b.pos); tmp.y=0; const d=tmp.length(); const step=3.2*dt;
      if(d<=step){ b.pos.copy(tgt); b.path.shift(); if(!b.path.length){ b.place=b.place.replace('walking-',''); } }
      else { tmp.normalize(); b.pos.addScaledVector(tmp,step); b.g.rotation.y=Math.atan2(tmp.x,tmp.z); }
      b.g.position.set(b.pos.x,Math.abs(Math.sin(t*9+b.phase))*0.02,b.pos.z);
      PK.pose(b.person,{mode:'walk',t,ph:b.phase});
    } else {
      const atLounge=b.place==='lounge'; const sofa=atLounge&&loungeSpots[b.spot]?.[2];
      const libS=atLounge&&String(loungeSpots[b.spot]?.[3]).startsWith('lib');
      const inMeet=b.place==='meeting', inPod=b.place==='pod';
      const lsp=atLounge?loungeSpots[b.spot]:null;
      const targetRot = inMeet ? Math.atan2(0,-7.8-b.pos.z) : inPod ? 0 : atLounge ? (sofa? Math.PI : (lsp&&lsp[4]!=null) ? lsp[4] : libS ? Math.atan2((loungeSpots[b.spot][3]==='lib0'?-9.35:-15.8)-b.pos.x, 9.8-b.pos.z) : Math.atan2(-15.5-b.pos.x, 2.0-b.pos.z)) : (b.office ? (b.faceRot!=null?b.faceRot:Math.PI/2) : b.wing ? b.wingFace : b.creativeSeat ? b.creativeRot : 0);
      b.g.rotation.y += (targetRot-b.g.rotation.y)*Math.min(1,dt*6);
      b.body.rotation.z=0;
      const stc=stanceOf(b,lsp); let y=0;
      if(b.status==='thinking'){ b.head.rotation.z=Math.sin(t*1.5+b.phase)*0.12; }
      else if(b.status==='help'&&stc.mode!=='sit') y=Math.abs(Math.sin(t*4+b.phase))*0.08;
      else if(b.status==='done'&&stc.mode!=='sit') y=Math.max(0,Math.sin((performance.now()-b.doneAt)/120))*0.18*Math.max(0,1-(performance.now()-b.doneAt)/2000);
      if(b.status!=='thinking') b.head.rotation.z*=0.9;
      b.g.position.set(b.pos.x,y,b.pos.z);
      PK.pose(b.person,{...stc,t,ph:b.phase,act:actOf(b,stc)});
    }
    b.bulb.material.emissiveIntensity=0.6+Math.sin(t*4+b.phase)*0.4;
  }
}
// ---------- 标签防重叠 ----------
const _v=new THREE.Vector3(); let detailMode=null;
function layoutLabels(){
  const W=innerWidth,H=innerHeight;
  const detail = camera.zoom>=1.7;
  if(detail!==detailMode){ detailMode=detail; labelLayer.classList.toggle('detail',detail); allFigures().forEach(b=>b.dirty=true); roomList.forEach(r=>r.w=0); }
  const placed=[];
  for(const r of roomList){ if(!r.w){ r.w=r.el.offsetWidth; r.h=r.el.offsetHeight; } _v.copy(r.pos).project(camera);
    const x=(_v.x+1)/2*W, y=(1-_v.y)/2*H; placed.push([x-r.w/2,y-r.h/2,x+r.w/2,y+r.h/2]); }
  const items=[];
  for(const b of allFigures()){ if(b.dirty){ b.lw=b.el.offsetWidth; b.lh=b.el.offsetHeight; b.dirty=false; }
    b.person.anchor.getWorldPosition(_v); _v.project(camera);
    items.push({b,ax:(_v.x+1)/2*W, ay:(1-_v.y)/2*H}); }
  // 选中的优先，其次离镜头近（屏幕靠下）的优先放置
  items.sort((p,q)=> (q.b===selected)-(p.b===selected) || q.ay-p.ay);
  const gap=2;
  const hit=(x0,y0,x1,y1)=>{ for(const r of placed) if(x0<r[2]+gap && x1>r[0]-gap && y0<r[3]+gap && y1>r[1]-gap) return true; return false; };
  for(const it of items){ const {b,ax,ay}=it, w=b.lw, h=b.lh;
    let best=null;
    const tryAt=(dx,dy)=>{ const x0=Math.min(Math.max(ax+dx-w/2,4),W-w-4), y1=ay+dy; return hit(x0,y1-h,x0+w,y1)?null:[x0+w/2-ax,dy]; };
    best=tryAt(0,0) || (b.hasT ? tryAt(b.tx,b.ty) : null);   // 先试原位，再试上一帧位置（避免来回跳动）
    if(!best) outer: for(let k=0;k<9;k++){ for(const dx of [0,-0.6*w,0.6*w,-1.15*w,1.15*w]){ if(k===0&&Math.abs(dx)>0.7*w) continue;
      const x0=Math.min(Math.max(ax+dx-w/2,4),W-w-4), y1=ay-k*(h+gap+1), y0=y1-h;
      if(!hit(x0,y0,x0+w,y1)){ best=[x0+w/2-ax,-k*(h+gap+1)]; break outer; } } }
    if(!best) best=[Math.min(Math.max(ax-w/2,4),W-w-4)+w/2-ax,0];
    it.tx=best[0]; it.ty=best[1]; b.tx=best[0]; b.ty=best[1]; b.hasT=true;
    placed.push([ax+it.tx-w/2, ay+it.ty-h, ax+it.tx+w/2, ay+it.ty]);
  }
  leaderCtx.clearRect(0,0,W,H); const drawLeaders=!namesHidden;
  for(const it of items){ const b=it.b;
    // 目标位置已保证不重叠；上一帧位置优先，避免跳动
    b.ox=it.tx; b.oy=it.ty;
    const lx=it.ax+b.ox-b.lw/2, ly=it.ay+b.oy-b.lh;
    b.el.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
    b.el.style.zIndex = b===selected ? 1000 : Math.round(it.ay);
    if(drawLeaders&&(Math.abs(b.ox)>3||Math.abs(b.oy)>3)){
      const ex=it.ax+b.ox, ey=it.ay+b.oy;
      leaderCtx.strokeStyle= night?'rgba(243,201,141,.75)':'rgba(59,36,22,.6)'; leaderCtx.lineWidth=1;
      leaderCtx.beginPath(); leaderCtx.moveTo(it.ax,it.ay+6); leaderCtx.lineTo(ex,ey); leaderCtx.stroke();
      leaderCtx.fillStyle=leaderCtx.strokeStyle; leaderCtx.beginPath(); leaderCtx.arc(it.ax,it.ay+6,1.8,0,Math.PI*2); leaderCtx.fill();
    }
  }
}
const dirRing=new THREE.Mesh(new THREE.RingGeometry(3.35,3.75,96),new THREE.MeshBasicMaterial({color:'#ffd36a',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
dirRing.rotation.x=-Math.PI/2; dirRing.scale.set(1.0,0.9,1); dirRing.position.set(DIR.cx,0.15,DIR.cz); scene.add(dirRing);
const dirDisc=new THREE.Mesh(new THREE.CircleGeometry(3.45,72),new THREE.MeshBasicMaterial({color:'#ffcf70',transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
dirDisc.rotation.x=-Math.PI/2; dirDisc.scale.set(1.0,0.9,1); dirDisc.position.set(DIR.cx,0.145,DIR.cz); scene.add(dirDisc);
let dirLblTxt='';
const LOUNGE_SOFA_CFG={seat:0.49,dz:-0.045,lean:0.1}, LIFE_LOUNGE={x:-14.36,z:4.55};   // v35：臀部贴座面(≈0.445+0.065)，z 前移使膝弯落在座面前缘
let lifeBot=null;
const LIFE_PATH=()=>[V(-14.1,3.3),V(-12,-2.0),V(-9.9,-2.0),V(-9.9,-12.35),V(-11.75,-12.35),V(-12.15,-11.3),V(WING_S.x,WING_S.z)];
function updateLife(){ const b=lifeBot; if(!b) return;
  if(b.path.length) { b.seatCfg=null; return; }
  const want=(dirChat||lifeCollab)?'dir':'lounge';
  if(want!==b.lifeAt){ const p=LIFE_PATH(); b.path=want==='dir'?p:[...p.reverse().slice(1),V(LIFE_LOUNGE.x,LIFE_LOUNGE.z)]; b.lifeAt=want; b.place='walking-office'; b.seatCfg=null; refreshList(b); if(selected===b) showCard(b); return; }
  if(b.lifeAt==='dir'){ b.seatCfg={seat:0.55,dz:-0.04,lean:0.05}; b.faceRot=wingFace(WING_S,WING_N); }
  else { b.seatCfg=LOUNGE_SOFA_CFG; b.faceRot=Math.PI; } }
function updateDirGlow(t){ updateLife(); const on=!!dirChat, k=on?0.5+0.5*Math.sin(t*2.4):0;
  dirRing.material.opacity+=((on?0.7+0.3*k:0)-dirRing.material.opacity)*0.1; dirDisc.material.opacity+=((on?0.12+0.14*k:0)-dirDisc.material.opacity)*0.1;
  const txt=on?'总监室 · V办 · 群聊中':'总监室 · V办'; if(txt!==dirLblTxt){ dirLblTxt=txt; const el=roomEls['总监室 · V办']; if(el){ el.textContent=txt; el.classList.toggle('live',on); roomList.forEach(r=>r.w=0); } } }
function animate(){
  const dt=Math.min(clock.getDelta(),0.05), t=clock.elapsedTime;
  updateDirGlow(t);
  controls.update(); updateBots(dt,t); updateConfetti(dt); updateDispatch(dt);
  eastCutaway(); southCutaway(); jibUpdate(t);
  renderer.render(scene,camera); labelRenderer.render(scene,camera); layoutLabels();
}

// ---------- 启动 ----------
(async function init(){
  DATA=await loadData(); STATUS=DATA.statuses||FALLBACK.statuses;
  if(DATA.title) document.getElementById('title').textContent=DATA.title;
  RULES={...DEFAULT_RULES,...(DATA.rules||{})};
  RULES.directorOffice={...(RULES.directorOffice||{bot:'oakley'}),legend:DIR_LEGEND}; RULES.lounge={...(RULES.lounge||{status:['idle']}),legend:LOUNGE_LEGEND};   // 总监室规则文案以代码为准（数据文件的旧文案不覆盖）
  const offDef=DATA.bots.find(b=>b.seat==='directorOffice');
  if(offDef){ const ob=makeBot(offDef,{x:DESK_X-1.15,z:ZC},dirDesk); ob.office=true; ob.place='office'; }
  // 常驻：总监室 Oakley（总监位）、Herald 与 Marshall（两张长沙发靠办公桌一端、面对面）；休息区 健康专家、时尚穿搭；图书角 知识库管理员；生活助理 平时在休息区，V办活跃/与三人协作时进总监室
  const dummyDesk={screen:{emissive:{set(){}}}};
  const SOFA_END=SOFA_CX-0.68;
  const RES={
    herald:{x:SOFA_END,z:SOFA_CZ-SOFA_DZ+0.12,rot:0,res:'sofa',cfg:{seat:0.50,dz:0,lean:0.08}},
    marshall:{x:SOFA_END,z:SOFA_CZ+SOFA_DZ-0.12,rot:Math.PI,res:'sofa',cfg:{seat:0.50,dz:0,lean:0.08}},
    health:{x:-16.64,z:4.55,rot:Math.PI,res:'lounge',cfg:LOUNGE_SOFA_CFG},
    fashion:{x:-15.5,z:4.55,rot:Math.PI,res:'lounge',cfg:LOUNGE_SOFA_CFG},
    life:{x:LIFE_LOUNGE.x,z:LIFE_LOUNGE.z,rot:Math.PI,res:'life',cfg:LOUNGE_SOFA_CFG},
    kb:{x:-15.8,z:8.27,rot:0,res:'library',cfg:{seat:0.51,dz:0,lean:-0.05}} };
  for(const [id,p] of Object.entries(RES)){ const def=DATA.bots.find(b=>b.id===id); if(!def) continue;
    const rb=makeBot(def,{x:p.x,z:p.z},dummyDesk); rb.office=true; rb.resident=p.res; rb.faceRot=p.rot; rb.seatCfg=p.cfg; rb.place='office';
    if(id==='life'){ lifeBot=rb; rb.lifeAt='lounge'; } }
  loungeTaken.add(0); loungeTaken.add(1);   // 休息区长沙发由常驻成员占用
  const deskBots=DATA.bots.filter(b=>b!==offDef&&!RES[b.id]).slice(0,deskSlots.length);
  deskBots.forEach((def,i)=>{ const s=deskSlots[i]; const dk=desk(s.x,s.z); makeBot(def,{x:s.x,z:s.z-1.15},dk); });
  for(let i=deskBots.length;i<deskSlots.length;i++) desk(deskSlots[i].x,deskSlots[i].z);   // 空闲备用工位
  // v37：两人的电脑桌留在原开放工位（空置）；平面设计师坐西南绘画台圆凳（面向西、绘画），城市交通规划师坐东侧工作长桌南侧圆凳（面向北）
  { const cs={design:{x:-7.55,z:11.35,rot:-Math.PI/2,kind:'draw'}, urban:{x:-3.5,z:10.22,rot:Math.PI,kind:'table'}};
    for(const b of bots){ const c=cs[b.def.id]; if(!c) continue;
      b.seat={x:c.x,z:c.z}; b.pos.set(c.x,0,c.z); b.g.position.copy(b.pos); b.creativeSeat=c.kind; b.creativeRot=c.rot; b.g.rotation.y=c.rot; } }
  buildList();
  const init=['working','working','thinking','browsing','working','thinking','working','browsing','help','working','done','thinking'];
  bots.forEach((b,i)=>setStatus(b, (b.def.dispatcher||b.office)?'working':(i%6===5?'idle':init[i%init.length]), pick(b.def.tasks)));
  // 演示数据：学习群在会议室群聊 + 专注舱（v32 起 3 个舱）
  const byId=id=>bots.find(b=>b.def.id===id);
  for(const c of (DATA.demo?.groupChats||[])){ const g=(DATA.groups||[]).find(x=>x.id===c.group); const mem=(c.members||g?.members||[]).map(byId).filter(b=>b&&!b.office); if(g) startMeeting(g,c.topic,mem); }
  for(const f of (DATA.demo?.focus||[])){ const b=byId(f.id); if(!b||b.meeting||b.office) continue;
    setStatus(b,'working',f.task); b.deep=true; b.task='深度任务：'+f.task; b.workSince=performance.now()-(f.deepSeconds||0)*1000;
    if(deepSeconds(b)>RULES.focusPod.minSeconds) startFocus(b); }
  // 演示交接：固定两人，便于直接看到；不改动上面的 30 秒专注舱
  { const dh=DATA.demo?.handoff; if(dh&&Array.isArray(dh.members)){
      const mem=dh.members.map(byId).filter(b=>b&&!b.office&&!b.meeting&&b.status!=='focus');
      if(mem.length>=RULES.meetingRoom.minParticipants) startHandoff(mem); } }
  // 初始直接就位（不走路）
  for(const b of bots) if(b.path.length){ const last=b.path[b.path.length-1]; b.pos.copy(last); b.g.position.copy(last); b.path=[]; b.place=b.place.replace('walking-',''); }
  confParts.length=CONF_MAX; confParts.fill(null);
  setInterval(demoTick,2600); setInterval(directorTick,6500); setInterval(specialTick,3000);
  setTimeout(directorTick,1500);
  startLive();
  renderer.setAnimationLoop(animate);
  setTimeout(()=>document.getElementById('loading').classList.add('gone'),200);
  window.__office={bots,meetings,setStatus,startMeeting,startFocus,camera,controls,THREE,setDirChat:v=>{ dirChat=v?{name:'V 办',members:['oakley','herald','marshall']}:null; }, setLifeCollab:v=>{ lifeCollab=!!v; }};
  window.__officeReady=true;
})();

// ---------- 实时状态（status.json）：可用且未过期时关闭演示，按真实状态摆放；否则保持演示 ----------
const LIVE_Q=new URLSearchParams(location.search);
const safeRel=(v,d)=>(v&&/^[\w.\-\/]+$/.test(v)&&!v.includes('..'))?v:d;
const STATUS_URL=safeRel(LIVE_Q.get('status'),'status.json'), DAILY_URL=safeRel(LIVE_Q.get('daily'),'daily.json');
let liveOn=false;
function b64u(s){ s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; return Uint8Array.from(atob(s),c=>c.charCodeAt(0)); }
async function maybeDecrypt(j){
  if(!j||j.enc!=='A256GCM') return j;
  const k=new URLSearchParams(location.hash.slice(1)).get('k'); if(!k) return null;    // 没有密钥 → 访客只看到演示
  const key=await crypto.subtle.importKey('raw',b64u(k),'AES-GCM',false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u(j.iv)},key,b64u(j.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function fetchJSON(u){ try{ const r=await fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'}); if(!r.ok) return null; return await maybeDecrypt(await r.json()); }catch(e){ return null; } }
function hhmm(iso){ const d=new Date(iso); return d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}); }
const LIVE_FOCUS_MIN=3;                 // 实时：连续工作达到该分钟数进专注舱。演示仍用 focusPod.minSeconds（30），不要改
const HANDOFF_WINDOW_MS=30*60*1000;
const DIR_TRIO=['oakley','marshall','herald'];
function calcLifeCollab(j){ try{ const asOf=liveAsOf(j); const hit=m=>Array.isArray(m)&&m.map(String).includes('life')&&m.some(x=>DIR_TRIO.includes(String(x)));
  for(const h of (j.handoffs||[])){ const ts=Date.parse(h&&h.ts); if(Number.isFinite(ts)&&asOf-ts>=0&&asOf-ts<=HANDOFF_WINDOW_MS&&hit(h.members)) return true; }
  for(const r of (j.rooms||[])) if(hit(r&&r.members)) return true; }catch(e){} return false; }     // 交接：asOf 之前约 30 分钟内
function liveAsOf(j){ const t=Date.parse(j&&(j.asOf||j.generatedAt)); return Number.isFinite(t)?t:Date.now(); }
function liveLabel(s){ return `${s.category} · 最近活跃：${s.active}`+(s.todayMsgs!=null?` · 今日 ${s.todayMsgs} 条`:''); }
function liveMinutes(s){ const n=s&&s.continuousMin; return (typeof n==='number'&&Number.isFinite(n))?n:null; }
// 只读 members + ts。忽略话题、消息等任何正文字段。
function planHandoffs(j,asOf,byId,skip){
  const events=[];
  for(const h of (j.handoffs||[])){
    if(!h||!Array.isArray(h.members)) continue;
    const ts=Date.parse(h.ts); if(!Number.isFinite(ts)||!Number.isFinite(asOf)) continue;
    const age=asOf-ts; if(age<0||age>HANDOFF_WINDOW_MS) continue;
    const mem=[], seen=new Set();
    for(const id of h.members){
      const key=id==null?'':String(id); if(!key||seen.has(key)||skip(key)) continue;
      const b=byId(key); if(!b) continue; seen.add(key); mem.push(b);
    }
    if(mem.length>=2) events.push({ts,members:mem});
  }
  events.sort((a,b)=>b.ts-a.ts);                   // 同一 bot 只参加最近一次交接
  const used=new Set(), groups=[];
  for(const e of events){
    const mem=e.members.filter(b=>!used.has(b));
    if(mem.length<2) continue;
    for(const b of mem) used.add(b);
    groups.push({ts:e.ts,members:mem});
  }
  return groups;
}
let dirChat=null; let lifeCollab=false;   // V办群聊（room 3b01c934-…）的实时信号：有新动态时总监室亮起
const isDirRoom=r=>/V\s*办/.test((r&&r.name)||'')||String((r&&r.id)||'').startsWith('3b01c934-2fff-4582-aa46-cc6491116079');
function clearLiveFlags(){ dirChat=null; lifeCollab=false;
  for(const b of bots){
    if(!b.dnd&&b.continuousMin==null) continue;
    b.dnd=false; b.continuousMin=null; refreshList(b); if(selected===b) showCard(b);
  }
}
function applyLiveLegacy(j){
  const byId=id=>bots.find(b=>b.def.id===id); dirChat=null; lifeCollab=calcLifeCollab(j);
  for(const mt of [...meetings]){ meetings.splice(meetings.indexOf(mt),1); for(const m of mt.members) m.meeting=null; }
  const roomOf=new Map();
  for(const r of (j.rooms||[])){ if(isDirRoom(r)){ dirChat={name:r.name,members:r.members||[]}; continue; } const mem=r.members.map(byId).filter(b=>b&&!b.office); if(mem.length<RULES.meetingRoom.minParticipants) continue;
    const g={id:'live-'+r.name,name:r.name,members:mem.map(b=>b.def.id)}; for(const m of mem) roomOf.set(m,{g,mem}); }
  const started=new Set();
  const order=[...j.bots].sort((a,b)=>(a.state==='focus')-(b.state==='focus'));   // 先释放专注舱，再安排专注
  for(const s of order){ const b=byId(s.id); if(!b) continue; if(!STATUS[s.state]) continue;
    const label=liveLabel(s);
    b.dnd=false; b.continuousMin=null;
    const room=roomOf.get(b);
    if(room){ if(!started.has(room.g.id)){ started.add(room.g.id); const mt=startMeeting(room.g,'群聊进行中',room.mem); if(mt) mt.ends=Infinity; } b.task=room.g.name+' · 群聊进行中'; refreshList(b); continue; }
    if(s.state==='meeting'){ if(b.status!=='working') setStatus(b,'working',label); b.deep=false; b.task='群聊中（在总监室线上参会） · '+label; refreshList(b); continue; }       // 总监室常驻 bot 参会时留在总监室
    if(s.state==='focus'){ if(b.status!=='focus'){ setStatus(b,'working',label); b.deep=true; b.workSince=performance.now()-(RULES.focusPod.minSeconds+1)*1000; startFocus(b,label); } b.focusEnds=Infinity; b.task=label; refreshList(b); continue; }
    if(b.status!==s.state) setStatus(b,s.state,label);
    if(s.state==='working') b.deep=false;
    if(s.state!=='idle') b.task=label; else b.task=(b.office?homeIdle(b):'在休息区')+' · '+label;
    refreshList(b);
  }
}
function liveExtrasActive(j){
  const byId=id=>bots.find(b=>b.def.id===id);
  if(planHandoffs(j,liveAsOf(j),byId,id=>{ const b=byId(id); return !b||b.office; }).length) return true;
  for(const s of (j.bots||[])){
    if(!s) continue;
    if(s.dnd===true) return true;
    if(s.state==='working' && (liveMinutes(s)??-1)>=LIVE_FOCUS_MIN) return true;
  }
  return false;
}
function applyLive(j){
  if(!liveExtrasActive(j)){ applyLiveLegacy(j);
    const f=document.getElementById('footer'); if(f.firstChild&&f.firstChild.nodeType===3) f.firstChild.textContent=`实时状态 · 更新于 ${hhmm(j.generatedAt)}（北京时间）· 约每 ${j.pollMinutes||15} 分钟刷新`;
    return; }
  const byId=id=>bots.find(b=>b.def.id===id); dirChat=null; lifeCollab=calcLifeCollab(j);
  const asOf=liveAsOf(j);
  const dndIds=new Set((j.bots||[]).filter(s=>s&&s.dnd===true).map(s=>s.id));
  // 结束现有会议对象（座位等腾出非参会者后再重排）。旧文件没有 handoffs/dnd/continuousMin 时，就座与原先按 state 一致。
  for(const mt of [...meetings]){ meetings.splice(meetings.indexOf(mt),1); for(const m of mt.members) m.meeting=null; }
  for(const b of bots){ b.continuousMin=null; if(b.dnd){ b.dnd=false; refreshList(b); } }

  const roomGroups=[], inRoom=new Set();
  for(const r of (j.rooms||[])){
    if(isDirRoom(r)){ dirChat={name:r.name,members:r.members||[]}; continue; }
    const mem=[], seen=new Set();
    for(const id of (r.members||[])){
      const b=byId(id); if(!b||b.office||dndIds.has(id)||seen.has(b)) continue;
      seen.add(b); mem.push(b);
    }
    if(mem.length<RULES.meetingRoom.minParticipants) continue;
    roomGroups.push({name:r.name, members:mem});
    for(const b of mem) inRoom.add(b);
  }
  const handoffGroups=planHandoffs(j,asOf,byId,id=>{ const b=byId(id); return !b||b.office||dndIds.has(id)||inRoom.has(b); });

  // 优先级：勿扰 > 会议/交接 > 按时长进专注舱 > 其他状态。会议室先安置群聊（与旧逻辑一致），再安置交接。
  const cap=Math.min(RULES.meetingRoom.capacity, MEET_SEATS.length);
  const planned=[]; let used=0;
  const take=(members,meta)=>{
    const left=cap-used; if(left<RULES.meetingRoom.minParticipants) return;
    const seated=members.slice(0,left); if(seated.length<RULES.meetingRoom.minParticipants) return;
    used+=seated.length; planned.push({members:seated, meta});
  };
  for(const g of roomGroups) take(g.members,{handoff:false, group:{id:'live-'+g.name,name:g.name,members:g.members.map(b=>b.def.id)}, topic:'群聊进行中'});
  for(const g of handoffGroups) take(g.members,{handoff:true, ts:g.ts, group:{id:'handoff-'+g.ts,name:'交接',members:g.members.map(b=>b.def.id)}});
  const meetingSet=new Set(planned.flatMap(p=>p.members));

  const focusPlan=[];
  (j.bots||[]).forEach((s,i)=>{
    const b=byId(s.id); if(!b||!STATUS[s.state]||meetingSet.has(b)) return;
    const cont=liveMinutes(s), dnd=s.dnd===true, byState=s.state==='focus', byTime=s.state==='working'&&cont!=null&&cont>=LIVE_FOCUS_MIN;
    if(!(dnd||byState||byTime)) return;
    focusPlan.push({s,b,i,rank:dnd?0:byState?1:2,cont:cont||0});
  });
  focusPlan.sort((a,b)=>a.rank-b.rank||(a.rank===2?b.cont-a.cont:0)||a.i-b.i);   // 勿扰优先，其次原有 focus，再按连续工作时长
  const focusSet=new Set(focusPlan.map(x=>x.b));
  const podCap=Math.min(RULES.focusPod.capacity, PODS.length);
  const podWinners=new Set(focusPlan.filter(x=>!x.b.office).slice(0,podCap).map(x=>x.b));

  for(const b of bots){                       // 先让出不属于新方案的会议室/专注舱座位
    if(b.office) continue;
    if(!meetingSet.has(b) && (kindOf(b)==='meeting'||b.mseat!=null)){
      b.meeting=null;
      if(kindOf(b)==='meeting') setStatus(b,'working',b.task); else release(b,'meeting');
    }
    if(!podWinners.has(b) && (kindOf(b)==='pod'||b.pod!=null)){
      if(kindOf(b)==='pod') setStatus(b,'working',b.task); else release(b,'pod');
    }
  }
  for(const p of planned){
    const mt=startMeeting(p.meta.group, p.meta.topic||null, p.members, {handoff:p.meta.handoff, ts:p.meta.ts, ends:Infinity});
    if(!mt) continue;
    for(const m of mt.members){
      const s=(j.bots||[]).find(x=>x&&x.id===m.def.id);
      if(p.meta.handoff) m.task='交接 · '+mt.members.length+' 人 · '+hhmm(new Date(p.meta.ts).toISOString())+(s?(' · '+liveLabel(s)):'');
      else m.task=p.meta.group.name+' · 群聊进行中';
      m.dnd=!!(s&&s.dnd===true); m.continuousMin=s?liveMinutes(s):null;
      refreshList(m);
    }
  }
  for(const s of (j.bots||[])){
    const b=byId(s.id); if(!b||!STATUS[s.state]) continue;
    b.dnd=s.dnd===true; b.continuousMin=liveMinutes(s);
    if(meetingSet.has(b)&&b.meeting){ refreshList(b); continue; }
    if(focusSet.has(b)) continue;
    const label=liveLabel(s);
    if(s.state==='meeting'){ if(b.status!=='working') setStatus(b,'working',label); b.deep=false; b.task=(dirChat&&dirChat.members.includes(b.def.id)?'V办群聊进行中':'群聊中（在总监室线上参会）')+' · '+label; refreshList(b); continue; }   // 总监室常驻 bot 参会时留在总监室
    if(b.status!==s.state) setStatus(b,s.state,label);
    if(s.state==='working') b.deep=false;
    if(s.state!=='idle') b.task=label; else b.task=(b.office?homeIdle(b):'在休息区')+' · '+label;
    refreshList(b);
  }
  const focusTask=(s,b)=>{
    b.dnd=s.dnd===true; b.continuousMin=liveMinutes(s);
    const bits=[];
    if(b.dnd) bits.push('勿扰');
    if(s.state==='working'&&b.continuousMin!=null&&b.continuousMin>=LIVE_FOCUS_MIN) bits.push('连续工作 '+b.continuousMin+' 分钟');
    return (bits.length?bits.join(' · ')+' · ':'')+liveLabel(s);
  };
  const placeFocus=(b,task)=>{
    if(b.status==='focus' && b.pod!=null){ b.focusEnds=Infinity; b.task=task; refreshList(b); return; }
    if(b.status==='focus' && !podWinners.has(b)){ b.focusEnds=Infinity; b.task=task; refreshList(b); return; }
    setStatus(b,'working',task); b.deep=true; b.workSince=performance.now()-(RULES.focusPod.minSeconds+1)*1000; startFocus(b,task);
    b.focusEnds=Infinity; b.task=task; refreshList(b);
  };
  for(const {s,b} of focusPlan) if(podWinners.has(b)) placeFocus(b, focusTask(s,b));   // 先占舱
  for(const {s,b} of focusPlan) if(!podWinners.has(b)) placeFocus(b, focusTask(s,b));  // 舱满留在工位，勿扰徽章仍在
  for(const b of bots) if(b.status==='meeting'&&!b.meeting) setStatus(b,'working',b.task);   // 没排进会议室的残留
  const f=document.getElementById('footer'); if(f.firstChild&&f.firstChild.nodeType===3) f.firstChild.textContent=`实时状态 · 更新于 ${hhmm(j.generatedAt)}（北京时间）· 约每 ${j.pollMinutes||15} 分钟刷新`;
}
let userDemo=false;
async function pollLive(){
  if(userDemo) return;
  const j=await fetchJSON(STATUS_URL);
  const fresh=j && j.mode==='live' && Array.isArray(j.bots) && (STATUS_URL!=='status.json' || (Date.now()-Date.parse(j.generatedAt))/1000 < (j.ttlSec||2700));
  if(!fresh){ if(liveOn){ liveOn=false; demoOn=true; btnDemo.classList.add('on'); btnDemo.textContent='▶ 演示模式：开'; clearLiveFlags(); renderRules(false); } return; }   // 过期/缺失 → 回到演示
  if(!liveOn){ liveOn=true; demoOn=false; btnDemo.classList.remove('on'); btnDemo.textContent='● 实时状态'; renderRules(true); }
  applyLive(j);
  if(!dailyLoaded && (j.daily || DAILY_URL!=='daily.json')){ dailyLoaded=true; loadDaily(); }
}
async function loadDaily(){
  const d=await fetchJSON(DAILY_URL); if(!d||!d.bots) return;
  const btn=document.createElement('button'); btn.id='btnDaily'; btn.textContent='📋 日报 '+d.date.slice(5);
  document.querySelector('#topbar .controls')?.prepend(btn);
  const box=document.createElement('div'); box.id='daily'; box.className='hidden';
  const nm=id=>(bots.find(b=>b.def.id===id)?.def.short)||id;
  box.innerHTML=`<button class="x" aria-label="关闭">×</button><h3>团队日报 · ${d.date}</h3>
    <p>${d.activeBots} 位 bot 今天有动作，共完成 ${d.totalDone} 项。</p>
    <h4>战略方向推进（31V Strategic OS）</h4><ul>${Object.entries(d.pillarProgress).map(([k,v])=>`<li>${k}<b>${v} 项</b></li>`).join('')}</ul>
    <h4>各 bot</h4><ul>${d.bots.filter(b=>b.turns>0).map(b=>`<li>${nm(b.id)}<span>${b.pillars.join('、')}</span><b>完成 ${b.done} · ${b.turns} 条</b></li>`).join('')}</ul>`;
  document.body.appendChild(box);
  btn.onclick=()=>box.classList.toggle('hidden'); box.querySelector('.x').onclick=()=>box.classList.add('hidden');
}
let dailyLoaded=false;
function startLive(){
  btnDemo.onclick=()=>{ if(liveOn||!userDemo&&!demoOn){ userDemo=true; liveOn=false; demoOn=true; btnDemo.classList.add('on'); btnDemo.textContent='▶ 演示模式：开'; clearLiveFlags(); renderRules(false); } else if(userDemo){ userDemo=false; pollLive(); } else { demoOn=!demoOn; btnDemo.classList.toggle('on',demoOn); btnDemo.textContent=demoOn?'▶ 演示模式：开':'⏸ 演示模式：关'; } };
  pollLive(); setInterval(pollLive,60000); }
