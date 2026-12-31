/* Physical sets around the single, shared viewfinder. No camera data is read here. */
(()=>{
'use strict';
const el=id=>document.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,f)=>a+(b-a)*f;
const tau=Math.PI*2;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const surface=(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
};
function randomStream(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const dyes={
 mono:['100308','27030a','450612','701021','971528','bd2536','e04649','ff8770'],
 rain:['050817','0e122a','16224c','233468','47569c','8385d5','969fff','e6efff']
};
function palette(room){
 const rgb=dyes[room].map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)));
 return Array.from({length:256},(_,i)=>{
  const j=i*(rgb.length-1)/255,a=Math.min(rgb.length-2,Math.floor(j));
  return rgb[a].map((v,n)=>mix(v,rgb[a+1][n],j-a));
 });
}
// Sample the weave once. During a pull only the silhouette and warp change.
function weave(room){
 const c=surface(896,768),w=c.width,h=c.height;
 const g=c.getContext('2d'),img=g.createImageData(w,h),d=img.data;
 const rng=randomStream(3122),map=palette(room);
 const isGlass=room==='rain';
 const warp=new Float32Array(w),fold=new Float32Array(w);
 for(let x=0;x<w;x++){
  const u=x/w;
  warp[x]=Math.sin(tau*(u*2.56+.35))*.10+Math.sin(tau*u*4.7)*.037;
  fold[x]=(u*7.23+warp[x]+.07)*tau;
 }
 let ptr=0;
 for(let y=0;y<h;y++){
  const v=y/h,dy=v-.54;
  const pool=.83+.16*Math.cos((v-.34)*5.5)-.11*Math.exp(-v*12);
  const tilt=Math.sin(3.6*v-1.17);
  for(let x=0;x<w;x++){
   const u=x/w;
   let l,glint=0;
   if(isGlass){
    const cut=(x%19)/19;
    const streak=.12*Math.exp(-Math.abs((u+v*.33)-.39)*8);
    l=.25+streak+.12*Math.sin(cut*tau-.9)+.26*(cut<.10)+.12*(1-v);
    glint=7*(rng()-.5);
   }else{
    const phase=fold[x]+warp[x]*tilt*3.3+dy*dy*(u-.38)*4;
    const main=Math.cos(phase),lip=Math.cos(phase*2-.72);
    const valley=Math.max(0,-main),crest=Math.max(0,Math.sin(phase+.97));
    const edge=crest*crest*crest;
    const pleat=.55+.247*main-.06*lip-.16*valley*valley+.078*edge;
    l=pleat*pool+.037*Math.sin(u*tau*3.2-v*1.3);
    l+=.043*Math.sin(phase*3+.34)*(.6+.4*main)+.012*Math.sin(phase*6);
    l+=.16*edge*edge*(.34+.66*Math.cos(dy*5.4)**2);
    l*=.83+.17*Math.sin(u*2.81+.1);l+=.048*edge;
    glint=(rng()-.5)*15*(.34+l);
   }
   const p=map[Math.round(clamp(l)*255)];
   d[ptr++]=p[0]+glint;d[ptr++]=p[1]+glint;d[ptr++]=p[2]+glint;d[ptr++]=255;
  }
 }
 g.putImageData(img,0,0);
 return c;
}
function makeCurtain(track){
 const fabric=el('roomFabric'),g=fabric.getContext('2d');
 const edges=[...track.querySelectorAll('.fabricEdge')],cords=[...track.querySelectorAll('.pullCord')];
 const boltCache=new Map();
 let w=0,h=0,ratio=1,room,bolt,amount=1,slide=0,closedWidth,scale;
 const glass=()=>room==='rain';
 function measure(){
  const width=track.clientWidth,height=track.clientHeight;
  if(!width||!height)return false;
  const dpr=Math.min(window.devicePixelRatio||1,1.85,Math.sqrt(3900000/(width*height)));
  if(width===w&&height===h&&dpr===ratio)return false;
  w=width;h=height;ratio=dpr;scale=clamp(w/1300,.54,1.35);
  closedWidth=w*.5+1.5;
  fabric.width=Math.round(w*ratio);fabric.height=Math.round(h*ratio);
  return true;
 }
 function edge(t,side){
  const p=amount;
  if(glass())return mix(closedWidth,clamp(w*.042,15,79),p);
  // The pile hangs down under its own weight. No gathered waist or tieback.
  const sideWidth=clamp(w*(w<=700 ? .043 : .052),14,118);
  const line=sideWidth*(1+.092*t)+scale*(1.15*Math.cos(6*t+side)+.52*Math.sin(t*15+side*.68));
  const lag=slide*w*.042*(t-.42);
  return clamp(mix(closedWidth,line,p)+lag,10,closedWidth+2);
 }
 function outline(s,inset=0){
  g.beginPath();g.moveTo(edge(0,s)-inset,0);
  for(let i=1;i<=104;i++)g.lineTo(edge(i/104,s)-inset,h*i/104);
 }
 function trim(s){
  g.lineCap='round';
  if(glass()){
   const x=edge(0,s),a=g.createLinearGradient(x-10,0,x,0);
   ['#050913','#657dc1','#141933','#373654','#bdbfec','#282743','#090a18'].forEach((c,i)=>a.addColorStop(i/6,c));
   g.fillStyle=a;g.fillRect(x-10,0,10,h);
   const bar=g.createLinearGradient(0,0,0,h);
   bar.addColorStop(0,'#def2ffbf');bar.addColorStop(.19,s>0?'#ff5194c9':'#6da1ffb8');bar.addColorStop(1,'#39367f28');
   g.fillStyle=bar;g.fillRect(x-13,0,1,h);
   return;
  }
  // Folded selvedge in the same velvet. Nothing metallic crosses the fabric.
  outline(s,1.75*scale);g.strokeStyle='#1d030abb';g.lineWidth=3.6*scale;g.stroke();
  outline(s,4.8*scale);g.strokeStyle='#b02a3c69';g.lineWidth=1.3*scale;g.stroke();
 }
 function wing(n,moving){
  const s=n===0?1:-1;
  g.save();if(n)g.translate(w,0);g.scale(s,1);
  outline(s);
  g.shadowColor=glass()?'#000e':'#0d0003d6';g.shadowBlur=21*scale*ratio;g.shadowOffsetX=s*7*scale*ratio;
  g.lineWidth=3;g.strokeStyle='#09050988';g.stroke();
  g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetX=0;
  if(glass()){
   const width=edge(0,s);
   g.drawImage(bolt,0,0,Math.min(bolt.width,width*1.45),bolt.height,0,0,width,h);
  }else{
   // Draw in device-pixel rows to keep the contour continuous at fractional zoom.
   const lines=fabric.height,step=moving?Math.max(2,Math.round(ratio*2)):1;
   for(let k=0;k<lines;k+=step){
    const j=Math.min(lines,k+step),t=(k+j)/(2*lines);
    const width=edge(t,s);
    const srcH=(j-k)/lines*bolt.height;
    g.drawImage(bolt,0,k/lines*bolt.height,bolt.width,srcH,0,k/lines*h,width,(j-k)/lines*h+.36/ratio);
   }
   const soft=g.createLinearGradient(0,0,0,h);
   soft.addColorStop(0,'#19071788');soft.addColorStop(.08,'#14000b08');
   soft.addColorStop(.84,'#14000b00');soft.addColorStop(1,'#1b06113d');
   g.save();outline(s);g.lineTo(0,h);g.lineTo(0,0);g.closePath();g.fillStyle=soft;g.fill();g.restore();
  }
  trim(s);g.restore();
  const pts=[(n?w:0)+'px 0'];
  for(let i=0;i<=44;i++){
   const t=i/44,at=edge(t,s);
   pts.push((n?w-at:at).toFixed(1)+'px '+(t*100).toFixed(2)+'%');
  }
  pts.push((n?w:0)+'px 100%');
  edges[n].style.clipPath='polygon('+pts.join(',')+')';
  const at=Math.max(19,edge(.544,s)-(1-amount)*Math.min(44,w*.084)-(glass()?4:0));
  cords[n].style.left=(n?w-at:at)+'px';cords[n].style.top=(h*.544)+'px';
 }
 function draw(p=amount,speed=0,moving=false){
  amount=clamp(p);slide=speed;
  if(!bolt||!w||!h)return;
  g.setTransform(fabric.width/w,0,0,fabric.height/h,0,0);
  g.clearRect(0,0,w,h);
  wing(0,moving);wing(1,moving);
 }
 function resize(){if(measure())draw()}
 if(window.ResizeObserver)new ResizeObserver(resize).observe(track);
 else window.addEventListener('resize',resize);
 return {draw,resize,get width(){return w},get fraction(){return amount},
  switchTo(next){
   room=next;
   if(!boltCache.has(room))boltCache.set(room,weave(room));
   bolt=boltCache.get(room);
   measure();draw(1);
  }
 };
}

