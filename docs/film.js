// Local 35 mm-inspired colour negative looks. Original curves and colour decisions,
// not profiles of a particular commercial film, scanner or printer.
(()=>{
'use strict';
const stocks=[
 {name:'日光 200',hint:'红黄浓郁，树影偏青，适合晴天和街拍。',
  curve:[3,6,15,34,56,89,135,174,205,226,240,245,250],
  shadow:[-3.3,2.6,4.4],middle:[4.1,1.7,-4.7],light:[4.4,1.5,-6.6],
  channel:.34,sat:1.115,skin:3.8,grain:5.4,halo:.91,falloff:.060},
 {name:'人像 400',hint:'暖桃色肤调，亮部柔和，适合近距离合照。',
  curve:[4,8,19,39,63,96,139,173,201,222,237,244,250],
  shadow:[-1,2,2.5],middle:[4.7,.9,-1.4],light:[4.6,2.1,-4.0],
  channel:.27,sat:1.015,skin:5.9,grain:4.2,halo:.78,falloff:.046},
 {name:'夜景 800',hint:'蓝青色暗部，灯边带暖红光，适合便利店和夜景。',
  curve:[2,5,13,31,54,86,130,169,201,225,240,246,251],
  shadow:[-6.0,4.4,10],middle:[-3.0,2.5,5.5],light:[5.0,1.0,-5.2],
  channel:.41,sat:1.065,skin:4.8,grain:7.4,halo:1.55,falloff:.087}
];
const N=33, noiseSide=512, lutStore=new Map();
const smooth=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
const mix=(x,y,w)=>x+(y-x)*w;
function curveTable(y){
 const x=[0,10,25,45,65,92,128,160,190,215,235,245,255];
 const sec=x.slice(1).map((right,i)=>(y[i+1]-y[i])/(right-x[i]));
 const m=y.map((_,i)=>i===0?sec[0]:i===sec.length?sec[i-1]:2/(1/sec[i]+1/sec[i-1]));
 // Shape-preserving cubic interpolation through the toe, midtones and shoulder.
 const out=new Float32Array(4081);let j=0;
 for(let a=0;a<out.length;a++){
  const v=a/16;if(v>x[j+1])j++;
  const h=x[j+1]-x[j],t=(v-x[j])/h,s=1-t;
  out[a]=y[j]*(1+2*t)*s*s+y[j+1]*(1+2*s)*t*t+h*t*s*(s*m[j]-t*m[j+1]);
 }
 return out;
}
function softLimit(v){
 const c=v<8?1+7*Math.exp((v-8)/7):v>242?255-13*Math.exp((242-v)/13):v;
 return Math.round(c);
}
function hueWeight(h,centre,width){
 const d=Math.abs(h-centre);return 1-smooth(0,width,Math.min(d,360-d));
}
function lutFor(id){
 if(lutStore.has(id))return lutStore.get(id);
 const s=stocks[id],table=curveTable(s.curve),cube=new Uint8Array(N*N*N*3);
 const tone=v=>table[Math.max(0,Math.min(4080,Math.round(v*16)))];
 let offset=0;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const r=x*255/(N-1),g=y*255/(N-1),b=z*255/(N-1);
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),c=hi-lo,l=.249*r+.662*g+.089*b;
  const h=c===0?0:((hi===r?(g-b)/c:hi===g?(b-r)/c+2:(r-g)/c+4)*60+360)%360;
  const dark=(1-smooth(34,128,l))*(.20+.80*smooth(0,46,l));
  const mid=smooth(25,119,l)*(1-smooth(167,237,l)),white=smooth(150,241,l);
  const chroma=smooth(5,58,c),skin=hueWeight(h,27,33)*smooth(6,29,c)*(1-smooth(110,188,c))*smooth(15,62,l)*(1-smooth(215,255,l));
  const red=hueWeight(h,358,38)*chroma*(1-skin*.83);
  const gold=hueWeight(h,53,38)*chroma*(1-skin);
  const leaf=hueWeight(h,117,71)*chroma;
  const ocean=hueWeight(h,221,64)*chroma;
  const pink=hueWeight(h,320,55)*chroma;
  const sat=s.sat-(id===1 ? .16 : .125)*skin-.11*smooth(126,241,c)-.058*leaf;
  const base=tone(l)+s.skin*skin;
  function dye(t,k){
   const baseChannel=mix(base+(t-l)*sat,tone(t)+s.skin*skin,s.channel);
   return baseChannel+dark*s.shadow[k]+mid*s.middle[k]+white*s.light[k];
  }
  // A different dye response for each hue family, with a separate skin locus.
  const warm=id===0,portrait=id===1;
  const rr=dye(r,0)+5.6*red+4*gold+(warm?4:-2)*leaf-6*ocean+2*pink+(portrait?1.8:2.6)*skin;
  const gg=dye(g,1)-2.9*red-3.6*gold-(portrait?5:3)*leaf+(warm?5.9:3.6)*ocean+1.1*skin;
  const bb=dye(b,2)-1.4*red-4.6*gold-(warm?4:-3)*leaf-(warm?3:0)*ocean-1.8*pink-(id===2?6.4:1.6)*skin;
  cube[offset++]=softLimit(rr);cube[offset++]=softLimit(gg);cube[offset++]=softLimit(bb);
 }
 lutStore.set(id,cube);return cube;
}
let grainTexture;
function grainBytes(){
 if(grainTexture)return grainTexture;
 // A fixed grain field, sampled at two scales with a separate dye component.
 // The seed travels with each frame, so a paired print has identical copies.
 const bytes=new Uint8ClampedArray(noiseSide*noiseSide*4);
 let k=0x89a1c73;
 const next=()=>{k^=k<<13;k^=k>>>17;k^=k<<5;return (k>>>0)/4294967296};
 for(let i=0;i<bytes.length;i++)bytes[i]=127.5+86*(next()+next()+next()-1.5);
 grainTexture=new Uint8Array(bytes.buffer);return grainTexture;
}
function settings(id,f){
 const s=stocks[id],seed=f.seed||0;
 return {
  level:(f.power??100)/100,gain:Math.pow(2,(f.ev??0)/20),
  grain:s.grain*(f.grain??55)/55,halo:s.halo*(f.glow??50)/50,fall:s.falloff,
  ox:(seed*157)%512,oy:(seed*277)%512
 };
}

