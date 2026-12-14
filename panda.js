/* 3D panda for the home banner. Drawn live with three.js (MIT, 0.170.0, kept in vendor/three so it loads where outside CDNs are blocked); everything is
   modelled in code, so there is no model file. Until the first frame is ready, and on devices without WebGL 2,
   the still picture panda.webp stays. It waves, blinks and breathes, looks at the pointer, and hops when tapped.
   Drawing the fur is heavy work, so a computer that cannot keep up gets panda-move.webm instead: the same panda,
   recorded as a short looping see-through video (frames: hskPanda.still(second,-1,true) for 0 to 5.2 s, 30 a second). */
const THREE_URL='./vendor/three/three.module.min.js';
const WORDS=['你好!','加油!','出发吧!','你真棒!'];
const art=document.querySelector('.hero-art');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const LOOP=5.2,SLOW='hsk-panda-slow',DAYS=14; // remember a slow computer for two weeks, then try 3D again
const remembered=()=>{try{return Date.now()-(+localStorage.getItem(SLOW)||0)<DAYS*864e5;}catch{return false;}};

/* ---------- Speech bubble (HTML, so the text stays sharp) ---------- */
const bubble=document.createElement('div');bubble.className='panda-bubble';bubble.lang='zh-CN';bubble.textContent=WORDS[0];art?.append(bubble);
let word=0;const speak=i=>{word=i%WORDS.length;bubble.textContent=WORDS[word];if(!calm.matches)bubble.animate([{transform:'scale(.7)',opacity:.2},{transform:'scale(1.06)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:380,easing:'ease-out'});};

/* ---------- Recorded panda for slow computers ---------- */
let filming=false;
const CAN_FILM=navigator.vendor!=='Apple Computer, Inc.'; // Safari shows this kind of video without see-through edges
function film(done){
 if(filming||!CAN_FILM)return;filming=true;
 const v=document.createElement('video');v.className='panda-film';v.muted=v.loop=v.playsInline=true;v.tabIndex=-1;v.setAttribute('aria-hidden','true');v.src='panda-move.webm';
 const go=()=>{if(calm.matches){v.pause();art.classList.remove('is-film');}else v.play().catch(()=>{});};
 let timer=0;const talk=()=>{clearInterval(timer);timer=setInterval(()=>{if(!document.hidden&&!v.paused)speak(word+1);},6000);};
 v.addEventListener('playing',()=>{done?.();done=null;art.classList.add('is-film');}); // until then the still picture or the 3D panda stays
 v.addEventListener('playing',talk,{once:true});
 art.addEventListener('click',()=>{if(art.classList.contains('is-film')){speak(word+1);talk();}});
 new IntersectionObserver(([e])=>{if(e.isIntersecting)go();else v.pause();}).observe(art);
 calm.addEventListener('change',go);art.prepend(v);
}

async function start(){
 const T=await import(THREE_URL);
 const canvas=document.createElement('canvas');canvas.className='panda-canvas';
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio||1,1.5),2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.97;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,50);

 /* ---------- Light ---------- */
 scene.add(new T.HemisphereLight('#ffffff','#dfe6e0',2.4));
 const sun=new T.DirectionalLight('#fffaf0',2.9);sun.position.set(-3.2,5.5,5.5);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=7;sun.shadow.bias=-.002;sun.shadow.normalBias=.06;
 Object.assign(sun.shadow.camera,{left:-3.2,right:3.2,top:3.6,bottom:-3,near:1,far:16});scene.add(sun);
 const rim=new T.DirectionalLight('#c9fff0',2.4);rim.position.set(4,3,-4.5);scene.add(rim);

 /* ---------- Fur: thin see-through layers stacked outwards over each body part ---------- */
 const LAYERS=26;
 const PAINT={
  dark:'vec3 furColor(vec3 p){return DARK;}',
  white:'vec3 furColor(vec3 p){return WHITE;}',
  // eye patches and cheeks
  head:`vec3 furColor(vec3 p){vec2 q=vec2(abs(p.x)-.455,p.y+.02);float a=.6;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
   float eye=length(q/vec2(.25,.33));float front=step(0.,p.z);
   float cheek=length((vec2(abs(p.x),p.y)-vec2(.72,-.33))/vec2(.24,.17));
   vec3 c=mix(WHITE,vec3(1.,.56,.5),(1.-smoothstep(.1,1.2,cheek))*.5*front);
   return mix(DARK,c,max(smoothstep(.93,1.05,eye),1.-front));}`,
  // black shoulders, white belly
  body:'vec3 furColor(vec3 p){return mix(WHITE,DARK,smoothstep(.2,.27,p.y+.1*p.x*p.x));}'
 };
 const COLORS='const vec3 DARK=vec3(.020,.024,.026);const vec3 WHITE=vec3(1.,.985,.96);';
 const HASH='float hash(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}';
 function fur(geometry,kind,{length=.075,density=54}={}){
  const group=new T.Group();
  const skin=new T.MeshStandardMaterial({roughness:1});
  skin.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRoot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRoot=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRoot;${COLORS}${PAINT[kind]}`).replace('#include <color_fragment>','diffuseColor.rgb=furColor(vRoot)*.62;');};
  skin.customProgramCacheKey=()=>'skin-'+kind;
  const core=new T.Mesh(geometry,skin);core.castShadow=core.receiveShadow=true;group.add(core);
  const coat=new T.MeshStandardMaterial({roughness:.95,alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  coat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uLen:{value:length},uDen:{value:density}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRoot;varying float vLayer;uniform float uLen;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vRoot=position;vLayer=float(gl_InstanceID+1)/${LAYERS}.;
     vec3 comb=vec3(sin(position.y*5.+position.z*3.),-1.3,cos(position.x*4.+position.y*2.)*.5);comb-=normal*dot(normal,comb);
     transformed+=normal*uLen*vLayer+comb*uLen*.42*vLayer*vLayer;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRoot;varying float vLayer;uniform float uDen;${COLORS}${HASH}${PAINT[kind]}`)
    .replace('#include <color_fragment>',`
     vec3 g=vRoot*uDen,cell=floor(g);float h=hash(cell);
     vec3 at=vec3(hash(cell+7.1),hash(cell+3.7),hash(cell+11.3))*.5+.25;
     float tip=.45+.55*h;float gap=.64*(1.-vLayer/tip*.85)-length(fract(g)-at);float cover=clamp(gap/max(fwidth(gap)*.8,.02)+.5,0.,1.);if(cover<.08||vLayer>tip)discard;diffuseColor.a=cover;
     diffuseColor.rgb=furColor(vRoot+(h-.5)*.035)*mix(.62,1.14,vLayer)*(.9+.2*h);`)
    .replace('#include <opaque_fragment>',`
     float edge=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);
     outgoingLight+=edge*vLayer*vec3(.10,.13,.12);
     #include <opaque_fragment>`);};
  coat.customProgramCacheKey=()=>'coat-'+kind;
  const hair=new T.InstancedMesh(geometry,coat,LAYERS);hair.receiveShadow=true;hair.frustumCulled=false;group.add(hair);
  return group;
 }
 const ball=(x,y,z,w=56,h=40)=>new T.SphereGeometry(1,w,h).scale(x,y,z);
 const at=(node,x,y,z,parent)=>{node.position.set(x,y,z);parent.add(node);return node;};
 const shiny=(color,roughness=.15)=>new T.MeshPhysicalMaterial({color,roughness,clearcoat:1,clearcoatRoughness:.08});
 const solid=(geometry,material,shadow=true)=>{const m=new T.Mesh(geometry,material);m.castShadow=shadow;m.receiveShadow=shadow;return m;};

 /* ---------- Panda ---------- */
 const panda=new T.Group();scene.add(panda);
 const body=at(new T.Group(),0,-.62,0,panda);body.add(fur(ball(.98,.98,.86),'body'));
 const head=at(new T.Group(),0,.92,.12,panda);head.add(fur(ball(1.18,.99,1),'head'));
 const ears=[-1,1].map(s=>{const ear=at(new T.Group(),s*.86,.72,-.1,head);const f=fur(ball(.37,.37,.22,36,26),'dark',{length:.08});f.position.y=.12;ear.add(f);ear.rotation.z=-s*.5;return ear;});
 at(fur(ball(.37,.26,.2,40,28),'white',{length:.04,density:60}),0,-.29,.9,head);
 const black=shiny('#0b0c0d',.12),white=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
 const eyes=[-1,1].map(s=>{const eye=at(new T.Group(),s*.42,.03,.955,head);eye.rotation.y=s*.3;
  eye.add(solid(ball(.142,.155,.1,32,24),black,false));
  at(solid(ball(.044,.05,.02,16,12),white,false),-.045-s*.012,.06,.088,eye);at(solid(ball(.02,.022,.012,12,10),white,false),.05-s*.012,-.055,.085,eye);
  const glow=solid(new T.TorusGeometry(.088,.012,10,28,Math.PI*.8),new T.MeshBasicMaterial({color:'#6d4a35'}),false);glow.rotation.z=Math.PI*1.1;at(glow,0,0,.078,eye);return eye;});
 const nose=at(solid(ball(.125,.085,.08,28,20),shiny('#141516',.25),false),0,-.16,1.11,head);
 at(solid(ball(.035,.014,.01,12,8),new T.MeshBasicMaterial({color:'#aeb4b2'}),false),-.02,.045,.072,nose);
 // open, smiling mouth
 const smile=new T.Shape();smile.moveTo(-.135,.03);smile.quadraticCurveTo(0,-.035,.135,.03);smile.bezierCurveTo(.12,-.17,-.12,-.17,-.135,.03);
 const mouth=at(solid(new T.ExtrudeGeometry(smile,{depth:.02,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3,curveSegments:20}),new T.MeshStandardMaterial({color:'#4a1518',roughness:.6}),false),0,-.325,1.1,head);mouth.rotation.x=.12;
 at(solid(ball(.068,.04,.02,20,14),new T.MeshStandardMaterial({color:'#f2788a',roughness:.45}),false),0,-.085,.03,mouth);

 // paws with pink pads
 const padMat=new T.MeshStandardMaterial({color:'#eba9a8',roughness:.7});
 const pads=(parent,size,z)=>{const g=new T.Group();at(solid(ball(.17,.14,.05,20,14),padMat,false),0,-.04,0,g);[-.17,-.06,.06,.17].forEach((x,i)=>at(solid(ball(.05,.062,.035,14,10),padMat,false),x,i%3?.17:.11,0,g));g.scale.setScalar(size);at(g,0,0,z,parent);return g;};
 [-1,1].forEach(s=>{const leg=at(new T.Group(),s*.72,-1.28,.52,panda);leg.rotation.set(-.08,s*.3,s*-.12);leg.add(fur(ball(.42,.44,.52,44,32),'dark'));pads(leg,1.12,.575);});
 const limb=(r,len)=>new T.CapsuleGeometry(r,len,14,36,1).translate(0,len/2,0);
 // raised arm: upper arm, then a forearm that waves from the elbow
 const armUp=at(new T.Group(),.82,-.2,.12,panda);armUp.add(fur(limb(.25,.46),'dark'));
 const fore=at(new T.Group(),0,.48,0,armUp);fore.add(fur(limb(.255,.42),'dark'));
 const palm=pads(fore,.95,.315);palm.position.y=.47;
 const armBook=at(new T.Group(),-.78,-.22,.2,panda);armBook.rotation.set(1.28,0,.32);armBook.add(fur(limb(.255,.62),'dark'));

 /* ---------- Scarf and book ---------- */
 const wool=new T.MeshStandardMaterial({color:'#0a8a60',roughness:.85});
 const scarf=at(solid(new T.TorusGeometry(.73,.145,22,64),wool),0,.08,.08,panda);scarf.rotation.x=Math.PI/2+.12;scarf.scale.set(1.06,1,1);
 const box=(w,h,d,r)=>{const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:4,curveSegments:10}).translate(0,0,-d/2);};
 const tail=at(new T.Group(),.34,-.02,.82,panda);tail.add(solid(ball(.17,.15,.13,24,18),wool));
 const strip=solid(box(.27,.5,.06,.05),wool);at(strip,.04,-.28,.05,tail);strip.rotation.set(-.12,0,.12);

 const label=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
 const book=at(new T.Group(),-.62,-.62,1.16,panda);book.rotation.set(-.16,.26,.13);
 const cover=new T.MeshPhysicalMaterial({color:'#ffac14',roughness:.42,clearcoat:.5,clearcoatRoughness:.3});
 at(solid(box(.86,1.1,.03,.06),cover),0,0,.08,book);at(solid(box(.86,1.1,.03,.06),cover),0,0,-.08,book);
 at(solid(box(.79,1.02,.1,.02),new T.MeshStandardMaterial({color:'#fffaf0',roughness:.9})),.02,0,0,book);
 at(solid(box(.04,1.1,.17,.02),cover),-.42,0,0,book);
 const title=new T.Mesh(new T.PlaneGeometry(.72,.96),new T.MeshStandardMaterial({transparent:true,roughness:.6,map:label(576,768,(g,w)=>{
  g.fillStyle='#fffdf6';g.beginPath();g.roundRect(48,90,w-96,250,44);g.fill();g.fillStyle='#087a55';g.textAlign='center';g.textBaseline='middle';g.font='900 168px Arial,sans-serif';g.fillText('HSK',w/2,222);
  g.fillStyle='#fffdf6';g.font='700 92px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';g.fillText('汉语',w/2,470);g.globalAlpha=.75;g.beginPath();g.roundRect(w/2-120,580,240,18,9);g.fill();})}));at(title,0,0,.119,book);
 // paw resting on the edge of the book
 const grip=at(fur(ball(.23,.25,.2,36,26),'dark',{length:.07}),-1,-.66,1.2,panda);

 /* ---------- Stand, floor shadow and floating pieces ---------- */
 const stand=new T.Group();scene.add(stand);
 const round=(r,h,b)=>{const p=[new T.Vector2(0,0)];for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;p.push(new T.Vector2(r-b+Math.sin(a)*b,-b+Math.cos(a)*b));}p.push(new T.Vector2(r,-h));return new T.LatheGeometry(p.map(v=>v).reverse(),96);};
 const disc=solid(round(1.8,.2,.07),new T.MeshStandardMaterial({color:'#ffffff',roughness:.55,side:T.DoubleSide}));disc.castShadow=false;at(disc,0,-1.72,.15,stand);
 const base=solid(round(2,.14,.05),new T.MeshStandardMaterial({color:'#12956a',roughness:.5,side:T.DoubleSide}));base.castShadow=false;at(base,0,-1.9,.15,stand);
 const glowMap=label(256,256,(g)=>{const r=g.createRadialGradient(128,128,10,128,128,126);r.addColorStop(0,'rgba(8,50,36,.55)');r.addColorStop(.55,'rgba(8,50,36,.24)');r.addColorStop(1,'rgba(8,50,36,0)');g.fillStyle=r;g.fillRect(0,0,256,256);});
 const contact=new T.Mesh(new T.PlaneGeometry(3.5,2.7),new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;at(contact,0,-1.712,.25,scene);
 const tile=(ch,color,x,y,z,size,speed)=>{const g=at(new T.Group(),x,y,z,scene);g.add(solid(box(size,size,size*.22,size*.24),new T.MeshPhysicalMaterial({color,roughness:.28,clearcoat:.8,clearcoatRoughness:.2}),false));
  const face=new T.Mesh(new T.PlaneGeometry(size*.92,size*.92),new T.MeshBasicMaterial({transparent:true,toneMapped:false,map:label(256,256,c=>{c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='700 168px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';c.fillText(ch,128,136);})}));at(face,0,0,size*.11+.024,g);return {g,y,speed};};
 const floats=[tile('学','#f2a81d',2.02,1.62,-.5,.5,1.1),tile('习','#e2574c',-2.06,-.34,-.3,.42,1.35),tile('文','#12956a',2.1,-.62,.2,.38,.9)];
 art.prepend(canvas);

 /* ---------- Motion ---------- */
 const look={x:0,y:0},aim={x:0,y:0};let hop=-1,t=0,last=0,frame=0,seen=true,nextWord=7;
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 let loop=false;const W=Math.PI*2/LOOP,sw=(f,p=0)=>Math.sin(t*(loop?Math.max(1,Math.round(f/W))*W:f)+p); // while recording, every sway fits the loop
 function pose(){
  const breath=sw(1.9);
  body.scale.set(1+breath*.008,1+breath*.014,1+breath*.014);
  // wave for 2.6 s, rest, repeat
  const c=t%LOOP,on=ease(c/.45)*(1-ease((c-2.7)/.5));
  armUp.rotation.set(.22,0,-1.02+on*.16+breath*.015);
  fore.rotation.set(.04,0,.62+on*(.22+Math.sin(c*9.5)*.36));
  look.x+=(aim.x-look.x)*.07;look.y+=(aim.y-look.y)*.07;
  head.rotation.set(look.y*.2+breath*.012,look.x*.42+sw(.6)*.045,sw(.95)*.045-on*.07);
  head.position.y=.92+breath*.018;
  ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=-s*.5+s*Math.max(0,sw(2.3,i*1.7)-.93)*2.2;});
  const b=t%(loop?LOOP:3.9),shut=Math.min(1,Math.abs(b-3.6)/.085);eyes.forEach(e=>{e.scale.y=Math.max(.08,shut);});
  panda.rotation.z=sw(.95)*.014;
  tail.rotation.z=sw(1.9)*.05;
  let lift=0,squash=0,spin=0;
  if(hop>=0){const h=hop/1.15;if(h>=1)hop=-1;else{const air=Math.min(1,Math.max(0,(h-.14)/.62));lift=Math.sin(air*Math.PI)*.42;squash=h<.14?Math.sin(h/.14*Math.PI)*.1:h>.76?Math.sin((h-.76)/.24*Math.PI)*.1:-.04*Math.sin(air*Math.PI);spin=ease(air)*Math.PI*2;}}
  panda.position.y=lift-squash*1.7;panda.scale.set(1+squash*.6,1-squash,1+squash*.6);panda.rotation.y=-.06+spin+look.x*.07;
  contact.material.opacity=1-lift*.9;
  floats.forEach((f,i)=>{f.g.position.y=f.y+sw(f.speed,i*2)*.11;f.g.rotation.set(sw(.8,i)*.16,sw(.7,i*2.1)*.42-(f.g.position.x>0?.22:-.22),sw(.6,i)*.1);});
 }
 // The canvas reaches a little above and below .hero-art (see styles.css) so a hop is not cut off.
 function size(){const w=art.clientWidth,h=art.clientHeight;if(!w||!h)return;const top=-canvas.offsetTop,H=canvas.clientHeight;renderer.setSize(w,H,false);camera.setViewOffset(w,h,0,-top,w,H);camera.aspect=w/h;
  const fit=Math.max(5.15/2,4.9/2/camera.aspect);camera.position.set(0,1.05,fit/Math.tan(camera.fov*Math.PI/360));camera.lookAt(0,-.06,0);camera.updateProjectionMatrix();}
 const render=()=>renderer.render(scene,camera);
 // Count frames in 1.5 s windows. Two slow windows in a row: draw fewer pixels first, then switch to the recording.
 let from=0,count=0,bad=0,light=false,over=false;
 function watch(now){
  if(!from){from=now;count=0;return;}
  count++;const span=now-from;if(span<1500)return;
  const fps=count*1000/span;from=now;count=0;
  bad=fps<(light?26:45)?bad+1:0;if(bad<2)return;bad=0;
  if(!light&&fps>=12){light=true;renderer.setPixelRatio(1.25);size();return;}
  try{localStorage.setItem(SLOW,Date.now());}catch{}
  film(()=>{over=true;cancelAnimationFrame(frame);art.classList.remove('is-3d');canvas.remove();renderer.dispose();renderer.forceContextLoss();});
 }
 function tick(now){frame=0;watch(now);const dt=Math.min(.05,(now-last)/1000||0);last=now;t+=dt;if(hop>=0)hop+=dt;if(t>nextWord){nextWord=t+6;speak(word+1);}pose();render();run();}
 function run(){if(!frame&&!over&&seen&&!document.hidden&&!calm.matches)frame=requestAnimationFrame(tick);}
 const still=()=>{t=1.12;pose();render();};
 new ResizeObserver(()=>{if(over)return;size();if(calm.matches)still();else{pose();render();}}).observe(art);
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;last=performance.now();from=0;run();}).observe(art);
 document.addEventListener('visibilitychange',()=>{last=performance.now();from=0;run();});
 calm.addEventListener('change',()=>{if(over)return;if(calm.matches)still();last=performance.now();from=0;run();});
 addEventListener('pointermove',e=>{if(!seen)return;const r=art.getBoundingClientRect();aim.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(innerWidth*.45)));aim.y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height*.4)/(innerHeight*.6)));},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{aim.x=aim.y=0;});
 canvas.addEventListener('click',()=>{if(calm.matches||hop>=0)return;hop=0;nextWord=t+6;speak(word+1);});
 canvas.addEventListener('webglcontextlost',()=>{art.classList.remove('is-3d');seen=false;});
 size();still();art.classList.add('is-3d');run();
 window.hskPanda={still(at,jump=-1,looped=false){t=at;hop=jump;loop=looped;pose();render();loop=false;return canvas;}}; // used to make panda.webp and panda-move.webm
}
// No graphics chip (the browser would draw 3D on the processor): go straight to the recording.
const able=()=>{const g=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});g?.getExtension('WEBGL_lose_context')?.loseContext();return !!g;};
if(art&&(remembered()||!able()))film();
else if(art)start().catch(e=>console.warn('[panda] 3D is off:',e));