// Rain and the clock belong to the exterior set, away from the viewfinder.
function nightSet(){
 const clock=el('nightClock'),rain=el('rainWindow');
 const outside=rain.getContext('2d');
 const drops=[],rng=randomStream(406);
 for(let i=0;i<134;i++)drops.push({
  x:rng(),y:rng(),speed: .19+rng()*.47,run:6+rng()*39,layer:rng(),offset:rng()*43
 });
 let inRoom=false,covered=false,running=false,w=0,h=0;
 let last=0,frame=0,clockTimer=0;
 function minute(){
  const now=new Date();
  const digits=now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
  if(clock.textContent!==digits)clock.textContent=digits;
  clearTimeout(clockTimer);
  if(running)clockTimer=setTimeout(minute,60200-(now.getSeconds()*1000+now.getMilliseconds()));
 }
 function rainAt(ms){
  if(!w||!h)return;
  const g=outside;
  g.clearRect(0,0,w,h);g.lineCap='round';
  for(const r of drops){
   const p=(r.y+ms*r.speed*.001)%1;
   const x=w*r.x-(p-.5)*27+9*Math.sin(r.offset);
   const y=p*(h+2*r.run)-r.run;
   g.strokeStyle=r.layer>.86?'rgba(232,235,255,.51)':'rgba(180,198,255,.19)';
   g.lineWidth=r.layer>.83 ? .94 : .55;
   g.beginPath();g.moveTo(x+1.35*r.run*27/h,y-r.run);g.lineTo(x,y);g.stroke();
   if(r.layer<.16){
    const t=ms*.000018*r.speed;
    const dx=w*r.x,dy=((r.y+t+Math.max(0,Math.sin(t*129+r.offset))*.015)%1)*h;
    g.strokeStyle='rgba(6,20,30,.49)';g.lineWidth=2.9;
    g.beginPath();g.moveTo(dx+.8,dy-12);g.lineTo(dx,dy);g.stroke();
    g.fillStyle='#d8e9ffc7';g.beginPath();g.arc(dx,dy,.95,0,tau);g.fill();
   }
  }
 }
 function drift(now){
  if(!running||reduce.matches)return;
  if(now-last>=50){rainAt(now);last=now}
  frame=requestAnimationFrame(drift);
 }
 function measure(){
  if(!running)return;
  const a=rain.clientWidth,b=rain.clientHeight;
  if(a&&b&&(a!==w||b!==h)){
   w=a;h=b;const r=Math.min(1.5,devicePixelRatio||1);
   rain.width=Math.round(w*r);rain.height=Math.round(h*r);outside.setTransform(r,0,0,r,0,0);rainAt(performance.now());
  }
 }
 function update(){
  const active=inRoom&&!covered&&!document.hidden&&!el('desk').hidden&&!document.body.classList.contains('bigView');
  if(active===running){if(active)measure();return}
  running=active;cancelAnimationFrame(frame);clearTimeout(clockTimer);
  if(!running)return;
  minute();measure();rainAt(performance.now());
  if(!reduce.matches)frame=requestAnimationFrame(drift);
 }
 if(window.ResizeObserver){
  const observer=new ResizeObserver(measure);observer.observe(rain);
 }else window.addEventListener('resize',measure);
 if(window.MutationObserver){
  const observer=new MutationObserver(update);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  observer.observe(el('desk'),{attributes:true,attributeFilter:['hidden']});
 }
 document.addEventListener('visibilitychange',update);
 reduce.addEventListener?.('change',()=>{cancelAnimationFrame(frame);if(running&&!reduce.matches)frame=requestAnimationFrame(drift)});
 return {
  enter(active,hidden){
   inRoom=active;covered=hidden;update();
  }
 };
}

