// Two optional, self-contained vision modules. The only inputs are local canvases.
// MediaPipe assets stay as bytes until the corresponding tool is requested.
(()=>{
'use strict';
const inflight=new Map(),cache=new Map();
let serial=Promise.resolve();
const queue=job=>{const p=serial.then(job,job);serial=p.catch(()=>{});return p};
function script(url){
 return new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.onload=()=>{el.remove();resolve()};el.onerror=()=>{el.remove();reject(new Error('无法打开本地组件'))};el.src=url;document.head.append(el)
 });
}
async function expand(s,type){
 const binary=atob(s),packed=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)packed[i]=binary.charCodeAt(i);
 const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
 return URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type}));
}
function timeout(p,ms){
 let id;
 return Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(new Error('本地组件加载超时')),ms)})]).finally(()=>clearTimeout(id));
}
async function files(key){
 const embedded=document.getElementById('local-'+key);
 let parts=window.FourParts?.[key];
 if(embedded)parts=JSON.parse(embedded.textContent);
 if(!parts){await script('assets/vision/'+key+'.js');parts=window.FourParts[key]}
 const urls={};
 for(const [name,body] of Object.entries(parts)){
  const type=name.endsWith('.js')?'text/javascript':name.endsWith('.wasm')?'application/wasm':'application/octet-stream';
  urls[name]=await expand(body,type);
 }
 return urls;
}
async function load(key){
 if(!['pinch','portrait'].includes(key))throw new Error('未知组件');
 if(cache.has(key))return cache.get(key);
 if(inflight.has(key))return inflight.get(key);
 if(typeof DecompressionStream==='undefined'||typeof WebAssembly==='undefined')throw new Error('浏览器不支持本地计算');
 const job=queue(async()=>{
  const urls=await files(key);
  function locateFile(file){
   const u=urls[file.split('/').pop()];
   if(!u)throw new Error('浏览器无法载入此视觉组件');
   return u;
  }
  const hands=key==='pinch';
  await script(locateFile(hands?'hands.js':'selfie_segmentation.js'));
  const api=hands?new window.Hands({locateFile}):new window.SelfieSegmentation({locateFile});
  api.setOptions(hands?{maxNumHands:1,modelComplexity:0,selfieMode:false,minDetectionConfidence:.6,minTrackingConfidence:.55}:{modelSelection:0,selfieMode:false});
  await api.initialize();
  let output=null,line=Promise.resolve();
  api.onResults(result=>{
   if(hands){
    const pts=result.multiHandLandmarks?.[0];output=pts?pts.map(({x,y})=>({x,y})):null;return
   }
   const mask=result.segmentationMask;
   if(!mask?.width||!mask?.height)return;
   const out=document.createElement('canvas');out.width=mask.width;out.height=mask.height;
   out.getContext('2d').drawImage(mask,0,0,out.width,out.height);output=out;
  });
  const run=img=>{
   const task=line.then(async()=>{
    output=null;await api.send({image:img});const final=output;output=null;
    if(!hands&&!final)throw new Error('未得到人像蒙版');
    return final;
   });line=task.catch(()=>{});return timeout(task,12500);
  };
  cache.set(key,run);
  if(window.FourParts)delete window.FourParts[key];
  document.getElementById('local-'+key)?.remove();
  return run;
 });
 const pending=timeout(job,30000);
 inflight.set(key,pending);
 try{return await pending}finally{inflight.delete(key)}
}
window.fourVision={load};
})();
