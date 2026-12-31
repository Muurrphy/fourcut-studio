// Both players are ordinary photo layers. The Y cord has three independent
// handles in 1440 x 1080 photo space. No camera analysis is needed.
window.FourEarphones=(()=>{
 'use strict';
 const W=1440,H=1080,pi=Math.PI,clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const active=new WeakMap(),players=new WeakMap();
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const isPlayer=(pack,id)=>(pack==='millennium'&&id===5)||(pack==='cyber'&&id===7);
 // In the old pink sprite the loose buds share a cell with the player.
 // Use only its chassis in the live composition. The original atlas is intact.
 function pinkBody(sprite){
  if(players.has(sprite))return players.get(sprite);
  const cell=document.createElement('canvas');cell.width=cell.height=420;
  const c=cell.getContext('2d');c.scale(420/358,420/358);c.translate(-389,-885);
  c.beginPath();c.moveTo(447,905);c.lineTo(622,905);
  c.bezierCurveTo(656,905,678,927,681,971);
  c.lineTo(681,1228);c.lineTo(447,1228);c.closePath();c.clip();
  function paint(){
   c.clearRect(389,885,358,358);
   c.imageSmoothingQuality='high';c.drawImage(sprite,418,836,418,418);
  }
  paint();
  sprite.addEventListener('artupdate',paint);
  players.set(sprite,cell);return cell;
 }
 function connect(o){
  if(!isPlayer(o.pack,o.id)||o.wire)return o;
  if(o.pack==='cyber')o.img=pinkBody(o.img);
  o.wire={pins:[null,null,null],side:o.x<W/2?1:-1};
  return o;
 }
 function socket(o){
  const pink=o.pack==='cyber',sx=(pink ? .112 : .142)*o.size*(o.flip?-1:1);
  const sy=(pink?-.414:-.437)*o.size;
  const co=Math.cos(o.angle),si=Math.sin(o.angle);
  const origin=pt(o.x+sx*co-sy*si,o.y+sx*si+sy*co);
  const k=clamp(o.size/310,.72,1.45);
  return {origin,tip:pt(origin.x+si*32*k,origin.y-co*32*k),co,si,k};
 }
 function anchors(o){
  const {pins,side}=o.wire,s=clamp(o.size,265,410);
  const reach=o.size*.33+s*.52;
  // Near the edge let the loose pair lift over the deck instead of jumping
  // straight across it. A placed ear always keeps its own photo coordinates.
  const room=side>0?W-o.x:o.x;
  const t=clamp((room-s*.35)/reach,0,1),direction=side*Math.cos((1-t)*pi);
  const cx=clamp(o.x+direction*reach,s*.35,W-s*.35);
  const cy=clamp(o.y-s*.48-Math.sin(t*pi)*s*.45,95,H-s*.65);
  const left=pins[0]||pt(cx-s*.224,cy-s*.09);
  const right=pins[1]||pt(cx+s*.224,cy+s*.055);
  const worn=pins[0]||pins[1];
  const centre=(left.x+right.x)/2,below=Math.max(left.y,right.y);
  const yDrop=worn?clamp(160+Math.abs(right.x-left.x)*.36,200,388):s*.54;
  const join=pins[2]||pt(clamp(centre+(o.x-centre)*(worn ? .12 : .065),28,W-28),clamp(below+yDrop,60,H-66));
  return [left,right,join];
 }
 const signature=o=>[o.x,o.y,o.size,o.angle,Number(o.flip)].join('/');
 function arc(from,to,t,dy){
  const n=clamp(t,0,1),v=n*n*(3-2*n);
  return pt(from.x+(to.x-from.x)*v,from.y+(to.y-from.y)*v-Math.sin(n*pi)*dy);
 }
 function lead(o,points){
  const port=socket(o),p=port.tip,j=points[2],dx=j.x-p.x,dy=j.y-p.y;
  const r=port.k,sign=Math.tanh(dx/(60*r));
  const lift=clamp(115*r+Math.abs(dx)*.08,55,Math.max(65,p.y*.88));
  const mx=p.x+sign*clamp(Math.abs(dx)*.35,92*r,198*r),my=p.y+dy*.13;
  const turn=pt(mx,my),sweep=Math.min(75*r,Math.abs(dx)*.32+18);
  const bottom=Math.min(H+48,Math.max(p.y,j.y)+clamp(86*r+Math.abs(dx)*.22,80,239));
  const knobs=[
   pt(p.x+port.si*lift,p.y-port.co*lift),pt(mx-sign*sweep,my-lift),turn,
   pt(mx+sign*sweep,my+lift),pt(j.x-sign*Math.min(68,Math.abs(dx)*.18),bottom)
  ];
  const ends=[];
  for(let n=0;n<2;n++){
   const a=points[n],d=n===0?-1:1;
   const tilt=clamp((a.x-j.x)/1500,-.18,.18)+d*.065;
   const exit=pt(a.x-Math.sin(tilt)*52*r,a.y+Math.cos(tilt)*52*r);
   ends.push({exit,tilt});
   const run=j.y-exit.y,across=j.x-exit.x;
   const hang=clamp(Math.abs(across)*.30+40*r,34,190);
   knobs.push(pt(exit.x+d*18*r,exit.y+Math.max(run*.61,hang)),
    pt(exit.x+across*.49,j.y+(run>0?-Math.min(88,run*.16):hang)+Math.max(0,hang-run*.3)*.64));
  }
  return {points,port,ends,knobs};
 }
 // The plugs and earbuds are constrained to the fingers. Only the flexible
 // cable's control points carry momentum, using a damped spring per point.
 function solve(o,live,tug=null){
  const data=o.wire,stamp=signature(o);
  const fixed=data.stamp===stamp?data.fixed:null;
  const now=performance.now();let state=active.get(o);
  if(state&&!live&&state.data===data&&state.stamp===stamp)return state;
  if(!live)return {pose:fixed||lead(o,anchors(o)),running:false};
  if(!state){state={time:now};active.set(o,state)}
  if(!state.running&&state.stamp===stamp&&state.data===data&&state.tug===tug)return state;
  const points=fixed?fixed.points.slice():anchors(o);
  if(reduced.matches)state.flight=null;
  if(state.flight){
   const f=state.flight,t=now-f.time;
   if(t<522){
    points.forEach((dest,i)=>{
     const delay=[0,66,32][i],rise=Math.min(dist(f.from[i],dest)*.19,92);
     points[i]=arc(f.from[i],dest,(t-delay)/448,rise);
    });
   }else state.flight=null;
  }
  const pose=fixed?{...fixed,knobs:fixed.knobs.slice()}:lead(o,points);
  if(tug)deflect(pose,tug);
  let running=!!state.flight;
  if(state.pose&&!reduced.matches){
   const dt=clamp((now-state.time)/1000,.001,.05),steps=Math.ceil(dt*120),h=dt/steps;
   const previous=state.pose.knobs;
   for(let i=0;i<pose.knobs.length;i++){
    const target=pose.knobs[i],q={...previous[i]},speed=state.vel[i];
    for(let n=0;n<steps;n++)for(const axis of ['x','y']){
     speed[axis]+=(500*(target[axis]-q[axis])-26*speed[axis])*h;
     q[axis]+=speed[axis]*h;
    }
    if(dist(target,q)>.32||Math.abs(speed.x)+Math.abs(speed.y)>4){
     running=true;pose.knobs[i]=q;
    }else speed.x=speed.y=0;
   }
  }else state.vel=pose.knobs.map(()=>pt(0,0));
  Object.assign(state,{pose,time:now,data,stamp,running,tug});return state;
 }
 function gradient(c,x1,y1,x2,y2,stops){
  const g=c.createLinearGradient(x1,y1,x2,y2);
  stops.forEach(([p,col])=>g.addColorStop(p,col));return g;
 }
 function rounded(c,x,y,w,h,r,fill){
  c.beginPath();
  if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
  c.fillStyle=fill;c.fill();
 }
 function dot(c,x,y,rx,ry,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.fillStyle=color;c.fill();
 }
 function sleeve(c,w,top,height,tint){
  const resin=gradient(c,-w,0,w,0,[[0,'#888fa4'],[.19,'#e3e4ef'],[.34,'#fff'],[.66,'#eff2f7'],[.92,'#b4bed0'],[1,'#6b7892']]);
  const chrome=gradient(c,-w,0,w,0,[[0,'#475476'],[.15,'#f6fbff'],[.34,'#fff'],[.67,tint],[.9,'#515973'],[1,'#b9b7cd']]);
  rounded(c,-w,top,w*2,height,w*.65,resin);
  rounded(c,-w,top+height*.56,w*2,height*.18,1,chrome);
 }
 function earbud(c,p,r,n,angle,tint){
  c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale((n?1:-1)*r,r);
  // White pearlescent earbuds with a metal grille and an enamel band.
  c.shadowColor='rgba(16,23,49,.36)';c.shadowBlur=4;c.shadowOffsetY=2;
  sleeve(c,7,5,48,tint);
  c.shadowColor='transparent';
  const shell=c.createRadialGradient(-7,-9,1,1,0,26);
  for(const [k,v] of [[0,'white'],[.49,'#f7f8ff'],[.72,'#d6dfec'],[.86,'#9aa7c1'],[1,'#4c566e']])shell.addColorStop(k,v);
  dot(c,-3,1,24.5,22.5,'#5a637a99');
  dot(c,-3,0,23.5,22,shell);
  dot(c,-10,-1,17.5,20.8,'#9ca4b8');
  dot(c,-10,-2,16.6,19.7,'#f8fcff');
  dot(c,-11,-2,13.7,16.3,gradient(c,-20,-16,-4,14,[[0,'#586277'],[.46,'#bac3d0'],[1,'#7e8c9b']]));
  for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){
   const x=col*3.7+Math.abs(row%2)*1.8,y=row*4.2;
   if(x*x/142+y*y/195<1)dot(c,x-11,y-2,1,1.2,'rgba(26,31,48,.74)');
  }
  dot(c,8,-9,3.7,1.9,'#fff');dot(c,11,2,2.1,5,'#50617b');
  dot(c,11,-1,1.05,2.6,'#243243');
  c.restore();
 }
 function before(c,o,live,tug=null){
  const v=solve(o,live,tug);
  const {port,points,ends,knobs:k}=v.pose,j=points[2],r=port.k;
  c.save();c.lineJoin=c.lineCap='round';
  function stroke(trunk,offset,w,col){
   c.beginPath();
   if(trunk){
    c.moveTo(port.tip.x,port.tip.y+offset);
    c.bezierCurveTo(k[0].x,k[0].y+offset,k[1].x,k[1].y+offset,k[2].x,k[2].y+offset);
    c.bezierCurveTo(k[3].x,k[3].y+offset,k[4].x,k[4].y+offset,j.x,j.y+offset);
   }else{
    ends.forEach(({exit},i)=>{
     const a=k[5+i*2],b=k[6+i*2];
     c.moveTo(exit.x,exit.y+offset);
     c.bezierCurveTo(a.x,a.y+offset,b.x,b.y+offset,j.x,j.y+offset);
    });
   }
   c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  for(const trunk of [true,false]){
   const size=(trunk?6.4:5.1)*r;
   stroke(trunk,2.1*r,size+3.6,'rgba(13,21,51,.18)');
   stroke(trunk,.5*r,size+1.9,'rgba(64,75,103,.64)');
   stroke(trunk,0,size,'#dfe5f2');stroke(trunk,-.8*r,size*.59,'#fff');
  }
  c.restore();return v;
 }
 function after(c,o,pose){
  const tint=o.pack==='cyber'?'#ff83cd':'#4dbcf9';
  const {port,points,ends}=pose,r=port.k;
  c.save();c.translate(port.origin.x,port.origin.y);c.rotate(o.angle);c.scale(r,r);
  dot(c,0,0,14,4,'#2a3555bb');
  sleeve(c,6,-34,17,tint);sleeve(c,10,-25,28,tint);c.restore();
  const j=points[2];
  c.save();c.translate(j.x,j.y);c.scale(r,r);sleeve(c,10,-19,39,tint);
  dot(c,-2,-9,3,1.5,'#fff');c.restore();
  for(let i=0;i<2;i++)earbud(c,points[i],r,i,ends[i].tilt,tint);
 }
 function handles(c,{points,port}){
  const r=port.k;
  c.save();c.strokeStyle='#fff';c.lineWidth=2.8;c.shadowColor='#182447';c.shadowBlur=4;
  points.forEach((a,i)=>{
   c.beginPath();c.arc(a.x,a.y,(i===2?29:37)*r,0,2*pi);c.stroke();
  });
  c.restore();
 }
 // Pick the visible curve rather than the bounding box. Only the selected
 // player's cable is active. The small hit corridor works on a phone, too.
 function pickCord(o,p,radius){
  const {port,points,ends,knobs:k}=solve(o,false).pose;
  const j=points[2],spans=[
   [port.tip,k[0],k[1],k[2]],[k[2],k[3],k[4],j],
   [ends[0].exit,k[5],k[6],j],[ends[1].exit,k[7],k[8],j]
  ];
  let best=radius*radius,hit=null;
  spans.forEach(([a,b,c,d],span)=>{
   let x=a.x,y=a.y;
   for(let s=1;s<=16;s++){
    const t=s/16,u=1-t,A=u*u*u,B=3*u*u*t,C=3*u*t*t,D=t*t*t;
    const nx=a.x*A+b.x*B+c.x*C+d.x*D,ny=a.y*A+b.y*B+c.y*C+d.y*D;
    const dx=nx-x,dy=ny-y,alpha=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
    const err=(x+alpha*dx-p.x)**2+(y+alpha*dy-p.y)**2;
    if(err<best){hit={span,t:(s-1+alpha)/16};best=err}
    x=nx;y=ny;
   }
  });
  return hit;
 }
 // Move only the flexible control points. Weight the displacement by the
 // cubic basis at the picked point, with a limit near the rigid connectors.
 function deflect(pose,{span,t,dx,dy}){
  const weight=span===0?1-(1-t)**3:span===1?1-t**3:3*t*(1-t);
  const amount=Math.min(1/Math.max(.36,weight),420/(Math.hypot(dx,dy)||1));
  const first=span<2?0:5+(span-2)*2,count=span<2?5:2;
  for(let i=first;i<first+count;i++){
   const q=pose.knobs[i];
   pose.knobs[i]=pt(q.x+dx*amount,q.y+dy*amount);
  }
 }
 function closest(o,p,radius){
  const {points,port,ends}=solve(o,false).pose;
  let hit=null,best=Infinity;
  points.forEach((target,index)=>{
   const d=index<2?Math.min(dist(target,p),dist(ends[index].exit,p)*1.04):dist(target,p);
   const limit=Math.max(radius,(index===2?25:35)*port.k);
   if(d<limit&&d<best){hit={index,x:target.x,y:target.y};best=d}
  });
  return hit;
 }
 function drag(o,index,x,y){
  const state=active.get(o);
  const pins=(state?.flight||o.wire.fixed)?solve(o,false).pose.points.slice():o.wire.pins.slice();
  if(state?.flight)state.flight=null;
  pins[index]=pt(clamp(x,18,W-18),clamp(y,19,H-(index===2?22:48)));
  o.wire={...o.wire,pins,fixed:null};
 }
 function arrange(o,positions){
  const state=solve(o,true);
  if(!reduced.matches)state.flight={from:state.pose.points,time:performance.now()};
  o.wire={side:o.x<W/2?1:-1,pins:positions?[pt(positions[0],positions[1]),pt(positions[2],positions[3]),null]:[null,null,null]};
  state.running=true;
 }
 function freeze(o){
  if(!o.wire)return o;
  const state=solve(o,false);
  if(!state.running&&!state.tug)return o;
  // Endpoint and control-point arrays are replaced, never mutated by the next tick.
  return {...o,wire:{...o.wire,stamp:signature(o),fixed:state.pose}};
 }
 return {isPlayer,connect,before,after,handles,closest,pickCord,drag,arrange,freeze};
})();