// A single reusable offscreen WebGL 2 context. The two blur radii operate only on
// the bright exposure mask. The main photograph is never blurred or read back.
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=q;
 gl_Position=vec4(q*2.0-1.0,0.0,1.0);
}`;
const pre=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 frag;
uniform sampler2D imageTex;
uniform float gain;
vec3 expose(vec3 c){
 return c*gain/(1.0+max(0.0,gain-1.0)*c*c);
}
float highlights(vec3 p){
 float y=dot(p,vec3(.25,.65,.10));
 return smoothstep(.70,.995,.82*y+.18*max(max(p.r,p.g),p.b));
}
`;
const pickLights=pre+`
void main(){
 vec2 d=.24/vec2(textureSize(imageTex,0));
 float a=highlights(expose(texture(imageTex,uv+vec2(d.x,d.y)).rgb));
 a+=highlights(expose(texture(imageTex,uv+vec2(-d.x,d.y)).rgb));
 a+=highlights(expose(texture(imageTex,uv+vec2(d.x,-d.y)).rgb));
 a+=highlights(expose(texture(imageTex,uv-vec2(d.x,d.y)).rgb));
 frag=vec4(a*.25,a*.25,0.,1.);
}`;
const diffuse=pre+`
uniform vec2 dir;
void main(){
 vec2 c=texture(imageTex,uv).rg*.227027;
 vec2 d=dir*1.384615;
 c.x+=(texture(imageTex,uv+d).r+texture(imageTex,uv-d).r)*.316216;
 c.y+=(texture(imageTex,uv+d*2.8).g+texture(imageTex,uv-d*2.8).g)*.316216;
 d=dir*3.230769;
 c.x+=(texture(imageTex,uv+d).r+texture(imageTex,uv-d).r)*.070270;
 c.y+=(texture(imageTex,uv+d*2.8).g+texture(imageTex,uv-d*2.8).g)*.070270;
 frag=vec4(c,0.,1.);
}`;
const printNegative=pre+`
uniform sampler2D maskTex;
uniform sampler2D noiseTex;
uniform sampler3D dyeLut;
uniform vec2 seed;
uniform float amount,fall,rim,grain;
void main(){
 // Raw image uploads and intermediate passes share the same scanline order.
 vec2 p=vec2(uv.x,1.-uv.y);
 vec3 src=texture(imageTex,p).rgb;
 vec3 lit=clamp(expose(src),0.,1.);
 vec3 ink=texture(dyeLut,(lit*32.+.5)/33.).rgb;
 float y=dot(ink,vec3(.249,.662,.089));
 vec2 edge=(p-.5)*vec2(1.6,1.2);
 float radius=dot(edge,edge);
 ink*=1.-fall*radius*radius;
 if(rim>.0){
  vec2 spill=max(texture(maskTex,p).rg-vec2(highlights(lit)),vec2(0.));
  vec3 edgeLight=spill.r*vec3(.164,.045,.014)+spill.g*vec3(.094,.032,.019);
  ink+=edgeLight*rim*(1.-.70*ink);
 }
 if(grain>.0){
  vec2 t=p*vec2(1024.,768.);
  vec3 fine=texture(noiseTex,(t+seed+.5)/512.).rgb-.5;
  vec2 t2=vec2(.412*t.x+.164*t.y,.412*t.y-.164*t.x);
  float coarse=texture(noiseTex,(t2+seed.yx+.5)/512.).a-.5;
  float density=.26+.74*clamp(4.*y*(1.-y),0.,1.);
  float silver=(fine.r*.94+coarse*.39)*8.;
  vec3 chroma=vec3(fine.g,-.33*(fine.g+fine.b),fine.b)*1.65;
  ink+=density*grain/255.*(silver+chroma);
 }
 frag=vec4(mix(src,clamp(ink,0.,1.),amount),1.);
}`;
function makeGL(){
 const out=document.createElement('canvas');
 const gl=out.getContext('webgl2',{alpha:false,antialias:false,stencil:false,depth:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL2 unavailable');
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
 }
 const vs=shader(gl.VERTEX_SHADER,vertex);
 function build(source){
  const p=gl.createProgram(),fs=shader(gl.FRAGMENT_SHADER,source);
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={};
  for(const name of ['imageTex','noiseTex','maskTex','dyeLut','gain','dir','seed','amount','fall','rim','grain'])u[name]=gl.getUniformLocation(p,name);
  return {p,u};
 }
 const extract=build(pickLights),blur=build(diffuse),develop=build(printNegative);
 gl.deleteShader(vs);
 const flat=gl.TEXTURE_2D,volume=gl.TEXTURE_3D;
 function bind(unit,tex,kind=flat){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind,tex)}
 function texture(unit,kind=flat,wrap=gl.CLAMP_TO_EDGE){
  const t=gl.createTexture();bind(unit,t,kind);
  gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(kind,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(kind,gl.TEXTURE_WRAP_T,wrap);
  if(kind===volume)gl.texParameteri(kind,gl.TEXTURE_WRAP_R,wrap);return t;
 }
 const photo=texture(0),noise=texture(2,flat,gl.REPEAT);
 gl.texImage2D(flat,0,gl.RGBA,noiseSide,noiseSide,0,gl.RGBA,gl.UNSIGNED_BYTE,grainBytes());
 const cubes=[];
 const mw=384,mh=288;
 function target(){
  const tex=texture(1),fb=gl.createFramebuffer();
  gl.texImage2D(flat,0,gl.RGBA,mw,mh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,flat,tex,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable');
  return {tex,fb};
 }
 const a=target(),b=target();
 function pass(program,dest,source){
  gl.bindFramebuffer(gl.FRAMEBUFFER,dest?dest.fb:null);
  gl.viewport(0,0,dest?mw:out.width,dest?mh:out.height);
  gl.useProgram(program.p);bind(0,source);gl.uniform1i(program.u.imageTex,0);
 }
 const go=()=>gl.drawArrays(gl.TRIANGLES,0,3);
 let lastW=0,lastH=0;
 return function render(src,id,q){
  if(gl.isContextLost())throw Error('Context lost');
  bind(0,photo);
  if(src.width!==lastW||src.height!==lastH){
   out.width=lastW=src.width;out.height=lastH=src.height;
   gl.texImage2D(flat,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  }else gl.texSubImage2D(flat,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src);
  if(!cubes[id]){
   cubes[id]=texture(3,volume);
   gl.texImage3D(volume,0,gl.RGB8,N,N,N,0,gl.RGB,gl.UNSIGNED_BYTE,lutFor(id));
  }
  if(q.halo>0){
   pass(extract,a,photo);gl.uniform1f(extract.u.gain,q.gain);go();
   pass(blur,b,a.tex);gl.uniform2f(blur.u.dir,.94/mw,0);go();
   pass(blur,a,b.tex);gl.uniform2f(blur.u.dir,0,.94/mh);go();
  }
  pass(develop,null,photo);bind(1,a.tex);bind(2,noise);bind(3,cubes[id],volume);
  const u=develop.u;
  gl.uniform1i(u.maskTex,1);gl.uniform1i(u.noiseTex,2);gl.uniform1i(u.dyeLut,3);
  gl.uniform1f(u.gain,q.gain);gl.uniform1f(u.amount,q.level);gl.uniform1f(u.grain,q.grain);
  gl.uniform1f(u.rim,q.halo);gl.uniform1f(u.fall,q.fall);gl.uniform2f(u.seed,q.ox,q.oy);go();
  if(gl.isContextLost())throw Error('Context lost');
  return out;
 };
}

// The 2D fallback samples the same RGB cube and spatial highlight field.
// It runs on a smaller working canvas during camera preview only.
const fullLight=(r,g,b)=>{
 const l=.25*r+.65*g+.10*b;
 return smooth(.7,.995,(.82*l+.18*Math.max(r,g,b))/255);
};
function diffuse2D(input,w,h,step){
 const horizontal=new Float32Array(w*h),vertical=new Float32Array(w*h);
 const weights=[.227028,.194595,.121622,.054054,.016216];
 for(let row=0;row<h;row++)for(let x=0;x<w;x++){
  const p=row*w+x;
  let total=input[p]*weights[0];
  for(let k=1;k<=4;k++)total+=weights[k]*(input[p-Math.min(x,k*step)]+input[p+Math.min(w-1-x,k*step)]);
  horizontal[p]=total;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*w+x;
  let total=horizontal[p]*weights[0];
  for(let k=1;k<=4;k++)total+=weights[k]*(horizontal[p-w*Math.min(y,k*step)]+horizontal[p+w*Math.min(h-1-y,k*step)]);
  vertical[p]=total;
 }
 return vertical;
}
function newCanvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
function noiseSample(bytes,x,y,k){
 const i=Math.floor(x),j=Math.floor(y),a=i&511,b=(i+1)&511;
 const r=(j&511)*512,s=((j+1)&511)*512;
 const l=mix(bytes[4*(r+a)+k],bytes[4*(r+b)+k],x-i);
 const u=mix(bytes[4*(s+a)+k],bytes[4*(s+b)+k],x-i);
 return mix(l,u,y-j)/255-.5;
}
let small;
function cpu(src,id,q){
 const lut=lutFor(id),noise=grainBytes(),w=src.width,h=src.height,b=src.getContext('2d');
 const pixels=b.getImageData(0,0,w,h),d=pixels.data;
 const exposure=new Float32Array(256),steps=new Uint8Array(256),frac=new Float32Array(256);
 for(let i=0;i<256;i++){
  const u=(i/255)*q.gain/(1+Math.max(0,q.gain-1)*(i/255)**2);
  exposure[i]=u*255;steps[i]=Math.min(31,Math.floor(u*32));frac[i]=32*u-steps[i];
 }
 const mw=Math.min(384,w),mh=Math.min(288,h);let near,far;
 if(q.halo>0){
  if(!small||small.width!==mw||small.height!==mh)small=newCanvas(mw,mh);
  const tmp=small.getContext('2d',{willReadFrequently:true});tmp.drawImage(src,0,0,mw,mh);
  const a=tmp.getImageData(0,0,mw,mh).data,mask=new Float32Array(mw*mh);
  for(let p=0,k=0;p<a.length;p+=4,k++)mask[k]=fullLight(exposure[a[p]],exposure[a[p+1]],exposure[a[p+2]]);
  near=diffuse2D(mask,mw,mh,1);far=diffuse2D(mask,mw,mh,3);
 }
 function readMask(v,u,y){
  const a=Math.min(mw-1,Math.max(0,u*mw-.5)),b=Math.min(mh-1,Math.max(0,y*mh-.5));
  const i=Math.floor(a),j=Math.floor(b),row=j*mw,p=row+i,end=row+Math.min(i+1,mw-1),next=j+1<mh?mw:0;
  return mix(mix(v[p],v[end],a-i),mix(v[p+next],v[end+next],a-i),b-j);
 }
 const col=new Float32Array(3);
 for(let y=0,p=0;y<h;y++){
  const v=(y+.5)/h;
  for(let x=0;x<w;x++,p+=4){
   const u=(x+.5)/w,r=d[p],g=d[p+1],b=d[p+2];
   const start=3*(steps[r]+N*(steps[g]+N*steps[b])),row=3*N,slice=3*N*N;
   for(let k=0;k<3;k++){
    const i=start+k,j=i+row,a=i+slice,h2=j+slice;
    col[k]=mix(mix(mix(lut[i],lut[i+3],frac[r]),mix(lut[j],lut[j+3],frac[r]),frac[g]),
               mix(mix(lut[a],lut[a+3],frac[r]),mix(lut[h2],lut[h2+3],frac[r]),frac[g]),frac[b]);
   }
   const lum=(.249*col[0]+.662*col[1]+.089*col[2])/255;
   const radius=((u-.5)*1.6)**2+((v-.5)*1.2)**2,light=1-q.fall*radius*radius;
   let close=0,farther=0;
   if(q.halo>0){
    const hot=fullLight(exposure[r],exposure[g],exposure[b]);
    close=Math.max(0,readMask(near,u,v)-hot);farther=Math.max(0,readMask(far,u,v)-hot);
   }
   let mono=0,c1=0,c2=0;
   const amount=q.grain*(.26+.74*4*lum*(1-lum));
   if(amount){
    const ax=u*1024,ay=v*768,tx=ax+q.ox,ty=ay+q.oy;
    const coarse=noiseSample(noise,.412*ax+.164*ay+q.oy,.412*ay-.164*ax+q.ox,3);
    mono=8*(.94*noiseSample(noise,tx,ty,0)+.39*coarse);
    c1=noiseSample(noise,tx,ty,1)*1.65;c2=noiseSample(noise,tx,ty,2)*1.65;
   }
   for(let k=0;k<3;k++){
    let a=col[k]*light;
    const rim=k===0 ? .164*close+.094*farther:k===1 ? .045*close+.032*farther:.014*close+.019*farther;
    a+=rim*q.halo*(255-.70*a)+amount*(mono+(k===0?c1:k===1?-.33*(c1+c2):c2));
    d[p+k]=mix(d[p+k],Math.max(0,Math.min(255,a)),q.level);
   }
  }
 }
 b.putImageData(pixels,0,0);return src;
}
let gpu,toolsReady=false;
const work=new Map();
function buffer(key,w){
 const h=Math.round(w*.75);let el=work.get(key);
 if(!el){el=newCanvas(w,h);work.set(key,el)}
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 return el;
}
function render(drawSource,id,frame,mode){
 if(!toolsReady){
  toolsReady=true;
  try{gpu=makeGL()}catch(_){gpu=null}
 }
 const w=mode==='live'?(gpu?1120:576):mode==='pick'?280:mode==='strip'?400:1440;
 const source=buffer(mode,w),b=source.getContext('2d',{willReadFrequently:!gpu});
 b.save();b.setTransform(w/1440,0,0,source.height/1080,0,0);
 b.fillStyle='#161616';b.fillRect(0,0,1440,1080);drawSource(b);b.restore();
 const q=settings(id,frame);
 if(gpu){
  try{return gpu(source,id,q)}catch(_){gpu=null}
 }
 return cpu(source,id,q);
}
function release(){
 for(const img of work.values()){img.width=img.height=1}
 work.clear();small=null;
}
window.fourFilm={stocks,render,release};
})();