window.createRoomDrapes=function createRoomDrapes(options){
 const rig=el('curtainRig'),track=el('curtainTrack'),desk=el('desk'),header=document.querySelector('header.shell');
 const pulls=[...track.querySelectorAll('[data-pull]')],handles=[...track.querySelectorAll('button[data-pull]')];
 const toggle=el('drawCurtains'),part=el('partCurtains'),card=track.querySelector('.velvetCard');
 const close=el('curtainCamOff'),cameraNote=el('behindCurtains');
 const curtain=makeCurtain(track),night=nightSet();
 let room=options.room,pointer=null,covered=false,busy=false,camera=false,raf=0,target=1;
 function labels(){
  const glass=room==='rain',thing=glass?'玻璃门':'帘子';
  const verb=(target?'拉上':'拉开')+thing;
  toggle.querySelector('span').textContent=verb;
  toggle.title=glass?'拖动玻璃门把手也可以开合':'可以直接拖动丝绒边缘';
  toggle.setAttribute('aria-label',verb);
  toggle.setAttribute('aria-expanded',String(!covered));
  part.querySelector('span').textContent='拉开'+thing;
  for(const [i,h] of handles.entries()){
   h.hidden=!glass;h.title='拖动或点击把手开合玻璃门';
   h.setAttribute('aria-label',(i?'右侧':'左侧')+'把手，'+verb);
   h.setAttribute('aria-expanded',String(!covered));
  }
  card.hidden=!!target||!!pointer||!!raf;
  cameraNote.hidden=!camera;
 }
 function cover(on){
  if(on===covered)return;
  covered=on;
  if(on&&el('extraMenu').open)el('extraMenu').open=false;
  desk.inert=on;header.inert=on;
  document.querySelector('#studio footer').inert=on;
  document.body.classList.toggle('roomCovered',on);
  night.enter(room==='rain',on);
 }
 function settle(next,focus=false){
  target=next;
  cancelAnimationFrame(raf);
  const start=curtain.fraction;
  const finish=()=>{
   raf=0;
   document.body.classList.toggle('roomSealed',!next);
   cover(!next);curtain.draw(next);labels();
   if(focus)(next?toggle:part).focus({preventScroll:true});
  };
  if(reduce.matches||Math.abs(next-start)<.008){finish();return}
  if(!next){
   if(window.scrollY>20)window.scrollTo({top:0,behavior:'instant'});
   cover(true);
  }
  else document.body.classList.remove('roomSealed');
  const duration=260+Math.abs(next-start)*(room==='rain'?305:445),t0=performance.now();
  function step(now){
   const t=clamp((now-t0)/duration);
   if(t>=1){finish();return}
   const p=t*t*(3-2*t);
   const tug=(next-start)*Math.sin(t*Math.PI);
   curtain.draw(mix(start,next,p),tug,true);
   raf=requestAnimationFrame(step);
  }
  raf=requestAnimationFrame(step);labels();
 }
 function start(e){
  if(e.button!==0||!e.isPrimary||busy||pointer||!options.canPull())return;
  const grip=e.currentTarget;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  cancelAnimationFrame(raf);raf=0;
  pointer={id:e.pointerId,x:e.clientX,dir:grip.dataset.pull==='left'?1:-1,
   y:e.clientY,before:target,p:curtain.fraction,drag:false,last:e.clientX,ms:e.timeStamp,v:0};
  track.classList.add('pulling');card.hidden=true;
 }
 function move(e){
  const p=pointer;if(!p||p.id!==e.pointerId)return;
  const dx=(e.clientX-p.x)*p.dir;
  if(!p.drag&&Math.abs(dx)<4)return;
  if(!p.drag){p.drag=true;cover(true);document.body.classList.remove('roomSealed')}
  const dt=Math.max(7,e.timeStamp-p.ms);
  p.v=mix(p.v,(e.clientX-p.last)*p.dir/dt,.63);p.ms=e.timeStamp;p.last=e.clientX;
  curtain.draw(p.p-dx/Math.max(1,curtain.width*.46),clamp(-p.v,-1,1)*.44,true);
 }
 function end(e,cancel=false){
  const p=pointer;if(!p||p.id!==e.pointerId)return;
  pointer=null;track.classList.remove('pulling');
  const flick=e.timeStamp-p.ms<90&&Math.abs(p.v)>.34;
  let next=p.before;
  if(!cancel){
   if(p.drag)next=Number(flick?p.v<0:curtain.fraction>.5);
   else if(Math.abs(e.clientY-p.y)<12)next=1-p.before;
  }
  settle(next);
 }
 for(const h of pulls){
  h.addEventListener('pointerdown',start);h.addEventListener('pointermove',move);
  h.addEventListener('pointerup',e=>end(e));
  h.addEventListener('pointercancel',e=>end(e,true));h.addEventListener('lostpointercapture',e=>end(e,true));
  h.addEventListener('dragstart',e=>e.preventDefault());
  h.addEventListener('click',e=>{if(e.detail===0&&!busy&&!pointer&&options.canPull())settle(1-target,true)});
 }
 toggle.onclick=()=>{
  if(busy||pointer||!options.canPull())return;
  settle(1-target,true);
 };
 part.onclick=()=>settle(1,true);
 close.onclick=()=>{options.closeCamera();part.focus({preventScroll:true})};
 function setRoom(key){
  cancelAnimationFrame(raf);raf=0;room=key;target=1;
  document.body.classList.remove('roomSealed');
  cover(false);
  rig.hidden=key!=='mono'&&key!=='rain';
  if(!rig.hidden)curtain.switchTo(key);
  labels();night.enter(key==='rain',false);
 }
 setRoom(room);
 return {
  setRoom,get covered(){return covered},get dragging(){return !!pointer},
  open(){if(!pointer)settle(1,true)},
  sync(state){
   if(state.busy===busy&&camera===state.camera)return;
   busy=state.busy;camera=state.camera;
   rig.classList.toggle('locked',busy);
   for(const b of [toggle,...handles])b.disabled=busy;
   labels();
  }
 };
};
})();
