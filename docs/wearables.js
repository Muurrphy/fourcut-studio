// Camera-facing versions of objects normally photographed as still lifes.
// Normalized square canvases keep brush paths, flip and scaling in one space.
window.FourWearables=(()=>{
 'use strict';
 const hair='hairfront',headsets='headsetfront';
 const sources={
  'ribbon:2':[hair,6,48,621,566],
  'holiday:1':[hair,629,79,1251,555],
  'punk:0':[hair,3,728,621,1103],
  'millennium:6':[hair,629,694,1251,1167],
  'millennium:1':[headsets,17,31,622,586],
  'academy:1':[headsets,628,32,1224,591],
  'cyber:1':[headsets,17,622,623,1185],
  'backstage:5':[headsets,630,622,1225,1233]
 };
 function surface(side){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
  const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
  return c;
 }
 function front([sheet,x,y,right,bottom]){
  const c=surface(600),w=right-x,h=bottom-y,scale=580/Math.max(w,h);
  const sx=sheet.naturalWidth/1254,sy=sheet.naturalHeight/1254;
  c.drawImage(sheet,x*sx,y*sy,w*sx,h*sy,300-w*scale/2,300-h*scale/2,w*scale,h*scale);
  return c.canvas;
 }
 function pink(rose){
  const c=surface(880),sx=rose.naturalWidth/2172,sy=rose.naturalHeight/724;
  c.drawImage(rose,65*sx,90*sy,2042*sx,558*sy,13,311,854,258);
  return c.canvas;
 }
 // Draw just the metal and the highlight. Nothing is filled across the eyes.
 function round(){
  const c=surface(600);c.lineCap='round';c.lineJoin='round';
  for(const [color,width] of [['#fff',32],['#19171c',15]]){
   c.beginPath();
   for(const x of [163,437]){c.moveTo(x+110,300);c.arc(x,300,110,0,Math.PI*2)}
   c.moveTo(273,295);c.quadraticCurveTo(300,272,327,295);
   c.moveTo(56,272);c.lineTo(29,268);c.moveTo(544,272);c.lineTo(571,268);
   c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  return c.canvas;
 }
 function stars(){
  const c=surface(720);c.lineCap=c.lineJoin='round';
  const gold=c.createLinearGradient(0,206,0,517);
  for(const [stop,color] of [[0,'#af681d'],[.18,'#fff2a3'],[.29,'#d89736'],[.52,'#fff2ac'],[.69,'#c78014'],[.87,'#ffdf72'],[1,'#ab611e']])gold.addColorStop(stop,color);
  c.beginPath();c.moveTo(310,369);c.bezierCurveTo(343,331,377,331,410,369);
  for(const [color,w] of [['#80411a',22],[gold,16],['#ffefb5',5]]){
   c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  let seed=953;
  const noise=()=>((seed=(seed*48271)%2147483647)/2147483647);
  for(const cx of [194,526]){
   const vertices=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5-Math.PI/2,r=i%2?87:161;
    return [cx+r*Math.cos(a),374+r*Math.sin(a)];
   });
   c.beginPath();for(const [x,y] of vertices)c.lineTo(x,y);c.closePath();
   for(const [color,w] of [['#904916',42],['#ffea8b',38],['#ad631b',33],[gold,29]]){
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
   }
   c.save();c.globalCompositeOperation='source-atop';
   for(let i=0;i<10;i++){
    const [x,y]=vertices[i],[rx,ry]=vertices[(i+1)%10];
    for(let j=0;j<80;j++){
     const t=noise(),dx=(noise()-.5)*28,dy=(noise()-.5)*28;
     c.fillStyle=['#fffced','#ffd975','#ffeb92','#944706','#fff9d7'][j%5];
     c.beginPath();c.arc(x+t*(rx-x)+dx,y+t*(ry-y)+dy,noise()*2.6+.6,0,2*Math.PI);c.fill();
    }
   }
   c.restore();
  }
  return c.canvas;
 }
 function sheetFor(group,id){
  const key=group+':'+id;
  return key==='millennium:7'?'rosefront':sources[key]?.[0];
 }
 function sprite(group,id,sheet){
  const k=group+':'+id;
  if(k==='millennium:7')return pink(sheet);
  if(k==='lineart:2')return round();
  if(k==='holiday:7')return stars();
  return sources[k]?front([sheet,...sources[k].slice(1)]):null;
 }
 // Half-width and half-height in local sticker coordinates, plus an optional
 // vertical offset. Use the same footprint for selection, handles and hand rail.
 const glasses={
  'millennium:7':[.49,.151],'diva:4':[.495,.197],'implant:5':[.496,.214],
  'lineart:2':[.49,.222],'holiday:7':[.5,.235],
  'cyber:0':[.5,.206,.052],'punk:1':[.5,.219,.026]
 };
 const bounds={
  ...glasses,'ribbon:2':[.5,.419],'holiday:1':[.5,.39],'punk:0':[.5,.31],
  'millennium:6':[.5,.38],'millennium:1':[.5,.46],'academy:1':[.5,.46],
  'cyber:1':[.5,.465],'backstage:3':[.5,.27],'millennium:4':[.489,.343],
  'kpop:0':[.271,.495],'kpop:2':[.495,.313],'kpop:3':[.495,.39],
  'kpop:4':[.49,.36],'kpop:5':[.495,.221],'seoulhigh:3':[.355,.495],
  'seoulhigh:5':[.495,.4],'seoulhigh:8':[.495,.376],
  'varsityday:1':[.496,.316],'varsityday:3':[.496,.346],'varsityday:5':[.322,.496],
  'varsityday:6':[.496,.353],'gaozhong:1':[.495,.235],'gaozhong:2':[.495,.43],
  'gaozhong:4':[.495,.29],'gaozhong:5':[.29,.495],'gaozhong:8':[.395,.495]
 };
 function box(o){
  const [w,h,y=0]=bounds[o.pack+':'+o.id]||[.5,.5];
  return {w:w*o.size,h:h*o.size,y:y*o.size};
 }
 const positions={
  'lineart:0':[259,360,88],'lineart:1':[165,360,286],'lineart:2':[241,360,219],
  'lineart:3':[145,360,69],'lineart:4':[147,360,68],'lineart:7':[325,360,140],
  'holiday:0':[238,353,91],'holiday:1':[271,360,85],'holiday:6':[192,360,82],
  'holiday:7':[249,360,218],'cyber:0':[249,360,205],'cyber:1':[342,360,167],
  'cyber:6':[86,459,129],'punk:0':[262,360,81],'punk:1':[238,360,209],
  'punk:2':[163,360,74],'punk:6':[237,360,437],'ribbon:0':[139,454,98],
  'ribbon:1':[189,360,73],'ribbon:2':[254,360,81],'ribbon:3':[223,360,430],
  'ribbon:5':[92,466,116]
 };
 function plan(group,id){return positions[group+':'+id]}
 function isGlasses(group,id){return !!glasses[group+':'+id]}
 return {sprite,sheetFor,box,plan,isGlasses};
})();
