(()=>{
'use strict';
// All coordinates in a photo use one 1440 × 1080 plane. UI guides never enter the photo.
const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const W=1440,H=1080, PI=Math.PI, num=i=>String(i+1).padStart(2,'0');
function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
function ctx(c){return c.getContext('2d')}
function button(label,fn,c=''){const b=document.createElement('button');b.textContent=label;b.className=c;b.type='button';if(fn)b.onclick=fn;return b}
function pressed(el,state){if(typeof el==='string') el=$(el);el.setAttribute('aria-pressed',String(!!state))}
function hide(id,flag=true){$(id).hidden=flag}
function text(id,s){
 const el=$(id),label=el.querySelector('[data-label]')||el;
 if(label.textContent!==String(s))label.textContent=s;
}
let toastTimer;
function say(s,ms=3100){text('msg',s);hide('msg',false);clearTimeout(toastTimer);toastTimer=setTimeout(()=>hide('msg'),ms)}
let onClose=null;
function setExtraMenu(){
 const menu=$('extraMenu');
 document.addEventListener('click',e=>{
  if(menu.open&&(!menu.contains(e.target)||e.target.closest('button')))menu.open=false;
 });
 document.addEventListener('focusin',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 menu.onkeydown=e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();e.stopPropagation()}};
}
function modal(title,lines,actions=[],content=null,done=null){
 const d=$('dialog');if(d.open)d.close();text('dtitle',title);
 $('dbody').replaceChildren();$('dfoot').replaceChildren();
 if(content)$('dbody').append(content);
 for(const line of lines){const p=document.createElement('p');p.textContent=line;$('dbody').append(p)}
 for(const [label,fn,kind] of actions){
  $('dfoot').append(button(label,()=>{d.close();if(fn)fn()},kind||'solid'));
 }
 onClose=done;d.showModal();
}
$('dialog').addEventListener('close',()=>{if($('dialog').open)return;const clean=onClose;onClose=null;if(clean)clean();$('dbody').replaceChildren();$('dfoot').replaceChildren()});
$('close').onclick=()=>$('dialog').close();
function confirmWith(title,note,go,label='继续'){modal(title,[note],[['先等等',null,'outline'],[label,go]])}

const isPet=key=>key==='cat'||key==='dog';
const commonGuides={
 duo:{name:'闺蜜',tag:'Best friends',poses:[
  ['一起托腮','两个人头靠近，一人用一只手托住脸。'],
  ['左右开耶','各比一个耶，一位眨眼，另一位笑。'],
  ['拼一颗心','各举起外侧的手，在头顶把指尖碰到一起。'],
  ['谁先笑谁输','转头看着对方，三秒内谁也不许笑。']
 ]},
 solo:{name:'单人',tag:'Just me',poses:[
  ['捧一朵花','手腕碰在一起，手掌张开，托在下巴旁。'],
  ['有人叫你','身体转过去一点，回过头看镜头。'],
  ['手心比心','肩膀放松，两手在胸前比个小爱心。'],
  ['偷偷笑一下','用袖子挡一半脸，轻轻眨一只眼。']
 ]},
 pair:{name:'情侣',tag:'You & me',poses:[
  ['借个肩膀','肩膀贴在一起，脑袋往中间轻轻靠。'],
  ['捣蛋三秒','悄悄在旁边人头顶比个耶，让对方装惊讶。'],
  ['一人一半','两人各伸一只手，在胸前拼一颗爱心。'],
  ['说个悄悄话','一个人贴近耳边，另一个人看着镜头。']
 ]},
 group:{name:'多人',tag:'All of us',poses:[
  ['挤进来一点','中间的人坐低一点，两边的朋友向中间靠。'],
  ['中间的收礼','两边的朋友举手搭个心，中间的人负责惊讶。'],
  ['一排多米诺','大家同时往画面右边歪头，肩膀跟着靠。'],
  ['今天的主角','两边看向中间那位，让她讲个冷笑话。']
 ]},
 cat:{name:'猫猫',tag:'Me & Mew',poses:[
  ['和它坐齐','镜头放低到猫咪的高度，你在它身边坐下来。'],
  ['和猫对视','把脸转过去，让它自己决定往哪看。'],
  ['它是主角','把前排留给它，你从两只耳朵后面探头。'],
  ['一块打盹','靠近一点，闭上眼睛，等它自己放松。']
 ]},
 dog:{name:'狗狗',tag:'Paw pals',poses:[
  ['平起平坐','镜头降到它的视线，坐到它旁边。'],
  ['一起歪头','等它歪头，跟它往同一侧歪。'],
  ['鼻尖抢镜','它在前面，你从它的耳朵中间探出眼睛。'],
  ['互相看一眼','放下摆拍，转头看看它在做什么。']
 ]}
};
// Room portraits are pose guides. Task cards continue to use the underlying
// audience (one person or two friends) independently of the editorial styling.
const rooms=[
 {key:'pop',name:'弘大拍贴机',color:'#ecc6cc',sample:'hongdae',rack:'millennium'},
 {key:'sunday',name:'延南照相馆',color:'#e8eff5',sample:'yeonnam',rack:'academy'},
 {key:'mono',name:'丝绒化妆室',color:'#241218',sample:'velvet',rack:'backstage'},
 {key:'rain',name:'夜雨盥洗室',color:'#121732',sample:'nightglass',rack:'implant'}
];
// Each column of scenery has a matching, hand-arranged set of stickers.
// Rows of up to three sticker indices correspond to the four exposures.
const roomEditions={
 pop:{short:'弘大',atlas:'popsets',tray:'popcharms',editions:[
  ['karaoke','粉红练歌房','粉钻来电',[[0,1,8],[2,7],[4,1,6],[5,3,8]]],
  ['dance','冰蓝练习室','冰蓝打歌',[[6,1],[1,0,6],[3,8],[0,1,7]]],
  ['arcade','抓娃娃机','抓到你啦',[[5,8,2],[3,0],[2,8,7],[5,1]]],
  ['bedroom','唱片卧室','卧室混音',[[4,7],[6,3,0],[7,8],[4,2,1]]]
 ]},
 sunday:{short:'延南',atlas:'campussets',tray:'leafcharms',editions:[
  ['school','放学后','窗边同桌',[[2,5],[0,1,5],[3,2],[4,0,1]]],
  ['bluehour','夏日天台','晴空来信',[[3,2,5],[2,1],[7,3],[5,2,8]]],
  ['blossoms','樱花小路','樱花日记',[[6,5],[7,6,1],[6,0],[4,6,5]]],
  ['locker','蓝色储物柜','约好放学见',[[4,1],[8,5,1],[7,4],[8,4,5]]]
 ]},
 mono:{short:'丝绒',atlas:'premieresets',tray:'oscarettes',editions:[
  ['vanity','丝绒镜前','开场前',[[0,1],[5,2,1],[4,3],[8,1,2]]],
  ['premiere','红毯首映','首映之夜',[[7,1],[6,7,1],[8,2],[6,0,1]]],
  ['palace','香槟套房','午后梳妆',[[3,5],[4,0],[5,8,1],[2,4]]],
  ['theatre','谢幕舞台','最后一幕',[[6,1,0],[8,3],[7,2],[8,1,7]]]
 ]},
 rain:{short:'夜雨',atlas:'rainsets',tray:'fluxcharms',editions:[
  ['highrise','高空夜雨','雨夜蝶影',[[0,3,1],[2,1],[4,0],[6,8,1]]],
  ['glasswall','镜前暖灯','镜面水银',[[3,6],[8,1,3],[0,3],[6,2]]],
  ['lasttrain','落日列车','末班列车',[[7,2],[4,8],[2,0,1],[7,3,4]]],
  ['encorelive','午夜演出','午夜返场',[[5,4],[7,5,1],[8,2],[0,5,1]]]
 ]}
};
const charmTrays=new Set(Object.values(roomEditions).map(r=>r.tray));
const currentEdition=()=>roomEditions[document.body.dataset.booth]||roomEditions[rooms[roomIndex].key];
const roomInHash=()=>rooms.findIndex(r=>location.hash==='#'+r.key);
let roomIndex=Math.max(0,roomInHash());
const roomPortraits={
 yeonnam:{group:'duo',name:'延南闺蜜',tag:'Yeonnam',poses:[
  ['把脸凑在一起','两个人头发挨着，分别用外侧的手托腮。'],
  ['一人一个耶','让两个耶靠近眼角，一个人眨眼，另一个人嘟嘴。'],
  ['手心碰一碰','肩并肩，把两只手拼成一颗心，举到画面下方。'],
  ['对视到笑场','转过头去看对方，谁先笑都没关系。']
 ]},
 velvet:{group:'solo',name:'红毯后台',tag:'Backstage',poses:[
  ['刚听见自己的名字','一侧肩膀往前，微微歪头，抬起眼睛偷偷笑。'],
  ['戴好最后一只耳坠','指尖碰耳垂，抬眼看向斜上方，假装没听见有人夸你。'],
  ['送你一个吻','眨一只眼，掌心托在下巴前，把飞吻送给镜头。'],
  ['被逗笑了','一只手拨拨头发，笑到眼睛也弯起来。']
 ]},
 hongdae:{group:'solo',name:'弘大千禧',tag:'Hongdae 03',poses:[
  ['接个电话','把翻盖手机靠近耳朵，头微微一歪。没有手机就用手比一下。'],
  ['贴近闪光灯','靠近镜头，手指在眼角比个耶，眨一只眼。'],
  ['听到前奏了','两手轻轻扶住耳机，低头向上看。'],
  ['突然凑近','歪头凑到镜头前，露齿大笑。']
 ]},
 nightglass:{group:'solo',name:'夜之城歌手',tag:'Night City',poses:[
  ['补一笔口红','口红停在下唇边，下巴微收，眼睛看着镜头。'],
  ['听耳返','把头发别到耳后，食指轻碰耳边，目光移向斜上方。'],
  ['低声唱一句','头稍微歪向一边，垂下眼睛，让麦克风靠近嘴唇。'],
  ['散场前的回眸','侧过肩膀，指尖轻碰领口，回头看向镜头。']
 ]}
};
const guides={...Object.fromEntries(rooms.map(({sample})=>[sample,roomPortraits[sample]])),...commonGuides};
const audienceFor=key=>roomPortraits[key]?.group||key;
const studentPacks=new Set(['kpop','seoulhigh','varsityday','gaozhong']);
const collections={
 kpop:['K-pop 应援','星光应援棒','爱心应援扇','VIP 票根','站姐相机','水钻耳麦','安可手幅','星星挂件','黑缎钻结','镭射专辑'],
 seoulhigh:['韩国女高','藏蓝校服','格纹领结','小兔书包','课间牛奶','放学炒年糕','校餐盘','樱花枝','室内鞋','放学后'],
 varsityday:['美高','校队棒球夹克','校队旗','篮球','加油喇叭','啦啦队花球','一号手套','黄色校车','储物柜','毕业年鉴'],
 gaozhong:['中国高中','蓝白运动校服','高三（2）班','贴满便签的试卷','羽毛球拍','透明笔袋','冰柠檬茶','小猫学生证','放学见便签','挂着小猫的书包'],
 popcharms:['粉钻贴纸','星环银心','冰晶星芒','樱桃结','串珠爱心挂件','粉色磁带','毛绒小兔','镭射蝴蝶','钻石蝴蝶结','像素三连心'],
 leafcharms:['校园手账','雏菊标本','蓝格蝴蝶结','纸飞机','白云邮票','书包小兔','蓝铅笔爱心','压花樱枝','四叶草挂件','领带小鸡'],
 oscarettes:['首映贴纸','红丝绒结','金色星芒','口红印','珍珠坠链','红宝石心盒','玫瑰香水','电影胶卷','首映票根','红玫瑰'],
 fluxcharms:['夜雨贴纸','机械蝶','轨道银星','红光黑曜心','水银雨滴','声纹晶片','银翼音符','铂金兰花','演出门票','红晶垂链'],
 backstage:['红毯后台','开机场记板','红毯采访麦','片场通告单','首映请柬','镁光灯','导演耳麦','后台通行证','谢幕玫瑰','记者相机'],
 diva:['女明星','水滴钻耳坠','草莓红唇膏','白缎长手套','钻石冠冕','猫眼墨镜','羽毛披肩','鎏金粉盒','红玫瑰','金星奖杯'],
 millennium:['Y2K','粉钻翻盖机','爱心头戴耳机','镭射唱片','银粉卡片机','钻石星发夹','随身听','蝴蝶发夹','粉色窄镜','电子宠物'],
 implant:['赛博','光学目镜','通讯耳挂','夜场通行卡','电解质饮料','颧骨金属贴','电光护目镜','记忆卡带','舞台麦克风','悬浮猫咪'],
 academy:['延南校园','校服领结','云蓝耳机','蓝心情书','草莓牛奶','蓝色拍立得','社团笔记本','小兔学生证','校徽贝雷帽','雏菊花束'],
 picnic:['首尔','冰美式','香蕉牛奶','杯面','三角饭团','小雏菊','樱桃蛋糕','数码相机','口红','爱心气球'],
 hand:['手持','粉色话筒','爱心镜','郁金香束','草莓冰淇淋','星星魔杖','棒棒糖','红玫瑰','翻盖手机','珍珠奶茶'],
 wardrobe:['衣橱','青色汉服','红金袄','粉色韩服','藏青圆领袍','蓝色韩服','蕾丝洋装','棒球外套','银色背心','机车皮衣'],
 holiday:['节日','圣诞帽','驯鹿发箍','冬青结','姜饼人','雪人','礼物盒','跨年帽','星星眼镜','礼花'],
 lineart:['线条','小猫耳','猫胡须','圆框眼镜','手画王冠','小光环','涂鸦心','爪印','小狗耳','骨头'],
 varsity:['美式字','BESTIES','OH!','Love','CHILL','WOW','OFF DUTY','GAME ON','Lucky','SMILE'],
 stickers:['滴胶','樱桃','蝴蝶结','水银星','小雏菊','果冻心','蓝蝴蝶','奶油相机','柠檬','郁金香'],
 cyber:['数码','未来墨镜','银蓝耳机','数码相机','镭射光盘','掌机','像素箭头','金属发夹','随身听','像素心'],
 punk:['朋克','铆钉猫耳','红镜片','黑皇冠','格纹别针','蝙蝠心','电吉他','银链','闪电','格纹星'],
 ribbon:['芭蕾','蕾丝蝴蝶结','珍珠冠','兔耳朵','珍珠链','玫瑰心','蓝格发夹','羽毛','舞鞋','泰迪熊']
};
// A published prop sheet belongs to exactly one room. The room picker,
// hand rail, outfits and one-tap decoration all read the same list.
const roomPacks={
 pop:['millennium','popcharms','kpop','stickers','hand','varsity'],
 sunday:['academy','leafcharms','seoulhigh','gaozhong','varsityday','picnic'],
 mono:['backstage','diva','oscarettes','wardrobe','ribbon','holiday'],
 rain:['implant','fluxcharms','cyber','punk','lineart']
};
const packRoom=new Map(rooms.flatMap(r=>roomPacks[r.key].map(key=>[key,r])));
const currentRoom=()=>rooms.find(r=>r.key===document.body.dataset.booth)||rooms[roomIndex];
const traysHere=()=>roomPacks[currentRoom().key];
const availableHere=(key,room=currentRoom())=>key==='own'||packRoom.get(key)===room;
const packScope=key=>roomEditions[(packRoom.get(key)||currentRoom()).key].short+'限定';
const currentSlot=f=>f?.booth===currentRoom().key;
const thisRoomSlots=()=>frames.filter(currentSlot).length;
const roomTarget=()=>thisRoomSlots()===4?'四格':'本间的 '+thisRoomSlots()+' 格';
function requireTray(key){
 if(availableHere(key))return true;
 const room=packRoom.get(key);
 if(room)say('「'+collections[key][0]+'」是'+room.name+'限定，回到那间就能用。');
 return false;
}
function canPlaceHere(){
 if(currentSlot(owner()))return true;
 say('四格都拍好了。想用'+currentEdition().short+'的道具，可以在这间重拍一格。');
 return false;
}
const trayTitles={millennium:'Y2K',popcharms:'粉钻贴纸',kpop:'K-pop',seoulhigh:'韩女高',leafcharms:'校园手账',academy:'延南校园',holiday:'圣诞跨年',implant:'赛博',cyber:'数码',lineart:'黑白线条'};
const trayName=k=>trayTitles[k]||collections[k][0];
const films=[
 ['原片',[]],
 ['奶油光',[['screen','#331f16',.79],['soft-light','#f3c7ae',.24]]],
 ['初恋粉',[['screen','#4a0d29',.78],['soft-light','#f5b6bf',.32]]],
 ['千禧蓝',[['multiply','#dcebf8',.64],['screen','#092d46',.82],['overlay','#70b2e2',.19]]],
 ['老相册',[['saturation','#646464',.42],['multiply','#ffe5bd',.61],['screen','#371d1c',.62]]],
 ['汽水绿',[['screen','#0c382e',.55],['soft-light','#84d3ad',.43]]],
 ['夜场闪光',[['overlay','#49365f',.48],['screen','#210a0d',.43],['soft-light','#a08092',.42]]],
 ['银盐黑白',[['saturation','#737373',1],['soft-light','#474747',.45]]],
 ['褪色胶片',[['saturation','#888888',.5],['source-over','#ede2d5',.15],['screen','#24253c',.64]]],
 ['冷调 CCD',[['multiply','#dbe9f7',.42],['overlay','#8278cb',.36],['screen','#0a203b',.49]]],
 ['硬调黑白',[['saturation','#808080',1],['soft-light','#292929',.56],['overlay','#858585',.7]]],
 ['暖闪',[['screen','#482316',.51],['overlay','#b37a57',.47],['soft-light','#f8c8a4',.23]]]
];
const samples={},sprites={},backdrops={};
const worn=window.FourWearables;
function cut(sheet,x,y,w,h,width=w,height=h){
 const c=canvas(Math.round(width),Math.round(height));
 ctx(c).drawImage(sheet,x,y,w,h,0,0,c.width,c.height);return c;
}
// The page contains small previews. Photo controls and navigation never wait for
// external images. Full resolution art upgrades the existing canvases in place.
const artSheets=new Map();
let artFrame=0;
const paintedSheets=new Set();
function registerSheet(img){
 const id=img.id;
 const entry={preview:img,image:null,high:null,subscribers:new Set(),retry:0};
 artSheets.set(id,entry);
 const available=()=>{
  if(!entry.image&&img.naturalWidth)useSheet(id,img);
 };
 if(img.complete&&img.naturalWidth)entry.image=img;
 else{
  img.addEventListener('load',available,{once:true});
  img.addEventListener('error',()=>requestSheet(id),{once:true});
 }
}
function useSheet(id,img){
 const item=artSheets.get(id);
 item.image=img;
 if(id==='nightHorizon'&&img!==item.preview){
  img.alt='';item.preview.hidden=true;item.preview.after(img);
 }
 for(const render of item.subscribers)render(img);
 if(item.subscribers.size||sceneSheets.has(id)){
  paintedSheets.add(id);
  if(!artFrame)artFrame=requestAnimationFrame(paintUpgrades);
 }
}
function requestSheet(id){
 const item=artSheets.get(id);
 if(!item||item.high||!item.preview.dataset.src||Date.now()<item.retry)return;
 const hd=item.high=new Image();
 hd.decoding='async';
 hd.fetchPriority=roomPortraits[id]?'high':'auto';
 hd.onload=()=>{hd.onload=hd.onerror=null;useSheet(id,hd)};
 hd.onerror=()=>{
  // A slow or unavailable original must never disable a control.
  hd.onload=hd.onerror=null;item.high=null;item.retry=Date.now()+12000;
 };
 hd.src=item.preview.dataset.src;
}
// Retain canvas identity: layers already placed on a photo, undo history,
// imported sample shots and earphones all keep pointing at the same bitmap.
function cells(length,source,render){
 const out=[];
 for(let i=0;i<length;i++){
  let tile;
  Object.defineProperty(out,i,{enumerable:true,get(){
   const id=source(i),sheet=artSheets.get(id);
   requestSheet(id);
   if(!tile){
    tile=sheet.image?render(sheet.image,i):canvas(4,3);
    sheet.subscribers.add(img=>{
     const fresh=render(img,i);
     tile.width=fresh.width;tile.height=fresh.height;
     ctx(tile).drawImage(fresh,0,0);
     tile.dispatchEvent(new Event('artupdate'));
    });
   }
   return tile;
  }});
 }
 return out;
}
function paintUpgrades(){
 artFrame=0;
 if(!ready)return;
 const changed=new Set(paintedSheets);paintedSheets.clear();
 const photos=changed.has(isPet(who)?'pets':who);
 if(photos){
  delete $('poseList').dataset.group;
  showPose();
 }
 if([...changed].some(k=>k in collections||k.endsWith('front'))){
  masks=new WeakMap();wiredThumbs.clear();
  delete $('charmSwatch').dataset.look;
  reflectDecor();
  // Redraw just the icons. Replacing the buttons would interrupt an active drag.
  $('propGrid').querySelectorAll('canvas').forEach((c,i)=>{
   const b=ctx(c);b.clearRect(0,0,c.width,c.height);
   b.drawImage(shelfImage(pack,i),0,0,c.width,c.height);
  });
 }
 if([...changed].some(k=>sceneSheets.has(k))){
  for(const b of $('places').children){
   const key=b.dataset.scene;
   if(changed.has(backdrops[key]?.source))drawScenery(ctx(b.firstElementChild),key,0,0,256,192);
  }
  for(const b of $('mountList').children){
   const key=b.dataset.mount,c=b.firstElementChild;
   if(changed.has(backdrops[key]?.source))mountFill(ctx(c),c.width,c.height,key);
  }
 }
 filmCache=new WeakMap();
 if(tab==='filters'&&photos)showLooks();
 updateStrip();draw();
}
// Art-directed source rectangles in the 1254-unit prop sheets. Some hair clips,
// satin ribbons and transparent lenses extend past a mathematical third.
const propRects={
 kpop:[
  [118,15,335,420],[461,17,808,416],[810,84,1254,356],
  [19,479,402,778],[420,472,804,748],[806,530,1254,723],
  [37,822,386,1235],[427,871,811,1220],[818,860,1240,1209]
 ],
 seoulhigh:[
  [10,39,417,413],[430,56,810,410],[817,13,1248,419],
  [82,428,373,829],[435,418,790,830],[825,468,1252,807],
  [36,852,400,1249],[422,833,802,1231],[817,878,1247,1197]
 ],
 varsityday:[
  [12,16,407,406],[412,89,840,369],[848,24,1217,393],
  [9,478,408,764],[425,412,814,822],[913,420,1188,821],
  [13,892,420,1191],[466,824,782,1241],[884,833,1213,1253]
 ],
 gaozhong:[
  [12,32,424,410],[428,136,830,323],[835,28,1245,388],
  [26,424,412,825],[421,507,839,755],[927,413,1164,813],
  [7,828,368,1244],[454,888,790,1209],[865,816,1210,1243]
 ],
 popcharms:[
  [36,82,427,395],[444,52,803,406],[856,34,1216,410],
  [37,426,401,820],[423,467,829,780],[857,429,1211,816],
  [30,865,413,1206],[438,841,815,1216],[839,899,1232,1133]
 ],
 leafcharms:[
  [61,38,388,412],[436,66,810,401],[840,77,1217,362],
  [54,452,380,777],[466,420,755,807],[839,475,1221,759],
  [37,839,391,1211],[443,827,790,1223],[874,856,1216,1216]
 ],
 oscarettes:[
  [34,19,414,426],[437,16,816,409],[825,59,1232,371],
  [19,466,409,800],[431,414,802,822],[838,412,1245,824],
  [39,851,402,1236],[417,884,827,1185],[829,838,1248,1237]
 ],
 fluxcharms:[
  [54,68,414,398],[451,30,805,414],[865,64,1189,391],
  [117,428,341,805],[451,462,802,771],[895,420,1213,806],
  [35,840,418,1195],[430,883,829,1154],[846,858,1193,1206]
 ],
 backstage:[
  [36,28,391,401],[466,14,730,413],[878,2,1182,409],
  [10,520,408,732],[422,420,829,826],[854,421,1217,816],
  [30,824,393,1249],[440,828,799,1248],[835,828,1252,1238]
 ],
 diva:[
  [155,18,279,410],[503,11,741,415],[959,2,1157,415],
  [0,472,418,742],[426,535,829,700],[833,467,1254,789],
  [47,830,368,1245],[466,830,818,1247],[954,826,1126,1242]
 ],
 millennium:[
  [85,0,367,426],[438,29,819,408],[858,32,1227,398],
  [6,480,401,787],[410,470,844,775],[923,426,1186,816],
  [7,873,400,1205],[410,960,844,1115],[867,830,1247,1249]
 ],
 implant:[
  [29,34,403,384],[508,9,717,411],[842,94,1244,325],
  [91,422,340,829],[423,485,821,760],[831,539,1247,723],
  [12,896,403,1211],[478,833,783,1244],[841,837,1234,1232]
 ],
 academy:[
  [25,42,407,411],[449,29,805,400],[846,66,1231,363],
  [77,426,354,833],[433,455,803,817],[891,433,1192,848],
  [49,850,385,1237],[408,897,846,1204],[873,848,1234,1245]
 ]
};
function trayPiece(a,rect){
 const [x,y,r,b]=rect,w=r-x,h=b-y,k=398/Math.max(w,h);
 const tile=canvas(420,420),c=ctx(tile);
 c.imageSmoothingQuality='high';
 c.drawImage(a,x*a.naturalWidth/1254,y*a.naturalHeight/1254,w*a.naturalWidth/1254,h*a.naturalHeight/1254,
   210-w*k/2,210-h*k/2,w*k,h*k);
 return tile;
}
const sceneSheets=new Set();
function drawScenery(c,key,x,y,w,h){
 const scene=backdrops[key];
 if(!scene.source){c.drawImage(scene,x,y,w,h);return}
 const item=artSheets.get(scene.source);
 if(c.canvas.width>300)requestSheet(scene.source);
 const a=item.image;if(!a)return;
 if(scene.slot==null){c.drawImage(a,x,y,w,h);return}
 const i=scene.slot,tw=a.naturalWidth/2,th=a.naturalHeight/2;
 const edge=scene.edge*tw/(scene.sheetWidth/2);
 c.drawImage(a,tw*(i%2)+edge,th*Math.floor(i/2)+edge,tw-2*edge,th-2*edge,x,y,w,h);
}
function guideCell(a,key,i){
 const pet=isPet(key),cols=(pet||key==='duo'||key==='solo'||roomPortraits[key])?2:1;
 const w=a.naturalWidth/cols,h=a.naturalHeight/(pet?4:4/cols);
 const col=pet?Number(key==='dog'):i%cols,row=pet?i:Math.floor(i/cols);
 const edge=pet?2:3;
 return cut(a,w*col+edge,h*row+edge,w-2*edge,h-2*edge,pet?640:720,pet?480:540);
}
function propCell(a,key,i){
 const fitted=worn.sprite(key,i,a);
 if(fitted)return fitted;
 if(propRects[key])return trayPiece(a,propRects[key][i]);
 // The hand-tuned cut marks are in full-size atlas coordinates.
 const sheet=artSheets.get(key).preview,sw=+sheet.dataset.w||a.naturalWidth,sh=+sheet.dataset.h||a.naturalHeight;
 const sx=a.naturalWidth/sw,sy=a.naturalHeight/sh,n=sw/3;
 const row=Math.floor(i/3),col=i%3;
 let x=col*n,y=row*n,x2=x+n,y2=y+n;
 if(key==='ribbon'){
  if(i===0)x2=426;if(i===1)x=426;
  if(row===1)y2=799;if(row===2)y=799;
 }
 if(key==='stickers'){if(row===1)y2=818;if(row===2)y=818}
 if(key==='punk'){
  if(i===3)x2=415;if(i===4){x=415;x2=835}
  if(i===5){y=402;x=835}if(i===2)y2=402;
 }
 if(key==='hand'&&i===4)y=423;
 if(key==='wardrobe'){x+=3;x2-=3}
 if(key==='holiday'&&i===0)x2=425;
 if(key==='holiday'&&i===1)x=425;
 if(key==='holiday'&&i===7)y=848;
 if(key==='varsity'&&i===0)x2=424;
 if(key==='varsity'&&i===1){x=424;x2=816}
 if(key==='varsity'&&i===2)x=815;
 return cut(a,x*sx,y*sy,(x2-x)*sx,(y2-y)*sy,x2-x,y2-y);
}
function prepArt(){
 for(const img of $('sheets').children)registerSheet(img);
 requestSheet(rooms[roomIndex].sample);
 for(const key in guides){
  samples[key]=cells(4,()=>isPet(key)?'pets':key,(a,i)=>guideCell(a,key,i));
 }
 for(const key in collections){
  sprites[key]=cells(9,i=>worn.sheetFor(key,i)||key,(a,i)=>propCell(a,key,i));
 }
 const allScenes=Object.values(roomEditions).map(r=>[r.atlas,r.editions.map(([key])=>key)]);
 allScenes.push(['destinations',['fuji','tokyo',null,'home']],['weekend',['noodle','cafe','river','birthday']],['seasons',['xmas','fireworks','studio','disco']]);
 for(const [id,keys] of allScenes){
  sceneSheets.add(id);
  const sheet=artSheets.get(id).preview,edge=id.endsWith('sets')?4:2;
  keys.forEach((key,slot)=>{
   if(key)backdrops[key]={source:id,slot,edge,sheetWidth:+sheet.dataset.w||sheet.naturalWidth,width:720,height:540};
  });
 }
 for(const id of ['seoul','aisle']){
  sceneSheets.add(id);
  const img=artSheets.get(id).preview;
  backdrops[id]={source:id,width:+img.dataset.w||img.naturalWidth,height:+img.dataset.h||img.naturalHeight};
 }
 document.querySelector('.skylinePane').append($('nightHorizon'));
}
function fillFX(c,index,power){
 if(!index||!power)return;
 c.save();
 for(const [mode,color,amount] of films[index][1]){
  c.globalCompositeOperation=mode;c.globalAlpha=power/100*amount;c.fillStyle=color;c.fillRect(0,0,W,H);
 }
 c.restore();
}
function sourceSize(img){return [img.videoWidth||img.naturalWidth||img.width,img.videoHeight||img.naturalHeight||img.height]}
function fit(img,f){
 const [iw,ih]=sourceSize(img),rot=f.turn%2!==0;
 const sw=rot?ih:iw,sh=rot?iw:ih,sc=Math.max(W/sw,H/sh)*f.zoom;
 return {w:iw*sc,h:ih*sc,limX:Math.max(0,(sw*sc-W)/2),limY:Math.max(0,(sh*sc-H)/2)};
}
function cover(c,img,f,mirror=false){
 if(!img||img===$('stream')&&img.readyState<2){c.fillStyle='#302f32';c.fillRect(0,0,W,H);return}
 const {w,h,limX,limY}=fit(img,f);
 c.save();c.translate(W/2+clamp(f.panX,-limX,limX),H/2+clamp(f.panY,-limY,limY));
 if(mirror!==f.flip)c.scale(-1,1);c.rotate(f.turn*PI/2);
 c.drawImage(img,-w/2,-h/2,w,h);c.restore();
}
// Keep the unfiltered image editable. Only the photographic layer goes through
// the negative; stickers, UI guides and paper remain independent.
let comparing=false,filmCache=new WeakMap(),photoNumber=0;
const stockStart=films.length;
const grades=window.fourFilm;
if(grades)for(const item of grades.stocks)films.push([item.name,[]]);
const onStock=f=>f.film>=stockStart&&!!grades;
const filmBase={ev:0,grain:55,glow:50};
function paintUnderlay(c,f,stage=false){
 const raw=b=>paintScene(b,f,stage);
 if(stage&&comparing){raw(c);return}
 if(!onStock(f)||!f.power){raw(c);fillFX(c,f.film,f.power);return}
 const live=stage&&isLive();
 try{
  if(live){
   c.drawImage(grades.render(raw,f.film-stockStart,f,'live'),0,0,W,H);
   return;
  }
  const img=f.base||(stage?baseAt():null);
  const key=[img,f.bg?backdrops[f.bg]:null,f.bg?currentMask(f):null,f.zoom,f.panX,f.panY,f.flip,f.turn,
   f.film,f.ev,f.grain,f.glow,f.power,f.seed,f.fixes,f.fixes?.at(-1)?.path.length];
  if(stage&&!f.base)key.push(locks[0],locks[1],split);
  let cache=filmCache.get(f);
  if(!cache||key.length!==cache.key.length||key.some((v,k)=>v!==cache.key[k])){
   const result=grades.render(raw,f.film-stockStart,f,'master');
   const pic=cache?.pic||canvas(W,H);
   ctx(pic).drawImage(result,0,0,W,H);
   cache={pic,key};filmCache.set(f,cache);
  }
  c.drawImage(cache.pic,0,0,W,H);
 }catch(_){
  raw(c);
  if(!filmError){filmError=true;say('当前浏览器未能处理胶片效果，请改用新版浏览器。',5100)}
 }
}
let filmError=false;
function comparePhoto(held){
 if(held&&(busy||playing||exportMode||tab!=='filters'))return;
 if(held===comparing)return;
 comparing=held;pressed('holdOriginal',held);$('view').classList.toggle('comparing',held);
 text('holdOriginal',held?'松开恢复':'按住看原片');draw();
}
function showFilmSettings(){
 const f=owner(),active=onStock(f);
 hide('filmDetails',!active);hide('stockNote',!active);
 if(active)text('stockNote',grades.stocks[f.film-stockStart].hint);
 $('strength').value=f.power;text('strengthVal',String(f.power));
 $('holdOriginal').disabled=!f.film||!f.power;
 $('filmEv').value=f.ev;$('filmGrain').value=f.grain;$('filmGlow').value=f.glow;
 text('filmEvVal',(f.ev>0?'+':'')+(f.ev/10).toFixed(1)+' EV');
 text('filmGrainVal',String(f.grain));text('filmGlowVal',String(f.glow));
}
function compareStocks(){
 if(playing||busy||exportMode||!grades)return;
 comparePhoto(false);
 const f=owner(),still=canvas(W,H);
 paintScene(ctx(still),f,true);
 const grid=document.createElement('div');grid.className='stockGrid';
 for(const i of [0,...grades.stocks.map((_,k)=>stockStart+k)]){
  const tile=button('',()=>{
   $('dialog').close();if(owner()!==f||playing||busy||exportMode)return;
   mark();Object.assign(f,filmBase,{film:i,power:100});refresh();
  },'stockChoice');
  const image=canvas(880,660),b=ctx(image);b.scale(880/W,660/H);
  if(i===0)b.drawImage(still,0,0);
  else{
   try{
    const result=grades.render(layer=>layer.drawImage(still,0,0),i-stockStart,{...filmBase,seed:f.seed,power:100},'master');
    b.drawImage(result,0,0,W,H);
   }catch(_){say('当前浏览器无法显示胶片对比。可在滤镜里单独选择。');return}
  }
  for(const layer of f.layers)paintLayer(b,layer);
  const label=document.createElement('span');label.textContent=films[i][0];
  tile.append(image,label);pressed(tile,f.film===i);grid.append(tile);
 }
 modal('35mm 胶片 · 同屏对比',['同一瞬间的四种颜色。点一张套用默认调色，关闭可保留当前设置。'],[],grid,()=>$('dialog').classList.remove('stockSheet'));
 $('dialog').classList.add('stockSheet');
}
function setupFilm(){
 $('filmContact').onclick=compareStocks;
 const h=$('holdOriginal');
 h.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();h.setPointerCapture(e.pointerId);comparePhoto(true);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])h.addEventListener(type,()=>comparePhoto(false));
 window.addEventListener('blur',()=>comparePhoto(false));
 h.oncontextmenu=e=>e.preventDefault();
 h.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();comparePhoto(true)}};
 h.onkeyup=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();comparePhoto(false)}};
 $('resetFilm').onclick=()=>frameChange(f=>Object.assign(f,filmBase,{power:100}));
 for(const [id,key] of [['filmEv','ev'],['filmGrain','grain'],['filmGlow','glow']])
  rememberRange($(id),value=>{owner()[key]=value;showFilmSettings()});
}
function showLooks(){
 const a=$('looks'),family=$('filmStocks');a.replaceChildren();family.replaceChildren();
 const f=owner();showFilmSettings();
 // Each preview is a different development of precisely the same moment.
 const contact=canvas(320,240),b=ctx(contact);b.scale(contact.width/W,contact.height/H);paintScene(b,f,true);
 films.forEach(([name],i)=>{
  const stock=i>=stockStart;
  const tile=button('',()=>{
   if(playing||busy||exportMode)return;
   const frame=owner();mark();
   if(!frame.power||(stock&&!onStock(frame)))frame.power=100;
   frame.film=i;refresh();
  },'look');
  const c=canvas(stock?280:200,stock?210:150),ct=ctx(c);ct.scale(c.width/W,c.height/H);
  if(stock){
   const sample={ev:f.ev,grain:f.grain,glow:f.glow,seed:f.seed,power:100};
   try{
    const picture=grades.render(p=>p.drawImage(contact,0,0,W,H),i-stockStart,sample,'pick');
    ct.drawImage(picture,0,0,W,H);
   }catch(_){ct.drawImage(contact,0,0,W,H)}
  }else{ct.drawImage(contact,0,0,W,H);fillFX(ct,i,100)}
  tile.append(c,document.createTextNode(name));pressed(tile,f.film===i);
  (stock?family:a).append(tile);
 });
}

function blank(film=1,power=100){
 return {base:null,...filmBase,seed:++photoNumber,bg:'',pet:false,railCrop:false,sample:false,zoom:1,panX:0,panY:0,flip:false,turn:0,film,power,booth:currentRoom().key,layers:[],drafts:{}};
}
function resetCrop(f){Object.assign(f,{railCrop:false,zoom:1,panX:0,panY:0,flip:false,turn:0})}
function cloneLayer(o){
 return {...o,strokes:o.strokes.map(stroke=>{
  const copy=stroke.slice();if(stroke.wirePath)copy.wirePath=stroke.wirePath.slice();return copy;
 })};
}
// Each empty slot has a separate stack for each room. A shutter or import
// keeps the active stack with that photo; no visual flattening or uploads.
function moveStack(f,key){
 if(f.booth===key)return;
 const drafts=f.drafts;
 if(f.layers.length)drafts[f.booth]=f.layers;
 else delete drafts[f.booth];
 f.layers=drafts[key]||[];delete drafts[key];f.booth=key;
}
function cloneFrame(f){
 const drafts=Object.fromEntries(Object.entries(f.drafts).map(([key,objects])=>[key,objects.map(cloneLayer)]));
 return {...f,layers:f.layers.map(cloneLayer),drafts};
}
function emptyStrip(){return Array.from({length:4},()=>blank(0))}
let frames=emptyStrip(),at=0,who=rooms[roomIndex].sample,pose=0,tab='props',pack=rooms[roomIndex].rack,selected=-1,eraser=false,guideOn=false,mission=false;
let locks=[null,null],split=.5,splitMode=false,adjustSplit=false,videoStream=null,requestNo=0,front=true,mirrorVideo=true,playing=false,busy=false,ready=false;
let tickNo=0,lastFrame=0,seqId=0,quiet=false,loadedAudio=null,exportMode=false;
let layerNo=0,old=[],owner=()=>frames[at],chosen=()=>owner().layers[selected]||null;
const count=()=>frames.reduce((n,f)=>n+Number(!!f.base),0);
const isLive=()=>!owner().base&&videoStream&&$('stream').readyState>=2;
function baseAt(){return owner().base||(videoStream?$('stream'):samples[who][pose])}
const nextFree=()=>[1,2,3,4].map(n=>(at+n)%4).find(i=>!frames[i].base);
function mark(){
 old.push({booth:document.body.dataset.booth,frames:frames.map(cloneFrame),at,locks:locks.slice(),split,who,pose,styleId,pack,storyKey,previousPaper,presetBG,quiet,savedSound});
 if(old.length>14)old.shift();
 const seen=new Set();let pixels=0;
 for(let i=old.length-1;i>=0;i--){
  const state=old[i],objects=[...state.frames.map(f=>f.base),...state.locks.map(l=>l?.img),...state.frames.flatMap(f=>[f.layers,...Object.values(f.drafts)].flat().filter(o=>o.pack==='own').map(o=>o.img))];
  for(const img of objects)if(img&&!seen.has(img)){pixels+=img.width*img.height;seen.add(img)}
  if(pixels>23500000&&i<old.length-1){old.splice(0,i+1);break}
 }
 hide('undo',false);$('undo').disabled=false;
}
function undo(){
 if(!old.length||busy||playing||roomMoving)return;
 const state=old.pop();
 frames=state.frames;at=state.at;locks=state.locks;split=state.split;who=state.who;pose=state.pose;
 stopRail();invalidateMask();({storyKey,previousPaper,presetBG,quiet,savedSound}=state);styleId=state.styleId;
 const room=rooms[roomIndex],sameRoom=room.key===state.booth;
 pack=sameRoom?state.pack:(trayMemory.get(room.key)||room.rack);
 if(sameRoom)trayMemory.set(room.key,pack);
 else alignRoomFrames(room);
 updatePieces();resetSelection();refresh();
}
function resetSelection(){stopPen();selected=-1;eraser=false;adjustSplit=false}
function liveBase(c){
 const f=owner();rawView(c);
 if(f.base)return;
 for(const side of [0,1])if(locks[side]){
  c.save();c.beginPath();c.rect(side?split*W:0,0,(side?1-split:split)*W,H);c.clip();
  c.drawImage(locks[side].img,0,0,W,H);c.restore();
 }
}
function snapshot(){
 const c=canvas(W,H);liveBase(ctx(c));return c;
}
function onlyThisView(){
 const c=canvas(W,H);
 rawView(ctx(c));
 return c;
}
function paintStroke(c,stroke){
 const [r,x,y]=stroke;
 c.fillStyle='#000';c.strokeStyle='#000';c.lineWidth=r;c.lineCap='round';c.lineJoin='round';
 c.beginPath();c.arc(x,y,r/2,0,2*PI);c.fill();
 if(stroke.length>3){c.beginPath();c.moveTo(x,y);for(let i=3;i<stroke.length;i+=2)c.lineTo(stroke[i],stroke[i+1]);c.stroke()}
}
const wires=window.FourEarphones;
let masks=new WeakMap();
function overlaySource(o){
 if(!o.strokes.length)return o.img;
 const prev=masks.get(o);if(prev&&prev.rev===o.rev)return prev.canvas;
 const sz=640,c=canvas(sz,sz),b=ctx(c);b.drawImage(o.img,0,0,sz,sz);
 b.globalCompositeOperation='destination-out';
 for(const st of o.strokes)paintStroke(b,st);
 masks.set(o,{canvas:c,rev:o.rev});return c;
}
// The housing uses the sticker's local coordinates. An earbud or a cable can
// sit far outside that square. Keep its cuts in photo space so a lock of hair
// continues hiding the wire when the player moves. Never erase the photo.
let wireGlass=null;
function paintWirePart(c,o,render){
 if(!o.strokes.length)return render(c);
 if(!wireGlass)wireGlass=canvas(W,H);
 const pane=ctx(wireGlass);
 pane.clearRect(0,0,W,H);
 const result=render(pane);
 pane.save();pane.globalCompositeOperation='destination-out';
 for(const stroke of o.strokes)if(stroke.wirePath)paintStroke(pane,stroke.wirePath);
 pane.restore();c.drawImage(wireGlass,0,0);return result;
}
function paintLayer(c,o,highlight=false,live=false){
 const tug=live&&gesture?.kind==='tug'&&gesture.layer===o?gesture.pull:null;
 const wire=o.wire?paintWirePart(c,o,b=>wires.before(b,o,live,tug)):null;
 c.save();c.translate(o.x,o.y);c.rotate(o.angle);
 c.save();if(o.flip)c.scale(-1,1);c.drawImage(overlaySource(o),-o.size/2,-o.size/2,o.size,o.size);c.restore();
 if(highlight){
  const {w,h,y}=worn.box(o);c.strokeStyle='#fff';c.lineWidth=3;c.shadowColor='#3d0728';c.shadowBlur=5;c.setLineDash([10,8]);c.strokeRect(-w,y-h,2*w,2*h);
  c.setLineDash([]);c.fillStyle='#335a99';c.beginPath();c.arc(w,y+h,18,0,2*PI);c.fill();c.stroke();
 }
 c.restore();
 if(wire){
  paintWirePart(c,o,b=>wires.after(b,o,wire.pose));
  if(highlight)wires.handles(c,wire.pose);
 }
 return wire?.running||false;
}
function paintPicture(c,f){
 paintUnderlay(c,f);for(const o of f.layers)paintLayer(c,o);
}
function paintPhoto(target,f){
 const b=ctx(target);b.save();b.setTransform(target.width/W,0,0,target.height/H,0,0);paintPicture(b,f);b.restore();
}
let cordFrame=0,settlingWire=null;
function draw(){
 if(!ready||exportMode)return;
 const target=$('stage'),b=ctx(target),f=owner();
 b.save();b.setTransform(target.width/W,0,0,target.height/H,0,0);
 if(isLive()&&f.railCrop)drawWide();
 if(isLive()&&f.bg)updateLiveMask();
 if(!videoStream&&!f.base&&f.bg&&locks.some(Boolean)){const mix=mixedPreview();if(mix&&!portraitMasks.has(mix)&&!portraitJobs.has(mix))prepareStill(mix)}
 paintUnderlay(b,f,true);
 const liveLayers=railOn?layersInHand(f):f.layers;
 let swinging=false;
 for(let i=0;i<liveLayers.length;i++){
  if(paintLayer(b,liveLayers[i],i===selected&&!playing&&!eraser&&!held,true))swinging=true;
 }
 penCircle(b);b.restore();if(railOn)drawRail();
 // Camera frames already repaint the view. Still photos only need extra
 // frames until the cord comes to rest.
 if(swinging){
  settlingWire=f;
  if(!cordFrame&&!isLive())cordFrame=requestAnimationFrame(()=>{cordFrame=0;draw()});
 }else if(settlingWire){
  if(settlingWire===f)updateStrip();
  settlingWire=null;
 }
}
function step(t){
 if(!videoStream||owner().base||exportMode){tickNo=0;return}
 if(t-lastFrame>40){draw();lastFrame=t}tickNo=requestAnimationFrame(step);
}
function animate(){if(!tickNo&&videoStream&&!owner().base&&!exportMode)tickNo=requestAnimationFrame(step)}


// Shuffle without replacement. Active prompts belong to a photo slot, not to a
// redraw or its temporary pose reference. Each audience has its own stack.
const taskDecks=new Map();
function deckFor(){
 if(!taskDecks.has(who)){
  const {singles,plays}=window.fourCards[audienceFor(who)];
  taskDecks.set(who,{singles,plays,pile:[],last:-1,slots:new Map(),blind:false,play:-1});
 }
 return taskDecks.get(who);
}
function dealTask(deck){
 if(!deck.pile.length){
  deck.pile=deck.singles.map((_,i)=>i);
  for(let i=deck.pile.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[deck.pile[i],deck.pile[j]]=[deck.pile[j],deck.pile[i]];
  }
  const last=deck.pile.length-1;
  if(deck.pile[last]===deck.last)[deck.pile[0],deck.pile[last]]=[deck.pile[last],deck.pile[0]];
 }
 const index=deck.pile.pop(),[title,line]=deck.singles[index];deck.last=index;
 return {index,title,line,covered:deck.blind,number:deck.singles.length-deck.pile.length};
}
function cardSlot(deck){
 const id=owner().seed;
 if(!deck.slots.has(id))deck.slots.set(id,{stack:[],pos:-1});
 return deck.slots.get(id);
}
function dealIntoSlot(deck){
 const slot=cardSlot(deck);
 slot.stack.splice(slot.pos+1);slot.stack.push(dealTask(deck));
 if(slot.stack.length>deck.singles.length)slot.stack.shift();
 slot.pos=slot.stack.length-1;
 return slot.stack[slot.pos];
}
function currentTask(){
 if(!mission)return null;
 const d=deckFor();
 if(d.play>=0){
  const play=d.plays[d.play];
  return {title:play[0],line:play[at+1],play:true,covered:false};
 }
 const slot=cardSlot(d);
 return slot.stack[slot.pos]||dealIntoSlot(d);
}
function renderTask(){
 hide('poseArea',mission);hide('taskArea',!mission);
 hide('cueStrip',!mission||playing);$('view').classList.toggle('withCue',mission);
 if(!mission)return;
 const deck=deckFor(),card=currentTask(),play=!!card.play,covered=card.covered;
 const label=play?'四格小剧场 · 第 '+(at+1)+' 幕':(deck.blind?'盲抽':'任务卡')+' · '+card.number+' / '+deck.singles.length;
 text('cardTag',guides[who].name+'  ·  '+label);text('cardTitle',covered?'等快门出题':card.title);
 text('cardPrompt',covered?'按快门揭晓，至少有 5 秒摆动作。也可以先偷看。':card.line);
 text('cueLine',covered?'盲抽已就绪，按快门揭晓。':(play?'第 '+(at+1)+' 幕 · ':'')+card.line);
 text('drawTask',play?'回到抽卡':'再抽一张');text('cueDraw',play?'看剧情':'再抽');
 pressed('mysteryTask',!play&&deck.blind);pressed('playTask',play);
 text('mysteryTask',!play&&deck.blind?'关闭盲抽':'盲抽');
 text('playTask',play?'换个剧本':'四格小剧场');
 hide('previousTask',play||cardSlot(deck).pos<1);hide('peekTask',!covered);hide('showPlay',!play);
}
function changeTask(){
 if(!mission||playing||busy)return;
 const deck=deckFor();
 if(deck.play>=0){deck.play=-1;deck.blind=false}
 dealIntoSlot(deck);showPose();controls();
}
function changeBlind(){
 if(!mission||playing||busy)return;
 const deck=deckFor();
 deck.play=-1;deck.blind=!deck.blind;
 if(deck.blind)dealIntoSlot(deck);else currentTask().covered=false;
 showPose();controls();
}
function tellTask(){
 const card=currentTask();if(!card)return '';
 card.covered=false;renderTask();return card.line;
}
function showPlay(index,preview=false){
 const deck=deckFor(),play=deck.plays[index],body=document.createElement('div');
 body.className='playLines';
 play.slice(1).forEach((line,i)=>{
  const row=document.createElement('div'),n=document.createElement('b'),v=document.createElement('span');
  n.textContent=num(i);v.textContent=line;row.append(n,v);body.append(row);
 });
 const choose=()=>{
  deck.play=index;deck.blind=false;mission=true;refresh();
  if(count()||at)say('剧情按格子编号走。已有照片保留，点空格或重拍即可接着演。',3900);
  else say('从第一幕开始。开相机后可以逐格拍，也可以连拍四幕。',3800);
 };
 const buttons=preview?[['再挑一套',openPlays,'outline'],['就演这套',choose]]:[['继续拍',null]];
 modal(play[0],['每一格对应一幕，倒数时会显示动作。已有照片、滤镜和道具都会保留。'],buttons,body);
}
function openPlays(){
 if(busy||playing||!mission)return;
 const deck=deckFor(),menu=document.createElement('div');
 menu.className='playMenu';
 deck.plays.forEach(([title,first],i)=>{
  const item=button('',()=>showPlay(i,true)),name=document.createElement('strong'),desc=document.createElement('small');
  name.textContent=title;desc.textContent='第一幕 · '+first;item.append(name,desc);pressed(item,i===deck.play);menu.append(item);
 });
 modal(guides[who].name+' · 四格小剧场',['点一套看完整剧情。'],[],menu);
}
function turnCards(on){
 if(busy||playing||!window.fourCards)return;
 mission=on;controls();showPose();
}
function wireTasks(){
 $('challenge').onclick=()=>turnCards(true);
 $('exitCards').onclick=$('cueOff').onclick=()=>turnCards(false);
 $('drawTask').onclick=changeTask;
 $('mysteryTask').onclick=changeBlind;
 $('peekTask').onclick=()=>{tellTask();controls()};
 $('playTask').onclick=openPlays;
 $('showPlay').onclick=()=>showPlay(deckFor().play);
 $('cueDraw').onclick=()=>{const d=deckFor();if(d.play>=0)showPlay(d.play);else changeTask()};
 $('previousTask').onclick=()=>{
  const d=deckFor(),slot=cardSlot(d);
  if(d.play<0&&slot.pos>0){slot.pos--;showPose();controls()}
 };
}

function showPoseList(){
 const list=$('poseList');
 hide('poseList',mission||previewRoll());hide('challenge',mission);
 if(list.dataset.group!==who){
  list.dataset.group=who;list.replaceChildren();
  samples[who].forEach((im,i)=>{
   const b=button('',()=>choosePose(i),'thumb'),c=canvas(216,162);
   ctx(c).drawImage(im,0,0,216,162);b.append(c);
   b.setAttribute('aria-label',guides[who].poses[i][0]);list.append(b);
  });
 }
 [...list.children].forEach((el,i)=>pressed(el,pose===i));
}
function showPose(){
 const g=guides[who],p=g.poses[pose],pic=samples[who][pose];
 for(const b of $('groups').children)pressed(b,b.dataset.key===who);
 const prompt=currentPrompt();
 text('inspire',storyKey?shoots[storyKey].name:'主题');
 $('inspire').classList.toggle('hasSet',!!storyKey);
 $('inspire').title=storyKey?'更换或移除主题':'选择主题套装';
 showPoseList();
 text('poseGhost',guideOn&&isLive()?'隐藏示范':isLive()?'显示示范':'开相机跟拍');
 text('poseName',prompt?prompt[0]:p[0]);
 text('poseNote',prompt?prompt[1]:p[1]);renderTask();
 for(const id of ['posepic','ghostpic']){const c=$(id);ctx(c).drawImage(pic,0,0,c.width,c.height)}
 pressed('challenge',mission);pressed('poseGhost',guideOn&&isLive());
 hide('ghost',mission||!guideOn||playing||!!owner().base||!videoStream);
 $('poseDemo').setAttribute('aria-label','放大 '+p[0]+' 示范');
}
function thumb(f,index,sel,fn){
 const b=button('',fn,'thumb');pressed(b,sel);b.title='第 '+(index+1)+' 格';
 b.setAttribute('aria-label',b.title+(f?.base?'，已选照片':'，空位'));
 if(f?.base){const c=canvas(320,240);paintPhoto(c,f);b.append(c)}
 else{b.classList.add('empty');b.textContent=num(index)}
 return b;
}
// Before the first shot the strip illustrates the poses. After that it is always the user's roll.
function previewRoll(){return !videoStream&&!count()&&!locks.some(Boolean)}
function roll(){
 const samplesOnly=previewRoll(),filled=count();
 Array.from($('mirrorMeter').children).forEach((lamp,i)=>{
  lamp.classList.toggle('exposed',!!frames[i].base);
  lamp.classList.toggle('current',at===i);
 });
 const g=guides[who];
 text('rollText',samplesOnly?g.tag:'My four cuts');
 text('rollTag',samplesOnly?'04':filled+'/4');
 text('rollHint',samplesOnly?'点小图换动作':filled===4?'四格拍齐了':'已拍 '+filled+' / 4');
 const list=$('stripList');list.replaceChildren();
 list.setAttribute('aria-label',samplesOnly?g.name+'样片，点按换动作':'我的四格，点按切换照片');
 for(let i=0;i<4;i++){
  const f=samplesOnly?{...frames[i],base:samples[who][i],sample:true}:frames[i];
  const b=thumb(f,i,(samplesOnly?pose:at)===i,()=>samplesOnly?choosePose(i):chooseIndex(i));
  if(samplesOnly)b.setAttribute('aria-label','看动作 · '+g.poses[i][0]);
  if(!samplesOnly&&f.base){
   const label=roomEditions[f.booth].short,tag=document.createElement('span');
   tag.textContent=label;tag.className='shotRoom';tag.dataset.owner=f.booth;tag.setAttribute('aria-hidden','true');
   b.title+=' · '+label+'，点按回到拍摄房间';b.setAttribute('aria-label',b.title);
   b.append(tag);
  }
  list.append(b);
 }
}
function updateStrip(){roll();if(exportMode)updatePaper()}
function chooseIndex(i){
 if(playing||busy||!Number.isInteger(i)||i<0||i>3||roomMoving)return;
 if(at!==i&&locks.some(Boolean)){
  const prev=at;
  confirmWith('切到另一格？','第 '+(prev+1)+' 格还有半边没拍完，切换后会松开定格。',()=>{locks=[null,null];chooseIndex(i)},'松开并切换');return;
 }
 if(frames[i].base&&!currentSlot(frames[i])){
  if(!canBrowseRooms()){say('回到普通取景再切换拍照亭。');return}
  changeRoom(rooms.findIndex(r=>r.key===frames[i].booth)-roomIndex,i);return;
 }
 if(at!==i){locks=[null,null];stopRail();invalidateMask()}at=i;pose=i;resetSelection();refresh();
}
function choosePose(i){
 if(busy||playing)return;
 pose=(i+4)%4;
 if(previewRoll()&&at!==pose){at=pose;resetSelection();actbar();updateEdit()}
 syncScenes();controls();showPose();roll();draw();
 if(tab==='filters')showLooks();
}
function preferPet(key){
 if(!isPet(key))return;
 if(!isPet(who)){savedSound=quiet;quiet=true}
 if(frames.some(f=>!f.base&&f.bg)){
  mark();for(const f of frames)if(!f.base)f.bg='';
 }
}
let savedSound=false;
function groupSelect(key){
 if(busy||playing)return;
 if(who!==key&&locks.some(Boolean)){say('先松开这半边，再换一套样片。');return}
 if(storyKey&&isPet(key)!==!!shoots[storyKey].pet){
  confirmWith('切换拍摄对象？','这会移除当前主题的搭配，照片会保留。',()=>{mark();clearStory();resetSelection();groupSelect(key)},'切换');return;
 }
 if(isPet(who)&&!isPet(key))quiet=savedSound;
 preferPet(key);who=key;pose=at;refresh();
}
// Each preset is editable. These coordinates are measured on the example photos.
// No landmarks, tracking data, photo analysis or image uploads are needed.
const kits={
 kpop:{label:'K-pop 应援',demo:'hongdae',filter:9,paper:13,items:[
  [[0,130,391,255,-13],[2,596,89,163,9]],
  [[1,567,392,229,11],[6,81,97,108,-9]],
  [[3,129,412,214,-11],[7,481,117,103,-22]],
  [[5,361,448,375,-3],[8,112,87,106,15]]
 ]},
 seoulhigh:{label:'韩国女高',demo:'yeonnam',filter:1,paper:14,items:[
  [[8,114,95,171,-7],[2,595,421,182,10]],
  [[3,116,413,179,-10],[6,612,92,164,18]],
  [[5,354,447,219,2],[7,637,88,113,8]],
  [[4,595,412,198,9],[1,103,94,126,-12]]
 ]},
 varsityday:{label:'美高',demo:'solo',filter:1,paper:8,items:[
  [[0,'wear'],[1,121,107,195,-11]],
  [[2,582,405,202,14],[5,111,367,212,-17]],
  [[3,541,391,221,9],[4,128,391,213,-9]],
  [[8,138,411,177,-6],[6,603,437,175,2]]
 ]},
 gaozhong:{label:'中国高中',demo:'solo',filter:9,paper:14,items:[
  [[0,'wear'],[1,122,86,181,0]],
  [[2,562,403,179,7],[4,135,428,182,-11]],
  [[3,148,388,259,-12],[6,583,415,143,10]],
  [[5,572,395,213,8],[7,129,117,149,-8],[8,127,422,182,-6]]
 ]},
 backstage:{label:'红毯后台',demo:'velvet',filter:0,paper:15,items:[
  [[0,154,418,243,-8]],[[1,575,407,246,2],[4,103,135,137,0]],
  [[8,111,413,219,-9],[4,164,349,165,0]],[[7,578,425,236,11],[4,96,102,136,0]]
 ]},
 diva:{label:'女明星',demo:'velvet',filter:1,paper:16,items:[
  [[4,'eyes']],[[1,141,395,184,-4],[6,578,432,151,13]],
  [[7,145,403,262,-12]],[[8,126,389,263,-8],[3,'crown']]
 ]},
 millennium:{label:'Y2K',demo:'hongdae',filter:9,paper:13,items:[
  [[4,495,95,118,-18]],[[7,'eyes'],[2,598,444,138,-10]],
  [[5,104,407,186,-9]],[[8,133,416,171,14],[6,128,91,109,-17]]
 ]},
 implant:{label:'赛博',demo:'nightglass',filter:0,paper:17,items:[
  [[0,'optic'],[2,584,438,169,9]],[[4,'cheek'],[6,578,445,149,7]],
  [[8,588,386,142,6]],[[7,144,425,213,-6]]
 ]},
 academy:{label:'延南校园',demo:'yeonnam',filter:1,paper:14,items:[
  [[8,118,416,236,-10]],[[3,595,429,195,8]],[[2,110,435,173,-5]],[[4,377,433,184,-4]]
 ]},
 picnic:{label:'首尔散步',filter:9,paper:8,items:[
  [[0,123,411,206,0]],[[4,590,417,216,-8]],[[1,127,404,199,-7]],[[2,589,420,220,0]]
 ]},
 hand:{label:'手持',filter:1,paper:5,items:[
  [[0,165,432,250,-26]],[[7,601,363,231,10]],[[4,105,358,257,-15]],[[2,552,423,257,20]]
 ]},
 stickers:{label:'果冻滴胶',filter:2,paper:1,items:[
  [[0,93,97,115,-13],[2,630,455,91,8]],[[5,580,83,125,18],[4,82,427,98,-9]],
  [[3,117,422,107,18],[3,601,406,72,-10]],[[1,359,77,148,5],[8,99,435,137,-15]]
 ]},
 wardrobe:{label:'衣橱',filter:1,paper:8,items:[
  [[0,'wear']],[[2,'wear']],[[6,'wear']],[[8,'wear']]
 ]},
 holiday:{label:'圣诞与跨年',filter:11,paper:9,items:[
  [[0,'hat'],[2,620,453,96,6]],[[1,'hat'],[3,616,425,120,0]],
  [[6,'hat'],[4,611,408,157,0]],[[8,107,430,178,0],[5,621,439,128,0]]
 ]},
 lineart:{label:'黑白线条',filter:7,paper:10,items:[
  [[2,'eyes'],[5,619,410,98,3]],[[0,'hat'],[6,109,441,102,0]],
  [[3,'crown'],[5,644,383,93,0]],[[4,'crown'],[8,369,448,152,0]]
 ]},
 varsity:{label:'美式字',filter:8,paper:8,items:[
  [[0,359,459,231,0]],[[1,606,393,151,0]],[[7,161,451,162,0]],[[4,368,457,161,0]]
 ]},
 cyber:{label:'数码收藏',filter:3,paper:2,items:[
  [[0,'eyes'],[8,632,86,103,10]],[[2,547,439,198,-8],[5,403,381,87,-8]],
  [[3,611,441,157,12],[6,120,421,142,-16]],[[8,363,96,125,6],[7,93,435,155,-12]]
 ]},
 punk:{label:'朋克',filter:6,paper:3,items:[
  [[1,'eyes'],[7,655,361,118,-9]],[[3,91,94,141,-18],[8,640,469,77,11]],
  [[5,139,396,260,5],[7,633,459,109,0]],[[4,344,452,211,-7],[8,638,72,90,15]]
 ]},
 ribbon:{label:'芭蕾',filter:1,paper:4,items:[
  [[1,'crown'],[4,73,461,104,-11]],[[0,117,78,132,-13],[5,615,430,123,13]],
  [[7,609,423,154,12],[6,110,404,106,-14]],[[8,580,430,194,14],[0,93,91,128,-12]]
 ]}
};
// Layouts are authored in the same 720 × 540 space as the studio presets.
// The first charm leads, the others answer it from the edge of the picture.
const charmLayouts=[
 [
  [[103,421,162,-12],[633,85,109,8],[196,464,74,8]],
  [[608,422,161,10],[88,81,106,-13],[506,462,75,8]],
  [[121,436,155,2],[635,380,111,14],[555,459,81,-14]],
  [[601,423,169,6],[90,109,124,-9],[184,67,83,8]]
 ],[
  [[607,108,151,16],[91,441,137,-9],[520,57,70,-14]],
  [[110,421,177,-6],[636,409,123,11],[593,479,70,-4]],
  [[104,88,129,-11],[599,419,172,9],[162,165,81,14]],
  [[602,428,169,-7],[121,437,128,-15],[88,95,90,10]]
 ],[
  [[113,430,168,-4],[635,447,117,8],[83,77,97,10]],
  [[609,417,163,10],[99,93,122,-11],[530,461,76,-9]],
  [[116,103,144,-14],[628,85,110,9],[625,446,121,7]],
  [[622,432,145,9],[95,420,146,-12],[161,474,84,13]]
 ],[
  [[101,436,162,-5],[624,86,126,10],[178,357,83,9]],
  [[605,430,174,6],[93,451,124,-7],[639,75,89,7]],
  [[109,412,172,-13],[190,466,90,8],[624,81,120,-11]],
  [[598,407,169,8],[89,95,121,-14],[509,467,89,9]]
 ]
];
function charmPlan(room,edition,frame,compact=false){
 const stickers=room.editions[edition][3][frame];
 if(room.tray==='wardrobe'){
  // One outfit per photo, with the neckline on the portrait, not in a corner.
  const f=frames[frame];
  const eyes=!f.base&&!videoStream&&!f.turn&&!f.flip&&f.zoom===1&&!locks.some(Boolean)&&studioEyes[who]?.[frame];
  const fit=eyes?schoolUniform('wardrobe',...eyes):[360,478,432,0];
  return [[stickers[0],...fit]];
 }
 const slots=charmLayouts[edition%charmLayouts.length][frame];
 return stickers.map((id,j)=>{
  let [x,y,s,a]=slots[j];
  if(room.tray==='varsity'){
   // Keep words apart and give longer phrases more room to stay legible.
   s=[205,130,156,164,148,215,205,166,174][id];
   const left=j?slots[0][0]>360:x<360;
   x=left?s/2+18:720-s/2-18;
   y=y<270?84:456;
   a=clamp(a,-8,8);
  }else if(room.tray==='millennium'){
   s=Math.max(s,j?125:155);
   if(j&&x<360&&slots[0][0]<360)x=720-x;
   if(wires.isPlayer(room.tray,id))y=405;
  }
  if(compact){
   x=x<360?x*.82:720-(720-x)*.82;y=y<270?y*.77:540-(540-y)*.77;s*=.8;
  }
  return [id,x,y,s,a];
 });
}
// New trays also participate in the existing full outfit gallery.
for(const room of rooms){
 const spec=roomEditions[room.key],original=kits[room.rack];
 kits[spec.tray]={label:collections[spec.tray][0],demo:room.sample,filter:original.filter,paper:original.paper,
  items:[0,1,2,3].map(i=>charmPlan(spec,0,i,room.key==='sunday'))};
}
const anchor={
 cat:{eyes:[293,228,240,0],crown:[301,74,137,0]},
 dog:{eyes:[269,202,235,0],crown:[263,68,137,0]},
 duo:{eyes:[269,250,211,-8],crown:[451,108,175,6]},
 pair:{eyes:[224,246,218,-6],crown:[495,69,145,6]},
 solo:{eyes:[366,234,258,-1],crown:[357,72,158,2]},
 group:{eyes:[567,255,188,13],crown:[356,101,145,1]}
};
// Positions in the four art-directed 720 x 540 previews. For a camera or
// upload we only use neutral suggestions. Nothing reads a visitor's face.
const studioEyes={
 velvet:[[361,246,250,-11],[375,172,244,-14],[386,183,233,-7],[369,173,257,-9]],
 nightglass:[[398,173,249,-3],[467,100,208,-6],[359,141,225,-20],[446,134,211,-20]],
 hongdae:[[416,211,245,-17],[391,215,248,-14],[408,260,251,-12],[406,207,314,-25]],
 yeonnam:[[288,191,225,-12],[287,202,224,-4],[296,197,220,-5],[282,192,194,-5]]
};
// Placement in the four source photos only. No face analysis on user photos.
const stageProps={
 1:[[521,171,116,-8,true],[311,183,117,-9,false],[509,137,123,-17,true],[337,223,110,-14,false]],
 4:[[475,208,87,-8,false],[367,157,83,-1,true],[448,158,93,-16,false],[383,188,91,-10,true]],
 7:[[558,416,221,-47,false],[555,415,209,-50,false],[322,374,291,-16,false],[137,409,221,-7,false]]
};
function guideLayout(person,n){
 const eyes=studioEyes[person]?.[n];
 if(!eyes)return anchor[audienceFor(person)];
 return {eyes,crown:[eyes[0]-22,70,193,eyes[3]]};
}
function fitGlasses(pack,id,x,y,size,tilt){
 const dy=worn.box({pack,id,size}).y,angle=tilt*PI/180;
 return [x+dy*Math.sin(angle),y-dy*Math.cos(angle),size,tilt];
}
function schoolUniform(group,x,y,d){
 const size=d*(group==='varsityday'?2.03:1.96);
 // In a 4:3 photo the centre of a uniform may fall below the bottom edge.
 const neckline=propAim(group,0);
 return [x,y+.59*d+(.5-neckline)*size,size,0];
}
function templateLayers(person,theme,n){
 if(!theme)return [];
 return kits[theme].items[n].map(([id,pos,y,size,rot])=>{
  const layout=guideLayout(person,n),[eyeX,eyeY,eyeS,tilt]=layout.eyes;
  const placement={...layout,eyes:fitGlasses(theme,id,eyeX,eyeY,eyeS,tilt),optic:[eyeX-.21*eyeS,eyeY-.21*eyeS*Math.sin(tilt*PI/180),eyeS*.4,tilt],
   cheek:[eyeX+eyeS*.3,eyeY+eyeS*.19,eyeS*.38,tilt]};
  const wear=studentPacks.has(theme)?schoolUniform(theme,eyeX,eyeY,eyeS):[eyeX,eyeY+eyeS*1.61,eyeS*2.09,0],hat=[eyeX,eyeY-eyeS*.72,eyeS*1.3,0];
  const stage=person==='nightglass'&&theme==='implant'?stageProps[id]?.[n]:null;
  const [x,py,s,a,flip=false]=stage||(pos==='wear'?wear:pos==='hat'?hat:typeof pos==='string'?placement[pos]:[pos,y,size,rot]);
  return wires.connect({family:++layerNo,pack:theme,id,template:true,name:collections[theme][id+1],img:sprites[theme][id],angle:a*PI/180,flip,
    strokes:[],rev:0,ax:propPivot(theme,id),ay:propAim(theme,id),
    x:x*2,y:py*2,size:s*2});
 });
}
function outfitGallery(initial){
 if(busy||playing||!canPlaceHere())return;
 if(!availableHere(initial))initial=currentRoom().rack;
 if(locks.some(Boolean)){say('先把这一格拍好，再换整套动作。');return}
 let theme=initial,key=kits[theme].demo===who?who:audienceFor(who);
 const area=document.createElement('div'),tabs=document.createElement('div'),grid=document.createElement('div');
 grid.className='shelfGrid';tabs.className='shelfTabs';area.append(tabs,grid);
 function renderGallery(){
  for(const el of tabs.children)pressed(el,el.dataset.theme===theme);
  grid.replaceChildren();
  const demo=kits[theme].demo;
  grid.classList.toggle('studioStrip',!!demo);
  if(roomPortraits[key])key=demo||audienceFor(key);
  const choices=demo?{[demo]:guides[demo],...commonGuides}:commonGuides;
  for(const [person,g] of Object.entries(choices)){
   const b=button('',()=>{
    key=person;
    for(const el of grid.children)pressed(el,el===b);
   },'shelfChoice');
   const c=canvas(360,1080),p=ctx(c);
   const paper=theme?papers[kits[theme].paper]:papers[0];
   paintPaper(p,360,1080,paper);
   samples[person].forEach((img,i)=>{
    const f={...blank(theme?kits[theme].filter:0,86),base:img,layers:templateLayers(person,theme,i)};
    singlePicture(p,f,17,17+256*i,326,244.5,4);
   });
   if(paper.pattern){p.fillStyle=paper.bg;p.fillRect(42,1036,276,39)}
   p.textAlign='center';p.fillStyle=paper.ink;p.font='italic bold 29px Georgia,serif';p.fillText(g.tag,180,1065);
   b.append(c,document.createTextNode(g.name));pressed(b,person===key);grid.append(b);
  }
 }
 function apply(){
  if(!requireTray(theme)||!canPlaceHere())return;
  const groups=frames.map((f,n)=>currentSlot(f)?[...f.layers.filter(o=>!o.template&&!o.fromShoot),...templateLayers(key,theme,n)]:f.layers);
  if(groups.some(l=>l.length>32)){say('有一格道具太满，请先移除几件。');return}
  mark();clearStory();if(isPet(who)&&!isPet(key))quiet=savedSound;preferPet(key);who=key;pose=at;pack=theme;trayMemory.set(document.body.dataset.booth,theme);styleId=kits[theme].paper;
  frames.forEach((f,n)=>{if(!currentSlot(f))return;f.layers=groups[n];f.film=kits[theme].filter;f.power=86});
  resetSelection();setPanel('props');updatePieces();refresh();
  say('造型已加到'+roomTarget()+'。',2600)
 }
 for(const k of [initial,...traysHere().filter(k=>k!==initial)]){
  const b=button(kits[k].label,()=>{theme=k;renderGallery()});b.dataset.theme=k;
  b.setAttribute('aria-label',kits[k].label+'，'+packScope(k));
  tabs.append(b);
 }
 modal(currentEdition().short+'限定造型',['造型只添加到'+roomTarget()+'。相纸边框整条共用。'],[['应用造型',apply]],area,()=>$('dialog').classList.remove('gallery'));
 $('dialog').classList.add('gallery');renderGallery();
}
function importSamples(key,index,whole){
 if(busy||playing||exportMode)return;
 const half=locks.some(Boolean);
 if(half&&whole){say('先合成这一格，再换整组照片。');return}
 const take=()=>{
  if(half){
   stopCam(false);who=key;pose=index;refresh();capture();return;
  }
  mark();stopCam(false);cancelLocks();resetSelection();invalidateMask();
  if(whole||!count()){
   if(storyKey&&isPet(key)!==!!shoots[storyKey].pet)clearStory();
   if(isPet(who)&&!isPet(key))quiet=savedSound;
   if(!isPet(who)&&isPet(key)){savedSound=quiet;quiet=true}
   who=key;
  }
  frames.forEach((f,i)=>{
   if(!whole&&i!==at)return;
   const photo=samples[key][whole?i:index];
   if(f.base||photo!==samples[who][i])resetCrop(f);
   moveStack(f,currentRoom().key);f.base=photo;f.sample=true;f.fixes=[];f.pet=isPet(key);
   if(f.pet)f.bg='';
  });
  if(whole)at=index;
  pose=index;refresh();
  say(whole?'四张样片已放好，试试滤镜和道具。':'样片已放进第 '+(at+1)+' 格。');
 };
 if(whole&&count())confirmWith('换掉四格里的照片？','这组样片会替换已有的 '+count()+' 张照片。四格将使用'+currentRoom().name+'的道具，原先在其他房间加的贴纸不会带过来。',take,'换成样片');
 else if(!whole&&owner().base)confirmWith('替换第 '+(at+1)+' 格？','其他三格不会变。',take,'替换这张');
 else take();
}
function samplePicker(){
 if(playing||busy||exportMode)return;
 if(locks.every(Boolean)){say('请先合成这一格。');return}
 const half=locks.some(Boolean);
 let key=who,index=pose,whole=!count()&&!half;
 const ordered=[[who,guides[who]],...Object.entries(guides).filter(([k])=>k!==who)];
 const area=document.createElement('div'),mode=document.createElement('div'),tabs=document.createElement('div');
 const grid=document.createElement('div'),note=document.createElement('p');
 area.className='samplePicker';mode.className='sampleMode';tabs.className='sampleGroups';
 mode.hidden=half;area.append(mode,tabs,grid,note);
 const all=button('整组四张',()=>{whole=true;render()}),one=button('单张',()=>{whole=false;render()});
 mode.append(all,one);
 for(const [k,g] of ordered){
  const b=button(g.name,()=>{key=k;render()});b.dataset.key=k;tabs.append(b);
 }
 function select(){
  [...grid.children].forEach((el,i)=>pressed(el,whole?el.dataset.key===key:i===index));
  for(const el of tabs.children)pressed(el,el.dataset.key===key);
  const target=half?'补上另一半':'放入第 '+(at+1)+' 格';
  $('dfoot').lastElementChild.textContent=whole?'用这组'+guides[key].name+'样片':target;
  note.textContent=whole?(count()?'会替换相纸里的照片，下一步可确认。':'把四张样片放进相纸，试试道具、滤镜和排版。'):
   (half?'点击选一张照片，补上还没定格的那一边。':'点选一张样片，其他三格保持不变。');
 }
 function render(){
  pressed(all,whole);pressed(one,!whole);tabs.hidden=whole;
  grid.className=whole?'shelfGrid sampleStrips':'singleSamples';
  grid.replaceChildren();
  if(whole){
   for(const [k,g] of ordered){
    const b=button('',()=>{key=k;select()},'shelfChoice'),c=canvas(256,768),p=ctx(c);
    p.fillStyle='#fff';p.fillRect(0,0,c.width,c.height);
    samples[k].forEach((im,i)=>p.drawImage(im,12,13+i*182,232,174));
    p.font='italic 600 19px Georgia,serif';p.fillStyle='#2e4166';p.textAlign='center';p.fillText(g.tag,128,755);
    b.append(c,document.createTextNode(g.name));b.dataset.key=k;grid.append(b);
   }
  }else{
   samples[key].forEach((im,i)=>{
    const b=button('',()=>{index=i;select()}),c=canvas(432,324);
    ctx(c).drawImage(im,0,0,c.width,c.height);b.append(c);
    b.setAttribute('aria-label',guides[key].poses[i][0]);grid.append(b);
   });
  }
  select();
 }
 modal('用样片',[],[['放入相纸',()=>importSamples(key,index,whole)]],area);
 render();
}
function changePhoto(){
 if(busy||playing||!owner().base)return;
 const options=document.createElement('div');options.className='sourcePicker';
 const pick=(name,from,fn)=>{
  const b=button('',()=>{$('dialog').close();fn()});
  b.append($(from).querySelector('svg').cloneNode(true),document.createTextNode(name));options.append(b);
 };
 pick('重拍这格','cam',()=>{
  if(videoStream)replaceCurrent();
  else if(!navigator.mediaDevices?.getUserMedia)say('当前浏览器不能打开相机。可以从相册换一张。');
  else connect(true,true);
 });
 pick('从相册选','files',()=>{$('file').multiple=false;$('file').click()});
 pick('用样片','shelf',samplePicker);
 modal('换第 '+(at+1)+' 格的照片',[currentSlot(owner())?'这一格的滤镜和手动添加的道具会保留。':'这格会换到'+currentRoom().name+'，原来那间的贴纸不会带过来。'],[],options);
}
function controls(){
 const f=owner(),saved=!!f.base,complete=count()===4,isCam=!!videoStream;
 const freeze=locks.filter(Boolean).length,live=isCam&&!saved,showSplit=!!freeze||splitMode;
 const idle=!isCam&&!saved;
 hide('splitDemo',!idle);pressed('splitDemo',showSplit);
 text('splitDemo',showSplit?'退出分拍':'用样片试试分开拍');
 $('desk').dataset.mode=live?'live':saved?'review':'preview';
 text('source',saved?(f.sample?'AI 样片':'我的照片'):isCam?'正在取景':guides[who].name+'样片');
 text('indexText',num(previewRoll()?pose:at)+' / 04');
 text('cam','打开相机');
 hide('camOff',!isCam||playing);
 hide('undo',!old.length);
 hide('mirror',!live);hide('switchCam',!live);text('mirror',mirrorVideo?'取消镜像':'镜像');
 hide('entryBar',!idle||playing||freeze===2);
 hide('reviewBar',!saved||playing);
 hide('captureBar',saved||playing||(!live&&freeze<2));
 hide('cameraTools',!live||playing);
 hide('locks',saved||playing||!showSplit);
 hide('petBar',!isPet(who)||saved||playing||!!freeze);text('petShot',live?'静音抓拍':'开相机抓拍');
 hide('cancelRow',!playing);hide('lineSettings',!showSplit||!adjustSplit||saved||playing);
 for(const [i,k] of ['lockL','lockR'].entries()){
  pressed(k,!!locks[i]);text(k,locks[i]?(i?'松开右边':'松开左边'):(i?'定住右边':'定住左边'));
 }
 pressed('splitMode',showSplit);text('splitMode',showSplit?'退出分拍':'分开拍');
 pressed('splitSettings',adjustSplit);$('line').value=Math.round(split*100);
 hide('cutLine',saved||playing||!showSplit||(!adjustSplit&&!freeze));$('cutLine').style.left=(split*(railOn?75:100))+'%';
 hide('ghost',mission||!guideOn||playing||saved||!live);
 hide('timerbox',freeze===2);
 text('snap',freeze===2?'合成这一格':freeze?'拍另一半':'拍第 '+(at+1)+' 格');
 text('next',complete?'排版与保存':isCam?'拍下一格':'下一格');
 $('timer').disabled=!live||freeze===2;
 text('series',mission&&deckFor().play>=0&&!count()?'连拍四幕':count()?'连拍剩余':'连拍四格');
 $('series').disabled=count()>=3||!!freeze;hide('series',freeze===2);
 $('captureBar').classList.toggle('combine',freeze===2);
 $('undo').disabled=!old.length||playing||busy;
 hide('halfEdit',!saved);
 $('quickGrab').disabled=busy||playing||waitingForHand;
 $('desk').classList.toggle('running',playing||busy);
 reflectDecor();
 for(const id of ['autoDecor','removeDecor','roomCatalog'])$(id).disabled=playing||busy;
 for(const id of ['roomPrev','roomNext','phoneOpen','help','printTab','clear','shelf','credits','inspire','cam','camOff','files','enlarge','vanityJewel','dayBloom','dayCoffee','nightLamp'])$(id).disabled=playing||busy;
 houseCurtain?.sync({busy:busy||playing,camera:!!videoStream});
 for(const el of document.querySelectorAll('.roll,.panel,#actbar,.stripControls,#entryBar,#reviewBar,#captureBar,.lockrow,#grabBar,#petBar,#lineSettings,#cueStrip'))el.inert=playing||busy;
}
function updateEdit(){
 const f=owner();$('zoom').value=Math.round(f.zoom*100);text('zoomVal',$('zoom').value+'%');
 $('strength').value=f.power;text('strengthVal',String(f.power));pressed('sound',!quiet&&!isPet(who));
 $('sound').disabled=isPet(who);text('sound',isPet(who)?'宠物静音':quiet?'快门声关':'快门声开');
}
function refresh(){
 if(!ready)return;
 if((railOn||waitingForHand)&&(!isLive()||!owner().railCrop&&!waitingForHand))stopRail();
 controls();showPose();roll();actbar();updateEdit();syncScenes();
 if(tab==='filters')showLooks();
 if(exportMode)updatePaper();else{draw();animate()}
}
function rememberRange(el,fn,done){
 let pending=false;
 el.addEventListener('input',()=>{if(!pending){mark();pending=true}fn(Number(el.value));draw()});
 const end=()=>{if(!pending)return;pending=false;updateStrip();if(done)done()};
 el.addEventListener('change',end);el.addEventListener('blur',end);
}
function setPanel(key){
 if(key!=='filters'&&comparing)comparePhoto(false);
 if(key!=='scenery'&&penMode)setPen('');
 if(key!=='props'&&(railOn||waitingForHand))stopRail();
 tab=key;$('desk').dataset.tool=key;for(const b of $('panels').children){const current=b.dataset.panel===key;pressed(b,current);hide(b.dataset.panel,!current)}
 if(tab==='filters')showLooks();if(tab==='edit')updateEdit();
}
function frameChange(fn){mark();fn(owner());refresh()}
function shiftPan(f,x,y){
 const {limX,limY}=fit(baseAt(),f);f.panX=clamp(x,-limX,limX);f.panY=clamp(y,-limY,limY);
}
function cancelLocks(){
 locks=[null,null];splitMode=false;adjustSplit=false;split=.5;
}
function freeze(which){
 if(busy||playing||owner().base)return;
 if(videoStream&&!isLive()){say('相机还在准备中');return}
 mark();resetSelection();
 if(locks[which])locks[which]=null;
 else locks[which]={img:onlyThisView(),sample:!videoStream};
 controls();actbar();draw();
}
function keepHalf(side){
 if(!owner().base)return;
 mark();const f=owner(),img=snapshot(),wasSample=f.sample;
 cancelLocks();locks[side]={img,sample:wasSample};
 moveStack(f,currentRoom().key);f.base=null;f.fixes=[];f.pet=false;if(isPet(who))f.bg='';f.sample=false;resetCrop(f);resetSelection();setPanel('props');refresh();
 say(videoStream?'保留的半边已经定格，准备好就拍。':'另一半可开相机、从相册补，或点一张样片。',4200)
}
function replaceCurrent(){
 if(!owner().base)return;
 mark();const f=owner();moveStack(f,currentRoom().key);f.base=null;f.fixes=[];f.pet=false;if(isPet(who))f.bg='';f.sample=false;resetCrop(f);cancelLocks();resetSelection();refresh();
 if(!videoStream)say('开相机或导入照片，在'+currentRoom().name+'重拍这一格。');
}
function dropCurrent(){
 mark();frames[at]=blank();cancelLocks();resetSelection();refresh();say('已移出这格，可撤销。');
}
function stopCam(render=true){
 stopRail();invalidateMask();wideCamera=null;
 requestNo++;const s=videoStream;videoStream=null;
 if(s)s.getTracks().forEach(t=>t.stop());
 $('stream').srcObject=null;cancelAnimationFrame(tickNo);tickNo=0;
 if(render&&ready)refresh();
}
async function startCam(switching=false){
 if(busy||playing)return;
 if(!navigator.mediaDevices?.getUserMedia){say('当前窗口不能开相机，请用浏览器直接打开页面，或从相册导入。',5600);return}
 if(owner().base&&!switching&&count()===4){
  confirmWith('重拍这一格？','四格已满。相机打开后会清出第 '+(at+1)+' 格，可撤销。',()=>connect(true),'打开相机');return;
 }
 await connect(false);
}
async function connect(replace,exact=false){
 if(busy||playing)return;
 stopCam(false);const id=++requestNo;
 text('cam','取消连接');$('cam').onclick=()=>{stopCam(false);$('cam').onclick=camButton;controls();draw()};
 try{
  const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:front?'user':'environment'},width:{ideal:1920},height:{ideal:1440}}});
  if(id!==requestNo||document.hidden||exportMode){s.getTracks().forEach(t=>t.stop());return}
  videoStream=s;const v=$('stream');v.srcObject=s;v.muted=true;
  await v.play();if(id!==requestNo)return;
  mirrorVideo=(s.getVideoTracks()[0].getSettings?.().facingMode|| (front?'user':'environment'))==='user';
  if(owner().base){
   const n=nextFree();
   if(n!==undefined&&!exact){at=n;if(!guideOn)pose=n;cancelLocks()}
   else if(replace)replaceCurrent();
  }
  resetSelection();
  s.getVideoTracks()[0].onended=()=>{if(videoStream===s){cancelCapture();stopCam();say('相机已断开，可以重新打开。')}};
  refresh();
 }catch(err){
  if(id===requestNo){stopCam(false);say(err.name==='NotAllowedError'?'没有取得相机权限。可以继续用相册，或在浏览器中允许摄像头。':'没有打开镜头，请关闭占用相机的应用，或使用相册。',5500)}
 }finally{$('cam').onclick=camButton;refresh()}
}
function camButton(){if(videoStream)stopCam();else startCam()}
function initAudio(){
 if(quiet)return;
 try{if(!loadedAudio)loadedAudio=new (window.AudioContext||window.webkitAudioContext)();
 if(loadedAudio.state==='suspended')loadedAudio.resume().catch(()=>{})}catch(_){}
}
function shutterSound(){
 const a=loadedAudio;if(quiet||!a||a.state!=='running')return;
 const buf=a.createBuffer(1,Math.floor(a.sampleRate*.1),a.sampleRate),line=buf.getChannelData(0);
 for(let i=0;i<line.length;i++){const t=i/a.sampleRate;line[i]=(Math.random()*2-1)*(.22*Math.exp(-130*t)+(t>.042 ? .15*Math.exp(-100*(t-.042)):0))}
 const node=a.createBufferSource();node.buffer=buf;node.connect(a.destination);node.start();
}
function fire(){
 if(isPet(who))return;
 shutterSound();$('flash').classList.remove('fire');void $('flash').offsetWidth;$('flash').classList.add('fire');
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function cancelCapture(){
 seqId++;playing=false;hide('countdown');text('cancelSeries','停一下');if(ready)refresh();
}
function noticeCue(){
 if(mission)return tellTask();
 const p=guides[who].poses[pose],cue=currentPrompt();return cue?cue[1]:p[0];
}
function storeShot(){
 mark();
 const f=owner(),frozen=locks.filter(Boolean),usesSample=frozen.some(l=>l.sample)||(!videoStream&&frozen.length<2);
 if(railOn)drawWide();
 f.layers=layersInHand(f,true).map(wires.freeze);
 f.fixes=[];f.base=snapshot();f.pet=isPet(who);if(f.pet)f.bg='';f.sample=usesSample;invalidateMask();resetCrop(f);cancelLocks();fire();resetSelection();
}
async function capture(series=false){
 if(!ready||playing||busy||roomMoving||owner().base||exportMode||!currentSlot(owner()))return;
 if(videoStream&&!isLive()){say('稍等一下，相机正在准备。');return}
 if(series&&(!videoStream||locks.some(Boolean)))return;
 if(!videoStream&&locks.length&&locks.some(l=>l&&!l.sample)&&!locks.every(Boolean)){
  confirmWith('用样片补另一半？','现在镜头没有打开。你也可以关掉这条提示，改用相机或相册。',()=>startCapture(false),'确认使用样片');return;
 }
 await startCapture(series);
}
async function startCapture(series){
 comparePhoto(false);initAudio();playing=true;const seq=++seqId;
 const n=series?4-count():1;resetSelection();refresh();
 for(let round=0;round<n;round++){
  if(seq!==seqId)return;
  let delay=(!videoStream||locks.every(Boolean))?0:Number($('timer').value);
  if(series)delay=Math.max(3,delay);
  if(mission&&isLive()&&!locks.every(Boolean)){
   const task=currentTask();
   if(task.covered||task.play||series)delay=Math.max(5,delay);
  }
  if(!delay&&mission)tellTask();
  if(delay>0){
   hide('countdown',false);text('hintBig',noticeCue());
   for(let t=delay;t>=1;t--){
    if(seq!==seqId)return;
    text('bigNum',String(t));await wait(1000)
   }
  }
  if(seq!==seqId)return;
  if(document.hidden||(videoStream&&!isLive())){cancelCapture();say('拍摄已暂停，拍好的照片保留在本页。');return}
  hide('countdown');storeShot();refresh();
  if(round+1<n){
   await wait(730);if(seq!==seqId)return;
   at=nextFree();pose=at;refresh();
  }
 }
 playing=false;refresh();
 if(count()===4){stopCam();say('四格拍齐了。现在可以调相纸、写留言或重拍。')}
}
function capImage(img,max=2160){
 const [w,h]=sourceSize(img),ratio=Math.min(1,max/Math.max(w,h));
 const c=canvas(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)));
 ctx(c).drawImage(img,0,0,c.width,c.height);return c;
}
async function decodeFile(file,limit=2160){
 if(!file||file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name))throw new Error('unsupported');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});
  return capImage(img,limit);
 }finally{URL.revokeObjectURL(url)}
}
async function importPhotos(input){
 const files=Array.from(input.files);input.value='';
 if(!files.length||busy||playing||exportMode)return;
 const positions=[at,...[1,2,3].map(j=>(at+j)%4).filter(i=>!frames[i].base)];
 if(owner().base&&files.length>1&&count()<4)positions.shift();
 let targets=positions.slice(0,files.length);
 const load=async()=>{
  if(playing||busy)return;
  busy=true;controls();let good=0;
  try{
   const pics=[];
   for(let i=0;i<targets.length;i++){
    try{pics.push(await decodeFile(files[i]))}catch(_){}
   }
   if(!pics.length){say('照片没能打开，请换一张 JPG、PNG 或 WebP。');return}
   mark();const orig=at;
   pics.forEach((pic,j)=>{
    const i=targets[j],f=frames[i];moveStack(f,currentRoom().key);f.fixes=[];f.base=pic;f.pet=isPet(who);if(f.pet)f.bg='';f.sample=false;resetCrop(f);
    if(i===orig&&locks.some(Boolean)){
     const a=canvas(W,H),b=ctx(a);cover(b,pic,f);
     locks.forEach((l,k)=>{if(l){b.save();b.beginPath();b.rect(k?W*split:0,0,(k?1-split:split)*W,H);b.clip();b.drawImage(l.img,0,0);b.restore();f.sample=f.sample||l.sample}});
     f.base=a;
    }
    good++;
   });
   cancelLocks();at=targets[0];pose=at;resetSelection();if(count()===4)stopCam(false);
   say('放入 '+good+' 张照片'+(good<files.length?'，其余未放入，可选中单格替换。':'，构图可在「调整」里调整。'),3900);
  }finally{busy=false;refresh()}
 };
 if(locks.every(Boolean)){say('两边都已经锁定，请先松开要替换的一边。');return}
 if(targets.some(i=>frames[i].base))confirmWith('换掉这张照片？',currentSlot(owner())?'保留这格的道具，替换底片。其他格不会动。':'这格会换到'+currentRoom().name+'，原来那间的贴纸不会带过来。',load,'换照片');
 else await load();
}


// The editor is a viewport dock. Its placeholder below the mirror only makes
// room for the shutter. An open hint, hand rail or task can never push it down.
const pocketDock=matchMedia('(max-width:700px), (max-height:520px)');
let editingLayer=null,copyOpen=false,rotateOpen=false,dockFrame=0,revealDock=false;
function layoutDock(){
 dockFrame=0;
 const bar=$('actbar'),slot=$('toolSlot'),showPhoto=revealDock;
 revealDock=false;
 if(bar.hidden||$('desk').hidden)return;
 const compact=pocketDock.matches;
 if(slot.hidden!==compact)slot.hidden=compact;
 const glass=$('view').getBoundingClientRect(),w=document.documentElement.clientWidth,h=innerHeight;
 const sheetWidth=Math.round(glass.width)+'px';
 if(bar.style.getPropertyValue('--tool-width')!==sheetWidth)bar.style.setProperty('--tool-width',sheetWidth);
 const bw=bar.offsetWidth,bh=bar.offsetHeight;
 const height=bh+'px';
 if(document.body.style.getPropertyValue('--tool-height')!==height)document.body.style.setProperty('--tool-height',height);
 const x=compact?w/2:clamp(glass.left+glass.width/2,bw/2+9,w-bw/2-9);
 // When the photo is scrolled away keep the tools reachable at the foot of
 // the window. On a phone the thumb controls always occupy that same place.
 const bottom=compact||glass.bottom<24?0:Math.max(0,Math.floor(h-slot.getBoundingClientRect().top-bh));
 bar.style.setProperty('--tool-x',Math.round(x)+'px');
 bar.style.setProperty('--tool-y',bottom+'px');
 const box=bar.getBoundingClientRect(),nav=$('roomNav'),room=nav.getBoundingClientRect();
 nav.classList.toggle('dockOverlap',room.width>0&&room.bottom>box.top-6&&room.top<box.bottom+6&&room.right>box.left-6&&room.left<box.right+6);
 // A tap on a tray below the fold may start with the lens out of view. Move
 // the page only enough to expose it, and never under a finger or mouse drag.
 if(!showPhoto||gesture||partDrag||points.size)return;
 const top=14,limit=box.top-14;
 const dy=glass.top<top?glass.top-top:glass.bottom>limit?Math.min(glass.bottom-limit,glass.top-top):0;
 if(Math.abs(dy)>1)window.scrollBy({top:Math.round(dy),behavior:'instant'});
}
function queueDock(reveal=false){
 if($('actbar').hidden||$('desk').hidden)return;
 revealDock=revealDock||reveal;
 if(!dockFrame)dockFrame=requestAnimationFrame(layoutDock);
}
function watchDock(){
 const move=()=>queueDock(),resize=()=>queueDock(true);
 window.addEventListener('scroll',move,{passive:true});
 window.addEventListener('resize',resize,{passive:true});
 window.visualViewport?.addEventListener('resize',resize,{passive:true});
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(move);
  for(const id of ['view','actbar','roomNav'])observer.observe($(id));
 }
}
// Degrees shown in the dock, radians in the photo layer. Keep both ends
// of the slider selectable, including a half turn reached in either direction.
const normalDegrees=v=>v>180||v< -180?((v+180)%360+360)%360-180:v;
const layerDegrees=o=>normalDegrees(Math.round(o.angle*180/PI));
function angleUI(o){
 const angle=layerDegrees(o);
 if(Number($('objAngle').value)!==angle)$('objAngle').value=angle;
 text('degrees',angle+'°');$('objAngle').setAttribute('aria-valuetext',angle+' 度');
 $('turnZero').disabled=Math.abs(o.angle)<1e-8;
}
function turnStep(n){
 const o=chosen();if(!o)return;
 objectChange(layer=>{layer.angle=(n?normalDegrees(layerDegrees(layer)+n):0)*PI/180});
}
function actbar(){
 const o=chosen(),visible=!!o&&!playing&&!exportMode,changed=o!==editingLayer;
 const opening=visible&&$('actbar').hidden;
 if(changed){editingLayer=o;copyOpen=rotateOpen=eraser=false}
 if((!visible||!eraser)&&!$('propBrushTip').hidden)hideBrushTip();
 const bar=$('actbar'),barHidden=!visible;
 if(bar.hidden!==barHidden)bar.hidden=barHidden;
 const slotHidden=!visible||pocketDock.matches;
 if($('toolSlot').hidden!==slotHidden)hide('toolSlot',slotHidden);
 $('stage').style.cursor=penMode||eraser?'crosshair':o?'move':owner().zoom>1?'grab':'default';
 if(!visible){
  revealDock=false;$('roomNav').classList.remove('dockOverlap');return;
 }
 text('objName',o.name);$('objSize').value=o.size;
 hide('wireTools',!o.wire);
 const others=currentSlot(owner())?thisRoomSlots()-1:0;
 hide('passObj',at===3||!currentSlot(frames[at+1]));
 $('copyObj').disabled=others<1;
 $('copyObj').title=others?'只复制到本间的其他格':'本间没有其他格可复制';
 text('allObj',others===3?'复制到四格':'复制到本间其他格');
 hide('objSettings',eraser||copyOpen||rotateOpen);hide('brushOptions',!eraser);hide('otherObj',!copyOpen);
 hide('angleOptions',!rotateOpen);$('rotateObj').setAttribute('aria-expanded',String(rotateOpen));
 if(rotateOpen)angleUI(o);
 $('copyObj').setAttribute('aria-expanded',String(copyOpen));
 pressed('brush',eraser);text('brush',eraser?'退出擦除':'局部擦除');
 $('brush').title=eraser?'返回道具大小和位置调整':'在道具上涂抹，露出被挡住的部分';
 $('undoStroke').disabled=!o.strokes.length;
 $('unbrush').disabled=!o.strokes.length;
 if(opening||changed)queueDock(true);
}
function ensureView(){
 if(!$('actbar').hidden){queueDock(true);return}
 if(innerWidth>900)return;
 const r=$('view').getBoundingClientRect();
 if(r.top<0||r.bottom>innerHeight-80)window.scrollTo(0,Math.max(0,scrollY+document.querySelector('.sourcebar').getBoundingClientRect().top-5));
}
// [size, suggested centre x/y, optional drag pivot x/y] in a 720 × 540 photo.
// Pointer dragging and the in-air prop rail use the same pivot.
const trayLayout={
 kpop:[
  [242,164,391,0.5,0.77],[211,565,387,0.5,0.8],[178,589,102],
  [207,151,392,0.21,0.62],[155,287,249],[362,360,436],
  [124,582,405],[103,471,89],[157,559,400]
 ],
 seoulhigh:[
  [447,360,548,0.5,0.145],[129,360,405],[202,555,410],
  [145,162,410,0.51,0.72],[192,555,406,0.54,0.73],[231,362,445],
  [169,117,101],[132,579,437],[177,580,95]
 ],
 varsityday:[
  [473,361,581,0.5,0.13],[235,154,119,0.13,0.61],[196,558,406,0.5,0.78],
  [227,510,318,0.45,0.82],[233,154,380,0.5,0.87],[244,551,376,0.51,0.84],
  [147,115,441],[159,595,418],[173,154,387,0.3,0.72]
 ],
 gaozhong:[
  [475,360,550,.5,.166],[194,134,78],[188,551,413,.53,.72],
  [274,163,380,.153,.855],[184,138,421,.35,.58],[199,558,394,.5,.72],
  [135,524,400],[125,575,100],[201,143,410,.51,.21]
 ],
 backstage:[
  [255,190,399,.29,.79],[256,558,390,.64,.76],[227,155,399,.31,.78],
  [212,555,410,.24,.59],[187,570,111],[346,360,173],
  [203,163,390,.34,.69],[278,540,394,.48,.79],[219,156,405,.22,.73]
 ],
 diva:[
  [80,493,310],[141,480,374,.41,.75],[331,202,392],[204,351,80],
  [230,360,219],[524,355,524],[183,552,405,.35,.8],
  [281,178,391,.26,.74],[267,551,386,.5,.74]
 ],
 millennium:[
  [253,207,272,.4,.75],[344,360,170],[157,549,410,.31,.77],
  [184,177,411,.19,.62],[121,476,90],[154,146,397,.6,.76],
  [107,245,102],[224,360,218],[163,553,380,.31,.75]
 ],
 implant:[
  [95,310,211],[162,222,234],[185,548,389,.25,.61],
  [214,177,401,.5,.72],[110,435,267],[249,360,220],
  [177,515,413,.25,.65],[249,189,390,.37,.72],[139,568,372]
 ],
 academy:[
  [142,362,447],[342,360,168],[191,175,402,.33,.69],
  [168,551,409,.48,.73],[185,179,412,.22,.7],[209,550,416,.31,.74],
  [136,211,414,.26,.76],[264,339,87],[236,541,395,.46,.79]
 ]
};
const propPivot=(group,i)=>trayLayout[group]?.[i]?.[3]??.5;
const isClothing=(group,i)=>group==='wardrobe'||(i===0&&['seoulhigh','varsityday','gaozhong'].includes(group));
function defaultSize(group,i){
 const plan=trayLayout[group]?.[i]||worn.plan(group,i);
 if(plan)return plan[0]*2;
 const list={picnic:[372,355,397,281,445,424,360,295,460],wardrobe:Array(9).fill(845),lineart:[463,330,403,248,263,178,168,520,224],holiday:[411,460,197,194,240,192,321,413,253],varsity:Array(9).fill(351),hand:[475,440,485,390,470,420,455,420,390],punk:[435,365,320,215,245,545,397,168,192],cyber:[373,570,312,238,293,158,182,312,174],ribbon:[270,365,464,370,196,184,200,225,278]};
 return (list[group]?.[i]||214)*(audienceFor(who)==='solo'?1.15:who==='group' ? .82:1);
}
function propAim(group,i){
 if(trayLayout[group])return trayLayout[group][i][4]??.5;
 if(group==='picnic')return [.71,.68,.75,.64,.78,.83,.58,.76,.86][i];
 if(group==='hand')return [.72,.73,.76,.71,.72,.73,.68,.73,.72][i];
 return group==='wardrobe' ? .195 : .5;
}
function placeInPortrait(o,plan){
 // A precise position only for our own unedited sample sheet. A camera shot
 // always starts from the general placement and can be dragged immediately.
 const {pack:g,id:i}=o,f=owner();
 o.x=plan[1]*2;o.y=plan[2]*2;
 if(f.flip||f.turn||f.zoom!==1||locks.some(Boolean))return;
 const frame=baseAt();
 const key=Object.keys(studioEyes).find(k=>samples[k].includes(frame));
 if(!key)return;
 const n=samples[key].indexOf(frame),[x,y,d,tilt]=studioEyes[key][n];
 const set=(cx,cy,s,a=0)=>Object.assign(o,{x:cx*2,y:cy*2,size:s*2,angle:a*PI/180});
 const rad=tilt*PI/180;
 // Shift in the tilted subject's local axes to keep the bridge or the cups
 // aligned with the eyes. Only the bundled examples have these coordinates.
 const relative=(dx,dy,s)=>set(x+d*(dx*Math.cos(rad)-dy*Math.sin(rad)),y+d*(dy*Math.cos(rad)+dx*Math.sin(rad)),d*s,tilt);
 if(worn.isGlasses(g,i))set(...fitGlasses(g,i,x,y,d*1.08,tilt));
 if((i===1&&['academy','millennium','cyber'].includes(g))||(g==='backstage'&&i===5))relative(0,-.16,1.46);
 if((g==='holiday'&&i===1)||(g==='ribbon'&&i===2)||(g==='punk'&&i===0)){
  const size=g==='punk'?1.08:1.05;
  relative(0,-.52,size);
 }
 if(g==='lineart'&&i===1)relative(0,.22,.7);
 if(g==='kpop'&&i===4)relative(-.3,.17,.68);
 if(g==='kpop'&&i===7)relative(.4,-.48,.41);
 if(g==='seoulhigh'&&i===1)relative(0,.81,.54);
 if(isClothing(g,i))set(...schoolUniform(g,x,y,d));
 if(g==='diva'&&i===3)set(x-25,73,d*.88,tilt);
 if(g==='diva'&&i===0)set(x+d*.51,y+74,d*.33);
 if(g==='implant'&&i===0)set(x-d*.2,y-Math.sin(tilt*PI/180)*d*.2,d*.41,tilt);
 if(g==='implant'&&i===4)set(x+d*.29,y+d*.18,d*.42,tilt);
 if(g==='implant'&&i===1)set(x-.64*d,y+34,d*.65,tilt);
 if(g==='academy'&&i===7)set(x-49,78,241,tilt);
 if(key==='yeonnam'&&g==='academy'&&i===0)set(...[[545,455,146,-9],[215,493,139,-5],[575,484,148,-10],[158,487,137,9]][n]);
 if(key==='hongdae'&&g==='millennium'){
  if(i===4||i===6)set(...[[489,76,104,-23],[454,88,103,-21],[482,141,102,-26],[453,69,115,9]][n]);
  if(i===0)set(232,280,258,-9);
 }
 if(key==='nightglass'&&g==='implant'&&stageProps[i]){
  const [cx,cy,s,a,flip]=stageProps[i][n];set(cx,cy,s,a);o.flip=flip;
 }
}
function newProp(group,i,x,y,custom=null,label='自己的道具'){
 const aim=propAim(group,i),pivot=propPivot(group,i);
 const size=custom?365:defaultSize(group,i),plan=trayLayout[group]?.[i]||worn.plan(group,i);
 const o={family:++layerNo,pack:group,id:i,name:custom?label:collections[group][i+1],img:custom||sprites[group][i],angle:0,flip:false,strokes:[],rev:0,size,ax:pivot,ay:aim,
 x:clamp((x??(W*.5+(owner().layers.length%3-1)*58))-(pivot-.5)*size,0,W),
 y:clamp((y??H*(isClothing(group,i) ? .64:aim>.5 ? .7:.46))-(aim-.5)*size,0,isClothing(group,i)?H*1.53:H)};
 if(plan&&x==null&&y==null)placeInPortrait(o,plan);
 if(group==='cyber'&&i===7&&x==null&&y==null)Object.assign(o,{x:300,y:795,size:318});
 if(x==null&&y==null&&!plan&&!isClothing(group,i)&&!charmTrays.has(group)&&!(group==='cyber'&&i===7)){
  // Keep hand props and small decals out of the middle of a portrait.
  const side=owner().layers.length%2?1:-1,high=group==='varsity'||group==='stickers';
  const [cx,cy]=safeCharmCorner(360+side*218,high?108:401,o.size/2,owner().layers);
  o.x=cx*2;o.y=cy*2;
 }
 if(x==null&&y==null&&charmTrays.has(group)){
  const [cx,cy,s,a]=charmLayouts[i%4][at][i%2];
  const compact=audienceFor(who)!=='solo';
  const [px,py]=safeCharmCorner(cx,cy,s,owner().layers);
  o.x=px*2;o.y=py*2;o.size=s*(compact?1.6:2);o.angle=a*PI/180;
 }
 return wires.connect(o);
}
// The only possible hand edit is an additional prop from the shelf. All
// placed layers stay untouched until the regular pointer editor selects one.
function layersInHand(f,shutter=false){
 const list=f.layers;
 if(!railOn||!held||!palm||held.frame!==f||palm.x>=W||list.length>=32)return shutter?list.slice():list;
 return [...list,shutter?cloneLayer(wires.freeze(held.prop)):held.prop];
}
function putObject(group,i,x,y,custom=null,label='自己的道具'){
 if(busy||playing||roomMoving||exportMode||!requireTray(group)||!canPlaceHere())return;
 if(owner().layers.length>=32){say('这一格已经有 32 个道具了，先挪走几个吧。');return}
 mark();const o=newProp(group,i,x,y,custom,label);
 // A tap places a pair, a drag places a single earring. Each remains movable.
 if(group==='diva'&&i===0&&x==null&&owner().layers.length<31){
  const mate=newProp(group,i,204*2,310*2);mate.flip=true;mate.size=o.size;
  const n=samples.velvet.indexOf(baseAt()),f=owner();
  if(n>=0&&!f.flip&&!f.turn&&f.zoom===1&&!locks.some(Boolean)){
   const [lx,ly,rx,ry]=[[278,345,496,291],[298,339,523,278],[295,321,519,284],[282,312,510,281]][n];
   mate.x=lx*2;mate.y=ly*2;o.x=rx*2;o.y=ry*2;o.size=mate.size=142;
  }
  owner().layers.push(mate);say('两只耳坠能分开挪。想戴单边，直接从架子拖一只就好。',3800);
 }
 owner().layers.push(o);selected=owner().layers.length-1;eraser=false;actbar();draw();updateStrip();ensureView();
 if(isClothing(group,i))say('把领口对准肩膀，双指缩放或拖「大小」调节。');
 if(o.wire)say('把白色耳塞拖到耳边，试着拨一下线。',2600);

}
function objectChange(fn){
 const o=chosen();if(!o||playing||busy)return;mark();fn(o);o.rev++;actbar();draw();updateStrip()
}
function passLayer(everywhere){
 const o=chosen();if(!o||playing||busy||(!everywhere&&at===3))return;
 if(!canPlaceHere()||!requireTray(o.pack))return;
 const targets=(everywhere?[0,1,2,3]:[at+1]).filter(i=>i!==at&&currentSlot(frames[i]));
 if(!targets.length){say('只能复制到同一间拍照亭的格子。');return}
 if(targets.some(i=>frames[i].layers.length>=32&&!frames[i].layers.some(l=>l.family===o.family))){
  say('下一格道具太多了，先挪走一件。');return;
 }
 mark();
 for(const i of targets){
  const list=frames[i].layers,j=list.findIndex(l=>l.family===o.family),twin=cloneLayer(o);
  if(!everywhere){
   const opposite=o.x>=W/2 ? .26 : .74;
   twin.x=clamp(Math.abs(o.x-W/2)<.11*W ? opposite*W : W-o.x,40,W-40);
   twin.angle=-o.angle;
  }
  twin.strokes=[];
  if(j<0)list.push(twin);else list[j]=twin;
 }
 copyOpen=false;actbar();updateStrip();
 say(everywhere?'已复制到本间另外 '+targets.length+' 格。':'已递到第 '+(at+2)+' 格的另一边。需要时可以在那一格局部擦除。');
}
async function addPersonal(input){
 const f=input.files[0];input.value='';if(!f||busy||playing)return;
 try{
  const img=await decodeFile(f,1250),s=Math.max(img.width,img.height),tile=canvas(s,s);
  ctx(tile).drawImage(img,(s-img.width)/2,(s-img.height)/2);
  putObject('own',0,null,null,tile,'自带道具')
 }catch(_){say('道具打不开。可以选带透明底的 PNG、WebP 或普通照片。')}
}
let partDrag=null,scrollId=0;
const onStage=(x,y)=>{const r=$('stage').getBoundingClientRect();return {x:(x-r.left)/r.width*W,y:(y-r.top)/r.height*H,in:x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}};
function stopPart(){
 partDrag=null;cancelAnimationFrame(scrollId);document.body.classList.remove('dragging');hide('float');
}
function scrollUp(){
 if(!partDrag||innerWidth>740)return;
 const r=$('view').getBoundingClientRect();
 if(partDrag.moved&&r.top<5&&partDrag.y<Math.min(180,innerHeight*.34))window.scrollBy(0,-Math.min(18,6-r.top));
 scrollId=requestAnimationFrame(scrollUp);
}
// Show the same connected earbuds on the shelf and in the hand rail.
// The drag preview keeps the original drag pivot on the player, off-centre in this thumbnail.
const wiredThumbs=new Map(),deckIcon={edge:948,x:277,y:564,size:744};
function shelfImage(key,i){
 const image=sprites[key][i];
 if(!wires.isPlayer(key,i))return image;
 if(!wiredThumbs.has(key)){
  const tile=canvas(420,420),b=ctx(tile);
  b.scale(420/deckIcon.edge,420/deckIcon.edge);
  const model=wires.connect({pack:key,id:i,img:image,angle:0,flip:false,strokes:[],rev:0,...deckIcon});
  paintLayer(b,model);wiredThumbs.set(key,tile);
 }
 return wiredThumbs.get(key);
}
function pieceEvents(b,i,key){
 let suppress=false;
 b.oncontextmenu=e=>e.preventDefault();
 b.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||playing||busy)return;
  suppress=false;
  partDrag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,moved:false};
  b.setPointerCapture(e.pointerId);
  const c=$('float');ctx(c).clearRect(0,0,c.width,c.height);ctx(c).drawImage(shelfImage(key,i),0,0,c.width,c.height);
  scrollUp();
 });
 b.addEventListener('pointermove',e=>{
  const p=partDrag;if(!p||p.id!==e.pointerId)return;
  p.x=e.clientX;p.y=e.clientY;
  if(!p.moved&&Math.hypot(p.x-p.sx,p.y-p.sy)<5)return;
  p.moved=true;document.body.classList.add('dragging');
  const c=$('float'),r=$('stage').getBoundingClientRect();
  let s=clamp(r.width*defaultSize(key,i)/W,54,280),ax=propPivot(key,i),ay=propAim(key,i);
  if(wires.isPlayer(key,i)){
   const {x,y,size,edge}=deckIcon;
   ax=(x+(ax-.5)*size)/edge;ay=(y+(ay-.5)*size)/edge;s*=edge/size;
  }
  c.style.width=c.style.height=s+'px';
  c.style.transform='translate(-'+ax*100+'%,-'+ay*100+'%)';
  c.style.left=e.clientX+'px';c.style.top=e.clientY+'px';hide('float',false);
 });
 b.addEventListener('pointerup',e=>{
  const p=partDrag;if(!p||p.id!==e.pointerId)return;
  suppress=true;stopPart();const drop=onStage(e.clientX,e.clientY);
  if(!p.moved)putObject(key,i);
  else if(drop.in)putObject(key,i,drop.x,drop.y);
  else say('松手时放在照片里，或点一下道具再挪位置。');
 });
 b.onpointercancel=stopPart;b.onlostpointercapture=()=>{if(partDrag)stopPart()};
 b.onclick=e=>{if(e.detail===0||!suppress)putObject(key,i);suppress=false};
}
// A batch belongs to the layers, so undo, a new roll and single-sticker
// deletion all use the photo editor's normal state. No flattening on capture.
// These mini sets stay at the edges. Clothes, headsets and collars are
// manual wearables, never placed on an unknown face by the decorate button.
const studentEditions={
 kpop:{short:'K-pop 应援',tray:'kpop',editions:[
  [null,null,'演唱会入场',[[0,2],[1,6],[3,8],[5,7]]],
  [null,null,'安可现场',[[5,6],[0,7],[1,2],[8,0]]],
  [null,null,'追星手账',[[7,8],[2,6],[8,3],[0,1]]],
  [null,null,'前排直拍',[[3,7],[0,8],[2,5],[1,6]]]
 ]},
 seoulhigh:{short:'韩国女高',tray:'seoulhigh',editions:[
  [null,null,'放学去吃炒年糕',[[8,6],[2,7],[3,6],[4,8]]],
  [null,null,'樱花开学日',[[6,1],[2,6],[7,3],[8,2]]],
  [null,null,'午休铃响',[[3,1],[5,6],[4,3],[2,7]]],
  [null,null,'社团值日生',[[8,2],[7,1],[6,4],[3,8]]]
 ]},
 varsityday:{short:'美高',tray:'varsityday',editions:[
  [null,null,'主场比赛日',[[1,2],[4,5],[2,3],[5,1]]],
  [null,null,'毕业年鉴',[[8,1],[7,4],[6,2],[8,6]]],
  [null,null,'放学后的球场',[[6,7],[2,5],[1,3],[2,6]]],
  [null,null,'啦啦队集合',[[3,4],[5,1],[4,2],[1,8]]]
 ]},
 gaozhong:{short:'中国高中',tray:'gaozhong',editions:[
  [null,null,'课间十分钟',[[1,6],[4,2],[3,5],[5,7]]],
  [null,null,'下楼打球',[[3,6],[5,8],[8,3],[3,7]]],
  [null,null,'同桌的纸条',[[7,4],[6,1],[4,7],[2,5]]],
  [null,null,'放学一起走',[[8,1],[4,6],[5,8],[7,5]]]
 ]}
};
// Pair opposite sides of a rotating ring. With nine stickers this gives
// four non-overlapping pairs per strip and 36 unique pairs over nine strips.
// The starting order sets the first four compositions.
function pairRounds(ring){
 const n=ring.length;
 return ring.map((_,k)=>[1,2,3,4].map(d=>[ring[(k+d)%n],ring[(k+n-d)%n]]));
}
// Curate the pairings for sets like cat ears and whiskers. Move on by a
// strip at a time, so consecutive strips don't repeat the same four pairs.
function styledRounds(looks){
 return looks.map((_,k)=>[0,1,2,3].map(i=>looks[(4*k+i)%looks.length]));
}
const shelfRounds={
 millennium:pairRounds([1,0,3,8,5,7,4,6,2]),
 varsity:pairRounds([6,0,1,5,2,7,3,4,8]),
 stickers:pairRounds([3,0,5,6,7,8,4,2,1]),
 hand:styledRounds([[0,4],[7,1],[3,5],[8,2],[6,1],[7,8],[4,5],[2,3],[0,6]]),
 academy:styledRounds([[4,2],[3,6],[5,0],[8,1],[7,6],[4,8],[3,5],[1,2],[0,6]]),
 picnic:styledRounds([[0,5],[3,2],[6,4],[1,8],[5,7],[0,6],[1,3],[4,8],[2,0]]),
 backstage:styledRounds([[0,2],[1,4],[3,6],[8,7],[5,0],[8,4],[1,6],[7,3],[2,5]]),
 diva:styledRounds([[1,6],[4,7],[8,3],[2,0],[5,6],[1,7],[8,4],[3,0],[2,7]]),
 wardrobe:styledRounds([[0],[2],[6],[8],[1],[4],[5],[7],[3]]),
 ribbon:styledRounds([[0,7],[8,5],[1,4],[3,6],[2,8],[7,6],[0,4],[5,3],[1,8]]),
 holiday:styledRounds([[0,2],[1,3],[4,5],[6,8],[7,8],[0,5],[2,3],[1,4],[6,7]]),
 implant:styledRounds([[2,7],[6,4],[8,3],[0,1],[5,2],[8,6],[3,7],[1,4],[0,6]]),
 cyber:styledRounds([[4,5],[3,1],[2,6],[7,8],[0,3],[4,8],[7,6],[2,5],[0,1]]),
 punk:styledRounds([[5,7],[3,8],[2,4],[1,6],[0,8],[5,3],[4,6],[1,7],[0,4]]),
 lineart:styledRounds([[0,1],[7,8],[2,5],[3,6],[4,5],[0,6],[2,1],[7,6],[3,5]])
};
// Backgrounds can suggest a look within one of the four scene collections.
// They never select a collection on the visitor's behalf.
const decorByTray={...studentEditions};
for(const spec of Object.values(roomEditions))decorByTray[spec.tray]=spec;
for(const [tray,rounds] of Object.entries(shelfRounds)){
 decorByTray[tray]={tray,short:trayName(tray),editions:rounds.map((row,i)=>[null,null,'第 '+(i+1)+' 套',row])};
}
const decorForShelf=()=>decorByTray[pack];
function charmBatch(){
 for(const f of frames)if(currentSlot(f))for(const o of f.layers)if(o.charmSet)return o.charmSet;
 return null;
}
function suggestedLooks(room,batch){
 const previous=batch?.progress[room.tray];
 const forScene=bg=>bg?room.editions.findIndex(([key])=>key===bg):-1;
 const main=Math.max(0,forScene(owner().bg));
 return frames.map((f,i)=>{
  const local=forScene(f.bg);
  if(!previous)return local<0?main:local;
  if(previous.backgrounds[i]!==f.bg&&local>=0&&previous.looks[i]!==local)return local;
  return (previous.looks[i]+1)%room.editions.length;
 });
}
// Only preview what the next tap will add to the selected frame.
const swatchLayouts=[
 [],
 [[0,87,49,96,0]],
 [[1,127,52,84,.12],[0,48,46,89,-.11]],
 [[2,137,52,58,.24],[1,39,49,61,-.22],[0,88,50,80,.06]]
];
function drawCharmSwatch(room,look){
 const c=$('charmSwatch'),key=room.tray+'-'+look+'-'+at;
 if(c.dataset.look===key)return;
 c.dataset.look=key;const g=ctx(c);g.clearRect(0,0,c.width,c.height);
 const ids=room.editions[look][3][at];
 for(const [j,x,y,size,angle] of swatchLayouts[ids.length]){
  g.save();g.translate(x,y);g.rotate(angle);
  g.shadowColor='rgba(45,19,30,.25)';g.shadowOffsetY=4;g.shadowBlur=4;
  g.drawImage(shelfImage(room.tray,ids[j]),-size/2,-size/2,size,size);g.restore();
 }
}
function reflectDecor(){
 const room=decorForShelf(),batch=charmBatch(),next=suggestedLooks(room,batch);
 const label=batch?'换一套':'一键装饰',tray=trayName(room.tray);
 const ids=room.editions[next[at]][3][at];
 const preview=ids.map(id=>collections[room.tray][id+1]).join(' + ');
 text('autoDecor',label);
 $('autoDecor').title=label+' · '+tray+' · '+preview+'，保留手动添加的道具';
 $('autoDecor').setAttribute('aria-label',label+'，给'+roomTarget()+'加上「'+tray+'」的搭配，当前格为'+preview);
 hide('removeDecor',!batch);
 drawCharmSwatch(room,next[at]);
}
// Try the composed position first. If a hand-placed item is there, prefer
// another corner over covering it. The centre stays open for the subject.
function safeCharmCorner(x,y,s,items){
 const candidates=[[x,y],[720-x,y],[x,540-y],[720-x,540-y]];
 let best=candidates[0],lowest=Infinity;
 for(const pos of candidates){
  const score=items.reduce((sum,o)=>{
   const radius=(s+o.size/2)*(o.charmSet ? .32 : .43);
   return sum+Math.max(0,radius-Math.hypot(pos[0]-o.x/2,pos[1]-o.y/2));
  },0);
  if(score<lowest){best=pos;lowest=score}
  if(!score)break;
 }
 return best;
}
function composeCharms(room,looks,previous=null){
 // Keep each category's place on this strip, including across undo.
 const progress={...previous?.progress,[room.tray]:{looks,backgrounds:frames.map(f=>f.bg)}};
 const batch={progress,origins:[]};
 const compact=audienceFor(who)!=='solo';
 return frames.map((f,i)=>{
  if(!currentSlot(f))return f.layers;
  const kept=f.layers.filter(o=>!o.charmSet),added=[];
  for(const [id,x,y,size,deg] of charmPlan(room,looks[i],i,compact)){
   const [cx,cy]=room.tray==='wardrobe'?[x,y]:safeCharmCorner(x,y,size,[...kept,...added]);
   // Layouts are centred. The offsets for dragging a hand-held prop would
   // otherwise shift a whole row of decorations up from the bottom edge.
   const sticker=newProp(room.tray,id,cx*2,cy*2);
   Object.assign(sticker,{x:cx*2,y:cy*2,size:size*2,angle:deg*PI/180,charmSet:batch});
   batch.origins.push([sticker.family,sticker.x,sticker.y,sticker.size,sticker.angle]);
   added.push(sticker);
  }
  return [...kept,...added];
 });
}
function dressStrip(remove=false){
 if(!ready||roomMoving||playing||busy||exportMode||gesture||partDrag||points.size)return;
 const room=decorForShelf(),batch=charmBatch();
 if(!canPlaceHere()||!requireTray(room.tray))return;
 if(remove&&!batch)return;
 const looks=suggestedLooks(room,batch);
 const groups=remove?frames.map(f=>currentSlot(f)?f.layers.filter(o=>!o.charmSet):f.layers):composeCharms(room,looks,batch);
 if(groups.some(a=>a.length>32)){say('有一格放得太满了，先移除几件道具吧。');return}
 mark();resetSelection();
 frames.forEach((f,i)=>{f.layers=groups[i]});
 refresh();
 if(remove){$('autoDecor').focus({preventScroll:true});say('已撤下自动贴纸。',1800)}
 else{
  const name=looks.every((look,i)=>!currentSlot(frames[i])||look===looks[at])?' · '+room.editions[looks[at]][2]:'';
  say(trayName(room.tray)+name+'，已贴到'+roomTarget()+'。',2200);
 }
 if(innerWidth<=900){
  const photo=$('view').getBoundingClientRect(),bar=$('autoDecor').getBoundingClientRect();
  if(photo.top<0||photo.bottom>innerHeight){
   const start=bar.bottom-photo.top<innerHeight-28?photo.top-12:photo.bottom-innerHeight*.65;
   window.scrollTo(0,Math.max(0,scrollY+start));
  }
 }
}
function canTourDecor(){
 const layers=frames.flatMap(f=>f.layers),batch=layers[0]?.charmSet;
 if(!batch)return false;
 return layers.length===batch.origins.length&&layers.every((o,i)=>{
  const [id,x,y,s,angle]=batch.origins[i];
  return o.charmSet===batch&&o.family===id&&o.x===x&&o.y===y&&o.size===s&&o.angle===angle&&!o.rev&&!o.flip;
 });
}
// Each dedicated tray has one little tag on the header. Keep thumbnails
// and the photographed artwork free from badges and other UI decorations.
const tagIcons={
 pop:'M10 17.5C8.1 16 1.5 11.5 1.5 6.6A4.46 4.46 0 0 1 10 4.9a4.46 4.46 0 0 1 8.5 1.7c0 4.9-6.6 9.4-8.5 10.9Z',
 sunday:'M8 6C4.3-1 15.7-1 12 6C18.4 1 21.2 11.9 14.4 10.7C21.8 15.2 12.5 21 10 14C7.5 21-1.8 15.2 5.6 10.7C-1.2 11.9 1.6 1 8 6Z M12.2 10A2.2 2.2 0 1 0 7.8 10A2.2 2.2 0 1 0 12.2 10Z',
 mono:'M9.6 8C3.9 2 .5 2.1 1.7 8.4C.2 14.2 4.7 13.2 8.8 10.4L4.4 16.8L7.7 15.9L9.9 11L12.4 17.5L14.4 15.7L11.5 10.6C16.1 13.8 19.5 13.5 18.2 8.4C19.2 2 16 2 10.5 8Z',
 rain:'M8.3 1L10.1 7.8L16.5 10L10.1 11.9L8.3 19L6.2 11.9L.6 10L6.2 7.8Z M16.3 0L17.2 3.1L20 4.2L17.2 5.1L16.3 8L15.4 5.1L12.4 4.2L15.4 3.1Z'
};
function trayStamp(room){
 const tag=document.createElement('span');
 tag.className='trayTag';
 tag.setAttribute('aria-hidden','true');
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(icon.namespaceURI,'path');
 icon.setAttribute('viewBox','0 0 20 20');icon.setAttribute('focusable','false');
 path.setAttribute('fill-rule','evenodd');path.setAttribute('d',tagIcons[room.key]);icon.append(path);
 const prefix=document.createElement('span');prefix.className='tagOwner';prefix.textContent=roomEditions[room.key].short;
 tag.append(icon,prefix,'限定');tag.dataset.owner=room.key;
 return tag;
}
// A catalogue is for visiting a room, never for inserting a remote prop.
const showcase={
 pop:[['millennium',0],['popcharms',6],['kpop',0]],
 sunday:[['academy',5],['gaozhong',5],['seoulhigh',1]],
 mono:[['backstage',0],['diva',3],['oscarettes',8]],
 rain:[['implant',5],['fluxcharms',0],['implant',7]]
};
function openRoomCatalog(){
 if(!ready||busy||playing||roomMoving||exportMode)return;
 const area=document.createElement('div');area.className='roomDirectory';
 for(const [i,room] of rooms.entries()){
  const here=room===currentRoom();
  const used=frames.filter(f=>f.base&&f.booth===room.key).length;
  const tile=button('',()=>{
   $('dialog').close();
   if(here)return;
   if(document.body.classList.contains('bigView'))toggleLarge();
   changeRoom(i-roomIndex);
  },'visitBooth');
  tile.dataset.owner=room.key;
  if(here)tile.setAttribute('aria-current','location');
  const art=canvas(284,198),g=ctx(art);
  art.setAttribute('aria-hidden','true');
  for(const [j,x,y,size,angle] of [[0,68,96,137,-.21],[2,223,94,137,.16],[1,142,120,150,-.06]]){
   const [key,id]=showcase[room.key][j];
   g.save();g.translate(x,y);g.rotate(angle);
   g.shadowColor='rgba(26,13,40,.24)';g.shadowOffsetY=6;g.shadowBlur=7;
   g.drawImage(shelfImage(key,id),-size/2,-size/2,size,size);g.restore();
  }
  const copy=document.createElement('span'),head=document.createElement('span');
  const name=document.createElement('b'),stock=document.createElement('small'),status=document.createElement('span');
  name.textContent=room.name;status.className='visitState';
  status.textContent=here?(used?'本间 · '+used+' 格':'本间'):used?used+' 格 ›':'去拍 ›';
  stock.textContent=roomPacks[room.key].map(trayName).join(' · ');
  head.className='visitName';head.append(name,status);copy.className='visitText';copy.append(head,stock);
  tile.append(art,copy);
  tile.setAttribute('aria-label',(here?'当前是':'前往')+room.name+'，'+stock.textContent+'，已有 '+used+' 格');
  area.append(tile);
 }
 modal('四间限定道具',['同一格只用一间的道具。换间拍下一格，最后印在同一条相纸上。'],[],area);
}
function fillPackMenu(room){
 const menu=$('propCats');
 if(menu.dataset.room===room.key)return;
 menu.dataset.room=room.key;menu.replaceChildren();
 const label=roomEditions[room.key].short+'限定';
 menu.setAttribute('aria-label',room.name+'限定道具');
 $('trayStatus').replaceChildren(trayStamp(room));
 $('roomCatalog').setAttribute('aria-label',label+'，查看四间道具并切换拍照亭');
 for(const key of roomPacks[room.key]){
  const b=button(trayName(key),()=>chooseTray(key));
  b.title=label+' · '+collections[key][0];b.dataset.pack=key;
  b.setAttribute('aria-label',collections[key][0]+'，'+label);
  b.setAttribute('aria-controls','propGrid');menu.append(b);
 }
}
function updatePieces(){
 const room=currentRoom();
 if(!availableHere(pack,room))pack=room.rack;
 fillPackMenu(room);reflectDecor();
 const scope=packScope(pack),title=collections[pack][0];
 $('propGrid').dataset.tray=pack;
 $('propGrid').setAttribute('aria-label',scope+' · '+title+'，点一下添加，也能拖进照片');
 $('handRail').setAttribute('aria-label',scope+' · '+title+'，隔空拿道具');
 if(railOn)changeRail(true);
 for(const b of $('propCats').querySelectorAll('button'))pressed(b,b.dataset.pack===pack);
 $('propGrid').replaceChildren();
 sprites[pack].forEach((im,i)=>{
  const b=button('',null,'piece'),label=collections[pack][i+1];
  b.title=pack==='diva'&&i===0?'水滴钻耳坠 · 点一下戴一对，拖动戴单只':label;
  if(wires.isPlayer(pack,i))b.title='随身听 · 有线耳塞可以分别拖到耳边';
  b.title+=' · '+scope;
  b.setAttribute('aria-label','添加'+b.title);
  const preview=canvas(196,196);ctx(preview).drawImage(shelfImage(pack,i),0,0,196,196);b.append(preview);pieceEvents(b,i,pack);$('propGrid').append(b);
 })
}
function xy(o,p){
 const dx=p.x-o.x,dy=p.y-o.y,co=Math.cos(o.angle),si=Math.sin(o.angle);
 return {x:co*dx+si*dy,y:-si*dx+co*dy}
}
function hit(o,p,tolerance=0){
 const a=xy(o,p),{w,h,y}=worn.box(o);
 return Math.abs(a.x)<=w+tolerance&&Math.abs(a.y-y)<=h+tolerance;
}
function opaque(o,p){
 const a=xy(o,p),s=overlaySource(o);
 if(!hit(o,p))return false;
 const x=Math.floor(((o.flip?-a.x:a.x)/o.size+.5)*s.width),y=Math.floor((a.y/o.size+.5)*s.height);
 try{return ctx(s).getImageData(x,y,1,1).data[3]>32}catch(_){return true}
}
function sizeHandle(o,p){
 if(!o)return false;const a=xy(o,p),{w,h,y}=worn.box(o);
 return Math.hypot(a.x-w,a.y-y-h)<Math.max(30,W/$('stage').clientWidth*15);
}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
let gesture=null,points=new Map();
// This ring sits over the live canvas, so it never prints or enters a photo.
let tipTimer=0;
function hideBrushTip(){
 clearTimeout(tipTimer);hide('propBrushTip');
}
function brushTip(p,temporary=false){
 if(!eraser||!p||p.in===false||playing||busy){hideBrushTip();return}
 clearTimeout(tipTimer);
 const ring=$('propBrushTip'),scale=railOn ? 75 : 100;
 ring.style.left=p.x/W*scale+'%';ring.style.top=p.y/H*100+'%';
 ring.style.width=Number($('brushRadius').value)/W*scale+'%';
 ring.hidden=false;
 if(temporary)tipTimer=setTimeout(hideBrushTip,900);
}
function previewBrush(){
 const o=chosen();if(!o||!eraser)return;
 brushTip({x:clamp(o.x,60,W-60),y:clamp(o.y,60,H-60)},true);
}
function brushTo(o,p,first){
 brushTip(p);
 const a=xy(o,p),ratio=640/o.size,x=(o.flip?-a.x:a.x)*ratio+320,y=a.y*ratio+320;
 if(first){
  const diameter=Number($('brushRadius').value),stroke=[diameter*ratio,x,y];
  if(o.wire)stroke.wirePath=[diameter,p.x,p.y];
  o.strokes.push(stroke);
 }else if(o.strokes.length){
  const last=o.strokes[o.strokes.length-1];last.push(x,y);last.wirePath?.push(p.x,p.y);
 }
 o.rev++;draw();
}
function saveGesture(){
 if(gesture&&!gesture.moved){mark();gesture.moved=true}
}
// Poses are measured on our own fixed studio samples. For live photos the
// starting points are neutral and the two ends can be placed independently.
const studioEars={
 hongdae:[[322,262,545,211],[297,261,518,212],[291,247,542,197],[328,376,593,265]],
 velvet:[[278,328,496,274],[298,322,523,261],[295,304,519,267],[282,295,510,264]],
 nightglass:[[300,194,521,171],[311,183,534,144],[262,206,509,137],[337,223,542,152]],
 yeonnam:[[147,232,596,181],[156,235,607,175],[154,235,610,188],[123,229,624,190]]
};
function fitBuds(mode){
 const o=chosen();if(!o?.wire||playing||busy)return;
 const f=owner(),img=baseAt(),share=mode==='share';
 let target=share?[257,463,1183,463]:[500,464,940,464];
 if(!f.turn&&!f.flip&&f.zoom===1&&!locks.some(Boolean)){
  const set=Object.keys(studioEars).find(k=>samples[k].includes(img));
  if(set&&share===(set==='yeonnam'))target=studioEars[set][samples[set].indexOf(img)].map(v=>v*2);
 }
 mark();wires.arrange(o,mode==='reel'?null:target);
 eraser=false;actbar();draw();updateStrip();
}
function cordTarget(f,p,type){
 const r=clamp((type==='touch'?23:13)*W/Math.max(1,$('stage').clientWidth),32,94);
 for(let i=f.layers.length-1;i>=0;i--){
  const layer=f.layers[i];
  if(layer.wire){
   const hit=wires.closest(layer,p,r);
   if(hit)return {...hit,layer:i,p};
  }
 }
 return null;
}
function looseCord(o,p,type){
 if(!o?.wire)return null;
 const radius=clamp((type==='touch'?12:6)*W/Math.max(1,$('stage').clientWidth),12,48);
 return wires.pickCord(o,p,radius);
}
function stageDown(e){
 if(!ready||busy||playing||e.button!==0||points.size>=2)return;
 e.preventDefault();const p=onStage(e.clientX,e.clientY),el=$('stage'),f=owner();
 if(penMode){penDown(e,p);return}
 if(railOn)clearHand();
 if(eraser&&points.size)return;
 el.setPointerCapture(e.pointerId);points.set(e.pointerId,p);
 if(points.size===2){
  if(gesture?.kind==='tug'){points.delete(e.pointerId);return}
  if(gesture?.kind==='cord'){
   const second=cordTarget(f,p,e.pointerType);
   if(second&&second.layer===selected&&![...gesture.grabs.values()].some(h=>h.index===second.index)){
    gesture.grabs.set(e.pointerId,second);
   }
   return;
  }
  const [a,b]=[...points.values()],o=chosen();
  gesture={kind:o?'pinch':'pinchPhoto',len:Math.max(1,distance(a,b)),s:o?o.size:f.zoom,
   start:Math.atan2(b.y-a.y,b.x-a.x),angle:o?.angle||0,moved:gesture?.moved||false};
  return;
 }
 gesture={kind:'',p,moved:false};let o=chosen();
 if(o&&eraser){
  gesture.kind='brush';saveGesture();brushTo(o,p,true);return;
 }
 if(sizeHandle(o,p)){
  gesture.kind='spin';gesture.s=o.size;gesture.len=Math.max(1,distance(o,p));return;
 }
 const end=cordTarget(f,p,e.pointerType);
 if(end){
  selected=end.layer;gesture={kind:'cord',moved:false,grabs:new Map([[e.pointerId,end]])};
  actbar();el.style.cursor='grabbing';draw();return;
 }
 let i=-1;
 for(let j=f.layers.length-1;j>=0;j--)if(opaque(f.layers[j],p)){i=j;break}
 const flex=i<0&&looseCord(o,p,e.pointerType);
 if(flex){
  gesture={kind:'tug',p,layer:o,flex,moved:false,pull:null};
  el.style.cursor='grabbing';return;
 }
 if(i<0&&o&&hit(o,p,8))i=selected;
 if(i<0)for(let j=f.layers.length-1;j>=0;j--)if(hit(f.layers[j],p)){i=j;break}
 selected=i;o=chosen();
 gesture.kind=o?'drag':'photo';gesture.x=o?o.x:f.panX;gesture.y=o?o.y:f.panY;
 actbar();draw();
}
function stageMove(e){
 if(penMode){penMove(e);return}
 if(eraser&&!gesture){brushTip(onStage(e.clientX,e.clientY));return}
 if(!gesture&&e.pointerType==='mouse'&&ready&&!eraser&&!busy&&!playing){
  const f=owner();
  if(f.layers.some(o=>o.wire)){
   const p=onStage(e.clientX,e.clientY);
   const overWire=cordTarget(f,p,'mouse')||(looseCord(chosen(),p,'mouse')&&!f.layers.some(o=>opaque(o,p)));
   $('stage').style.cursor=overWire?'grab':chosen()?'move':f.zoom>1?'grab':'default';
  }
  return;
 }
 if(!points.has(e.pointerId)||!gesture||busy||playing)return;
 e.preventDefault();const p=onStage(e.clientX,e.clientY),g=gesture,o=chosen(),f=owner();
 points.set(e.pointerId,p);if(g.p&&distance(p,g.p)<2&&!g.moved)return;
 if(g.kind==='tug'){
  // This is a transient bend, so letting go does not consume an undo step.
  g.moved=true;g.pull={...g.flex,dx:p.x-g.p.x,dy:p.y-g.p.y};
  draw();return;
 }
 if(g.kind==='cord'){
  const end=g.grabs.get(e.pointerId);
  if(!end||!o?.wire||(!g.moved&&distance(end.p,p)<2))return;
  saveGesture();
  wires.drag(o,end.index,end.x+p.x-end.p.x,end.y+p.y-end.p.y);
  draw();return;
 }
 if(g.kind==='photo'&&f.zoom===1&&fit(baseAt(),f).limX<1&&fit(baseAt(),f).limY<1)return;
 if(g.kind==='brush'&&o){brushTo(o,p,false);return}
 saveGesture();
 if(points.size===2){
  const [a,b]=[...points.values()],ratio=distance(a,b)/g.len;
  if(o&&g.kind==='pinch'){
   o.size=clamp(g.s*ratio,45,2260);
   const angle=g.angle+Math.atan2(b.y-a.y,b.x-a.x)-g.start;
   o.angle=Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  else if(!railOn){f.zoom=clamp(g.s*ratio,1,3.3);shiftPan(f,f.panX,f.panY)}
 }else if(g.kind==='spin'&&o){
  o.size=clamp(g.s*distance(o,p)/g.len,45,2260);
 }else if(g.kind==='drag'&&o){o.x=clamp(g.x+p.x-g.p.x,0,W);o.y=clamp(g.y+p.y-g.p.y,0,isClothing(o.pack,o.id)?H*1.53:H)}
 else if(g.kind==='photo'&&!railOn){shiftPan(f,g.x+p.x-g.p.x,g.y+p.y-g.p.y)}
 actbar();updateEdit();draw();
}
function stageEnd(e){
 if(e.pointerId===penPointer){penPointer=null;penHint=null;draw();updateStrip();return}
 if(!points.has(e.pointerId))return;
 if(gesture?.kind==='brush'&&(e.pointerType==='touch'||e.type==='pointercancel'))hideBrushTip();
 if(gesture?.kind==='cord'){
  points.delete(e.pointerId);gesture.grabs.delete(e.pointerId);
  if(points.size&&gesture.grabs.size)return;
 }
 points.clear();gesture=null;actbar();draw();updateStrip();
 if(chosen())queueDock(true);
}
function selectRemove(){
 if(!chosen())return;
 mark();owner().layers.splice(selected,1);resetSelection();refresh();
}
function enableDrag(){
 watchDock();
 const s=$('stage');s.onpointerdown=stageDown;s.onpointermove=stageMove;
 s.onpointerup=stageEnd;s.onpointercancel=stageEnd;s.onlostpointercapture=stageEnd;
 s.oncontextmenu=e=>e.preventDefault();
 s.addEventListener('pointerleave',hideBrushTip);
 $('brushRadius').addEventListener('input',previewBrush);
 s.addEventListener('keydown',e=>{
  const o=chosen();if(!o||playing)return;
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(move){
   e.preventDefault();if(!e.repeat)mark();const n=e.shiftKey?22:4;
   o.x=clamp(o.x+move[0]*n,0,W);o.y=clamp(o.y+move[1]*n,0,isClothing(o.pack,o.id)?H*1.53:H);draw();updateStrip();
  }else if(['Backspace','Delete'].includes(e.key)){e.preventDefault();selectRemove()}
 });
 rememberRange($('objSize'),n=>{if(chosen())chosen().size=n});

 $('wearBuds').onclick=()=>fitBuds('wear');
 $('shareBuds').onclick=()=>fitBuds('share');
 $('reelBuds').onclick=()=>fitBuds('reel');
 $('removeObj').onclick=selectRemove;
 $('copyObj').onclick=()=>{copyOpen=!copyOpen;rotateOpen=eraser=false;actbar();draw();queueDock(true)};
 $('flipObj').onclick=()=>objectChange(o=>o.flip=!o.flip);
 $('passObj').onclick=()=>passLayer(false);$('allObj').onclick=()=>passLayer(true);
 $('rotateObj').onclick=()=>{rotateOpen=!rotateOpen;eraser=copyOpen=false;actbar();draw();queueDock(true)};
 rememberRange($('objAngle'),v=>{
  const o=chosen();if(!o)return;
  o.angle=v*PI/180;angleUI(o);
 });
 $('turnMinus').onclick=()=>turnStep(-1);
 $('turnPlus').onclick=()=>turnStep(1);
 $('turnZero').onclick=()=>turnStep(0);
 $('brush').onclick=()=>{copyOpen=rotateOpen=false;eraser=!eraser;actbar();draw();queueDock(true);previewBrush()};
 $('undoStroke').onclick=()=>objectChange(o=>o.strokes.pop());
 $('unbrush').onclick=()=>objectChange(o=>{o.strokes=[]});
 $('doneObj').onclick=()=>{
  resetSelection();controls();actbar();draw();
  $('stage').focus({preventScroll:true});
 };
 $('actbar').addEventListener('keydown',e=>{
  if(e.key!=='Escape'||busy||playing)return;
  e.preventDefault();e.stopPropagation();
  if(eraser||copyOpen||rotateOpen){
   const control=eraser?'brush':rotateOpen?'rotateObj':'copyObj';
   eraser=rotateOpen=copyOpen=false;actbar();draw();$(control).focus({preventScroll:true});
  }else $('doneObj').click();
 });


 $('uploadObj').onclick=()=>$('propFile').click();
 $('propFile').onchange=e=>addPersonal(e.target);
}


// The print master is always 1:3. Two masters fit one 4×6 inch print at 300 pixels per inch.
const papers=[
 {name:'白相纸',bg:'#fffef9',ink:'#272326'},
 {name:'樱桃格纹',bg:'#fff2e9',ink:'#9c1031',pack:'stickers',ids:[0,3],pattern:'check'},
 {name:'银蓝数码',bg:'#b1d7ff',ink:'#173877',pack:'cyber',ids:[8,3],pattern:'pixel'},
 {name:'朋克黑',bg:'#201e24',ink:'#ffecf4',pack:'punk',ids:[7,8],pattern:'black'},
 {name:'芭蕾粉',bg:'#ffe3ec',ink:'#973c63',pack:'ribbon',ids:[0,4],pattern:'lace'},
 {name:'黄油花',bg:'#ffedac',ink:'#653216',pack:'stickers',ids:[3,7],pattern:'dot'},
 {name:'薄荷',bg:'#bbe7db',ink:'#143f3a',pack:'stickers',ids:[5,3]},
 {name:'自选纯色',bg:'#e3dcf6',ink:'#443864'},
 {name:'白与红',bg:'#ffffff',ink:'#e01f23',pack:'varsity',ids:[7,2]},
 {name:'圣诞夜',bg:'#8a1520',ink:'#fffbe8',pack:'holiday',ids:[2,5]},
 {name:'墨线',bg:'#f6f6f5',ink:'#181818',pack:'lineart',ids:[4,5]},
 {name:'跨年',bg:'#1c2132',ink:'#ffe6ac',pack:'holiday',ids:[6,8]},
 {name:'黑白底片',bg:'#242422',ink:'#ffdd8f',pattern:'negative'},
 {name:'糖心像素',bg:'#ffdded',ink:'#733782',pack:'cyber',ids:[8,3],pattern:'arcade'},
 {name:'雾蓝格纹',bg:'#f9fbff',ink:'#263d61',pack:'ribbon',ids:[5,8],pattern:'gingham'},
 {name:'红毯首映',bg:'#510e21',ink:'#ffe2ab',pack:'backstage',ids:[3,4],pattern:'premiere'},
 {name:'珍珠白缎',bg:'#fff8eb',ink:'#7c2438',pack:'diva',ids:[1,7],pattern:'pearl'},
 {name:'电光安可',bg:'#101534',ink:'#fff16c',pack:'implant',ids:[6,8],pattern:'encore'}
];
const defaultPaper=papers.findIndex(p=>p.pattern==='gingham');
let styleId=defaultPaper,customColor=papers[7].bg,printJob=0,selectedPrint=0;
const widths={strip:1080,pair:1200,social:1080,phone:1080,one:1440};
function localDate(){
 const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
}
let followToday=true,midnightTimer;
function syncPaperDate(){
 const day=$('day'),before=day.value;
 if(followToday){
  const today=localDate();
  if(before!==today)day.value=today;
 }
 hide('useToday',followToday||!$('dateOn').checked);
 return before!==day.value;
}
function schedulePaperDate(){
 clearTimeout(midnightTimer);
 if(document.hidden)return;
 if(syncPaperDate()&&exportMode)updateArt();
 // The next local midnight can be less or more than 24 hours away.
 const midnight=new Date();midnight.setHours(24,0,0,150);
 midnightTimer=setTimeout(schedulePaperDate,Math.max(250,midnight.getTime()-Date.now()));
}
function setupPaperDate(){
 followToday=true;
 $('day').oninput=()=>{
  followToday=$('day').value===localDate();syncPaperDate();updateArt();
 };
 $('day').onchange=()=>{
  followToday=!$('day').value||$('day').value===localDate();
  syncPaperDate();updateArt();
 };
 $('useToday').onclick=()=>{followToday=true;syncPaperDate();updateArt()};
 $('dateOn').onchange=()=>{$('day').disabled=!$('dateOn').checked;syncPaperDate();updateArt()};
 document.addEventListener('visibilitychange',schedulePaperDate);
 window.addEventListener('pageshow',schedulePaperDate);
 window.addEventListener('focus',schedulePaperDate);
 schedulePaperDate();
}
function paperStyle(){
 const p={...papers[styleId]};
 if(styleId===7){
  p.bg=customColor;const [r,g,b]=customColor.slice(1).match(/../g).map(x=>parseInt(x,16));
  p.ink=.299*r+.587*g+.114*b>145?'#201b26':'#fffefa';
 }
 return p;
}
function paintPaper(c,w,h,style){
 c.fillStyle=style.bg;c.fillRect(0,0,w,h);
 const tile=w/26;
 c.save();
 if(style.pattern==='check'||style.pattern==='gingham'){
  c.fillStyle=style.pattern==='gingham'?'#779acc3f':'#db43593b';
  for(let x=0;x<w;x+=2*tile)c.fillRect(x,0,tile,h);
  for(let y=0;y<h;y+=2*tile)c.fillRect(0,y,w,tile);
 }else if(style.pattern==='premiere'||style.pattern==='pearl'){
  const pearl=style.pattern==='pearl',tone=pearl?'#af814e':'#efc982';
  c.lineWidth=w*.0025;c.strokeStyle=tone;
  for(const r of [.012,.026]){
   c.strokeRect(r*w,r*w,w-2*r*w,h-2*r*w);
  }
  c.fillStyle=tone;
  for(const x of [w*.019,w*.981]){
   for(let y=w*.058;y<h-w*.035;y+=w*(pearl ? .042 : .129)){
    if(pearl){
     c.beginPath();c.arc(x,y,w*.0055,0,2*PI);c.fill();
    }else{
     c.beginPath();c.moveTo(x,y-.019*w);c.lineTo(x+w*.009,y);
     c.lineTo(x,y+.019*w);c.lineTo(x-w*.009,y);c.closePath();c.fill();
    }
   }
  }
 }else if(style.pattern==='encore'){
  for(let i=0;i<2;i++){
   c.save();if(i){c.translate(w,h);c.rotate(PI)}
   c.fillStyle=i?'#ff509b':'#77bbff';c.fillRect(.011*w,.015*w,.005*w,h-.03*w);
   for(let j=0;j<4;j++){
    const y=.065*w+j*h/4;
    c.fillStyle=j%2?'#fb54ac':'#ffe46b';
    for(let l=0;l<3;l++){
     const t=y+l*w*.027;
     c.beginPath();c.moveTo(.009*w,t);c.lineTo(.032*w,t-w*.013);
     c.lineTo(.032*w,t);c.lineTo(.009*w,t+w*.013);c.fill();
    }
   }
   c.restore();
  }
 }else if(style.pattern==='negative'){
  const a=w*.014;
  c.fillStyle='#e6e0cb';
  for(let y=a*1.6;y<h-a*2;y+=a*4){
   for(const x of [a*.72,w-a*2.1]){rounded(c,x,y,a*1.38,a*1.95,.28*a);c.fill()}
  }
 }else if(style.pattern==='arcade'){
  c.fillStyle='#ffffffbd';
  const cell=tile*.165;
  for(let row=0;row<h/(tile*1.4);row++){
   for(let x=tile*(row%2 ? .9 : .22);x<w;x+=tile*1.45){
    const y=row*tile*1.4+tile*.1;
    c.fillRect(x+cell*2,y,cell,cell*5);
    c.fillRect(x+cell,y+cell,cell*3,cell*3);
    c.fillRect(x,y+cell*2,cell*5,cell);
   }
  }
 }else if(style.pattern==='pixel'){
  c.fillStyle='#ffffff85';
  for(let y=0;y<h;y+=tile*1.5)for(let x=0;x<w;x+=tile*1.5){
   const step=tile*.35;c.fillRect(x,y+step,3*step,step);c.fillRect(x+step,y,step,3*step)
  }
 }else if(style.pattern==='black'){
  c.fillStyle='#6a4859';
  for(let y=0;y<h;y+=tile)for(let x=((Math.round(y/tile)%2)*tile);x<w;x+=tile*2)c.fillRect(x,y,tile+.5,tile+.5)
 }else if(style.pattern==='lace'||style.pattern==='dot'){
  const lace=style.pattern==='lace';
  c.fillStyle=lace?'#fffcf5c4':'#fffefa96';
  for(let y=0;y<h;y+=tile*1.55)for(let x=tile*.75;x<w;x+=tile*1.55){
   c.beginPath();c.arc(x,y+tile*.73,tile*(lace ? .43:.19),0,2*PI);c.fill();
   if(lace){c.beginPath();c.arc(x,y+tile*.73,tile*.23,0,2*PI);c.fillStyle=style.bg;c.fill();c.fillStyle='#fffcf5c4'}
  }
 }
 c.restore();
}
function rounded(c,x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
function fittedText(c,message,x,y,max,style,weight,size,family){
 if(!message)return;
 c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=style.ink;
 c.font=weight+' '+size+'px '+family;
 const scale=Math.min(1,max/Math.max(c.measureText(message).width,1));c.translate(x,y);c.scale(scale,scale);c.fillText(message,0,0);c.restore();
}
function singlePicture(c,f,x,y,w,h,corner){
 c.save();rounded(c,x,y,w,h,corner);c.clip();c.translate(x,y);c.scale(w/W,h/H);
 if(f.base){paintPicture(c,f)}
 else{
  c.fillStyle='#fffaf1';c.fillRect(0,0,W,H);
  c.fillStyle='#ab8f89';c.textAlign='center';c.textBaseline='middle';c.font='italic 160px Georgia';c.fillText(num(frames.indexOf(f)),W/2,H/2);
 }
 c.restore()
}
function drawStrip(c,w){
 const p=paperStyle(),edge=w*Number($('edge').value)/1000,sw=w-edge*2,sh=sw*.75,gap=edge*.64,rr=sw*Number($('round').value)/1000;
 const bodyEnd=edge+sh*4+gap*3,foot=3*w-bodyEnd;
 c.save();c.beginPath();c.rect(0,0,w,3*w);c.clip();paintPaper(c,w,3*w,p);
 for(let i=0;i<4;i++)singlePicture(c,frames[i],edge,edge+i*(sh+gap),sw,sh,rr);
 const caption=$('caption').value.trim(),date=$('dateOn').checked?$('day').value.replace(/-/g,' . '):'';
 const both=!!(date&&caption);
 if(p.pattern&&(caption||date)){
  c.fillStyle=p.bg;rounded(c,edge*1.3,bodyEnd+foot*.12,w-edge*2.6,foot*.76,w*.018);c.fill();
 }
 const usable=p.ids?w*.58:w*.8;
 fittedText(c,caption,w/2,bodyEnd+foot*(both ? .4:.51),usable,p,'bold',Math.min(.066*w,foot*(both ? .36:.49)),'"Baskerville","Songti SC","SimSun",Georgia,serif');
 fittedText(c,date,w/2,bodyEnd+foot*(both ? .72:.5),usable,p,'500',Math.min(.033*w,foot*.18),'ui-monospace,monospace');
 if(p.pack){
  const z=Math.min(w*.147,foot*.87);
  for(let i=0;i<2;i++){
   c.save();c.translate(i?w*.871:w*.13,bodyEnd+foot*.50);c.rotate(i ? .13:-.16);
   c.drawImage(sprites[p.pack][p.ids[i]],-z/2,-z/2,z,z);c.restore();
  }
 }
 c.restore();
}
function outputSize(){
 const type=$('layout').value,max={strip:1360,pair:2400,one:2880,social:2400,phone:2160}[type];
 const w=Math.round(clamp(Number($('width').value)||widths[type],320,max));
 const h=Math.round(w*({strip:3,pair:1.5,social:4/3,phone:16/9,one:.75}[type]));
 return {type,w,h,max};
}
let mountKey='cherry';
const mounts={cherry:['樱桃红','#c91926'],white:['白','#fcfcfc'],black:['墨黑','#1d1d20'],blue:['冰川蓝','#d9e9fb'],river:['汉江晚霞'],seoul:['便利店门口'],aisle:['便利店内'],noodle:['雨夜窗边'],birthday:['生日气球']};
for(const [group,room] of Object.entries(roomEditions)){
 for(const [key,label] of room.editions)mounts[key]=[label,null,group];
}
// Anchor the narrow wallpaper crop on the telling detail at the edge.
const mountFocus={
 seoul:.85,aisle:.91,river:.5,noodle:.17,birthday:.1,
 karaoke:.02,dance:.94,arcade:.06,bedroom:.96,school:.07,bluehour:.8,blossoms:.12,locker:.92,
 vanity:.015,premiere:.28,palace:.98,theatre:.45,highrise:.82,glasswall:.08,lasttrain:.17,encorelive:.9
};
function mountFill(c,w,h,key){
 const color=mounts[key][1];
 if(color){c.fillStyle=color;c.fillRect(0,0,w,h);return}
 const image=backdrops[key],[iw,ih]=sourceSize(image),scale=Math.max(w/iw,h/ih);
 const anchorX=mountFocus[key]??.5;
 drawScenery(c,key,(w-iw*scale)*anchorX,(h-ih*scale)*.5,iw*scale,ih*scale);
}
function showMountGroup(key){
 for(const b of $('mountGroups').children)pressed(b,b.dataset.collection===key);
 for(const b of $('mountList').children)b.hidden=b.dataset.collection!==key;
}
function setupMount(){
 for(const [key,room] of [...Object.entries(roomEditions),['library',{short:'经典'}]]){
  const tab=button(room.short,()=>showMountGroup(key));
  tab.dataset.collection=key;tab.setAttribute('aria-controls','mountList');$('mountGroups').append(tab);
 }
 for(const [key,[label,,group='library']] of Object.entries(mounts)){
  const b=button('',()=>{mountKey=key;updateArt()},'paperBtn'),sample=canvas(240,group==='library'?80:120);
  mountFill(ctx(sample),sample.width,sample.height,key);b.append(sample,document.createTextNode(label));b.dataset.mount=key;
  b.dataset.collection=group;$('mountList').append(b);
 }
}
function artBoard(out,preview=false){
 syncPaperDate();
 const {type,w,h}=outputSize(),scale=preview?Math.min(1,1480/h,1120/w):1;
 if(preview&&out===$('result'))$('previewWrap').style.setProperty('--ratio',String(w/h));
 out.width=Math.round(w*scale);out.height=Math.round(h*scale);
 const c=ctx(out);c.save();c.scale(out.width/w,out.height/h);c.imageSmoothingQuality='high';
 if(type==='strip')drawStrip(c,w);
 if(type==='pair'){
  c.save();drawStrip(c,w/2);c.translate(w/2,0);drawStrip(c,w/2);c.restore();
  c.fillStyle='#7777777d';c.fillRect(w/2-.5,0,1,h);
 }
 if(type==='one')singlePicture(c,frames[selectedPrint],0,0,w,h,0);
 if(type==='social'||type==='phone'){
  const phone=type==='phone',p=paperStyle(),sw=h*(phone ? .235:.272);
  mountFill(c,w,h,mountKey);
  c.save();c.translate(w/2,h*(phone ? .55:.5));c.rotate(phone?0:-.046);
  c.translate(-sw/2,-sw*1.5);c.shadowColor='#33132847';c.shadowBlur=w*.023*scale;c.shadowOffsetY=w*.012*scale;c.fillStyle=p.bg;c.fillRect(0,0,sw,sw*3);
  c.shadowColor='transparent';drawStrip(c,sw);c.restore();
 }
 c.restore();return out;
}
function updateArt(){
 cancelAnimationFrame(printJob);
 printJob=requestAnimationFrame(()=>{
  if(!exportMode)return;
  const {type,w,h,max}=outputSize();$('width').max=max;
  hide('mountChoice',type!=='social'&&type!=='phone');
  text('mountTitle',mounts[mountKey][0]);
  for(const b of $('mountList').children)pressed(b,b.dataset.mount===mountKey);
  hide('stripSettings',type==='one');
  text('paperTitle',type==='one'?'单张照片':'我的四格相纸');
  text('outputInfo',w+' × '+h+'  /  '+($('ext').value==='jpeg'?'JPG':'PNG'));
  artBoard($('result'),true);
  let note=type==='pair'?'按 4 × 6 英寸整张冲印，选完整画面，沿中线剪开。':type==='one'?'导出上面选中的这一格，保留滤镜与道具。':'';
  if($('width').value&&Number($('width').value)!==w)note='宽度会限制在 320 到 '+max+' 像素之间。';
  text('saveNote',note);hide('saveNote',!note);
  const ok=type==='one'?!!frames[selectedPrint].base:count()===4;
  const saveLabel=window.FourPhone.appleTouch()?'预览并保存到相册':'保存 '+(type==='one'?'单张照片':type==='pair'?'双份相纸':'图片');
  $('save').disabled=!ok;text('save',ok?saveLabel:'还缺 '+(type==='one'?'选中这格的照片':(4-count())+' 张照片'));
 });
}
function styleButtons(){
 for(const [i,b] of [...$('designs').children].entries()){
  const v=b.firstChild;const p=i===7?{...papers[i],bg:customColor}:papers[i];
  paintPaper(ctx(v),v.width,v.height,p);pressed(b,i===styleId);
 }
 const selectedStyle=paperStyle(),swatch=$('paperSwatch');
 $('ink').value=selectedStyle.bg;
 text('paperName',selectedStyle.name);paintPaper(ctx(swatch),swatch.width,swatch.height,selectedStyle);
}
function updatePaper(){
 if(!exportMode)return;
 text('paperIntro',count()<4?'还有 '+(4-count())+' 个空位，可补拍或保存单张。':frames.some(f=>f.sample)?'含样片，点小图可换照片或调顺序。':'点小图更换顺序，点大图放大看。');
 $('order').replaceChildren();
 frames.forEach((f,i)=>$('order').append(thumb(f,i,i===selectedPrint,()=>{selectedPrint=i;updatePaper()})));
 $('earlier').disabled=selectedPrint===0;$('later').disabled=selectedPrint===3;styleButtons();updateArt();
}
function moveBy(n){
 const t=selectedPrint+n;if(t<0||t>3)return;
 mark();[frames[t],frames[selectedPrint]]=[frames[selectedPrint],frames[t]];at=t;selectedPrint=t;updatePaper();
}
function openPaper(){
 if(playing||busy||!ready||exportMode)return;
 if(locks.some(Boolean)){say('请先拍完这一格，或松开定格。');return}
 if(!count()){
  confirmWith('用样片看排版？','还没拍照。可以先用这四张样片排版，之后再换成自己的照片。',()=>{importSamples(who,pose,true);openPaper()},'用样片预览');return;
 }
 const missing=frames.filter(f=>f.bg&&f.base&&!portraitMasks.has(f.base));
 if(missing.length){
  say('正在为照片换背景，完成后自动打开相纸。',4600);
  busy=true;controls();
  Promise.all(missing.map(f=>prepareStill(f.base))).then(done=>{
   busy=false;refresh();if(done.every(Boolean)&&!document.hidden)openPaper();
  }).catch(()=>{busy=false;sceneFallback();refresh()});return;
 }
 comparePhoto(false);setLarge(false);stopCam(false);exportMode=true;hide('inspire');resetSelection();selectedPrint=at;
 if(!frames[selectedPrint].base)selectedPrint=frames.findIndex(f=>f.base);
 pressed('printTab',true);pressed('shootTab',false);hide('desk');hide('paper',false);
 updatePaper();window.scrollTo(0,0)
}
function returnToShoot(){
 if(!exportMode)return;
 exportMode=false;hide('inspire',false);at=selectedPrint;pose=at;resetSelection();
 hide('desk',false);hide('paper');pressed('printTab',false);pressed('shootTab',true);
 refresh();window.scrollTo(0,0);
}
function download(){
 const {type,w}=outputSize(),ext=$('ext').value;
 if(type==='one'?!frames[selectedPrint].base:count()!==4){say('请先选好要保存的照片。');return}
 $('width').value=w;updateArt();
 const c=artBoard(canvas(1,1)),fname='人生四格_'+type+'_'+Date.now()+'.'+(ext==='jpeg'?'jpg':'png');
 function fail(){say('图片没有生成，请把宽度调小一些再保存。',4200)}
 try{
  c.toBlob(blob=>{
   if(!blob){fail();return}
   const url=URL.createObjectURL(blob),im=new Image();im.alt='导出的照片，可长按保存';im.src=url;im.className='exportPhoto';
   const apple=window.FourPhone.appleTouch(),touch=apple||navigator.maxTouchPoints>0;
   const a=document.createElement('a');a.href=url;a.download=fname;
   a.textContent=touch?'下载到文件':'下载原图';
   const note=document.createElement('p');note.setAttribute('role','status');
   const share=window.FourPhone.shareButton(blob,fname,s=>note.textContent=s);
   if(apple)note.textContent=share?'点「存到相册」，在系统菜单选「存储图像」。也可以长按上面的照片保存。':'长按上面的照片，选「存储图像」或「添加到照片」。下载会保存到「文件」。';
   else if(touch)note.textContent=share?'点「分享图片」选择相册应用，也可以长按照片保存。':'长按照片保存，或下载原图到本机。';
   else note.textContent='下载原图到电脑，关闭本页前请确认已经保存。';
   a.className=share||apple?'outline':'solid';
   modal('照片准备好了',[],touch?[]:[['返回',null,'outline']],im,()=>setTimeout(()=>URL.revokeObjectURL(url),30000));
   $('dbody').append(note);$('dfoot').append(a);
   if(share)$('dfoot').append(share);
   if(!touch)a.focus();
  },'image/'+ext,.95)
 }catch(_){fail()}
}
function enablePaper(){
 setupMount();
 papers.forEach((p,i)=>{
  const el=button('',()=>{styleId=i;styleButtons();updateArt()},'paperBtn');
  const c=canvas(175,35);el.append(c,document.createTextNode(p.name));$('designs').append(el);
 });
 setupPaperDate();
 $('ink').oninput=e=>{customColor=e.target.value;styleId=7;styleButtons();updateArt()};
 for(const id of ['edge','round','caption','width','ext'])$(id).oninput=updateArt;
 $('width').onblur=()=>{$('width').value=outputSize().w;updateArt()};
 $('standard').onclick=()=>{$('width').value=widths[$('layout').value];updateArt()};
 $('layout').onchange=$('standard').onclick;
 $('printTab').onclick=openPaper;$('back').onclick=$('backEdit').onclick=$('shootTab').onclick=returnToShoot;
 $('earlier').onclick=()=>moveBy(-1);$('later').onclick=()=>moveBy(1);$('save').onclick=download;
 $('result').onclick=()=>{const c=artBoard(canvas(1,1),true);modal('相纸预览',[],[],c)};
}


// Weekend shoots are four open-ended prompts. They keep the user's photos and hand-added layers.
const shoots={
 seoul:{name:'首尔一日',line:'从早上的冰美式，到下雨时的最后一口面。',paper:8,pack:'picnic',rows:[
  ['cafe',11,'picnic',0,'第一口冰美式','抬手碰一碰杯子，假装冰得眯起眼。'],
  ['river',1,'picnic',4,'汉江边的花','靠近花束，朝镜头外吹一口风。'],
  ['seoul',9,'picnic',1,'等你买完单','拿着香蕉牛奶，回头看一眼刚出门的朋友。'],
  ['noodle',3,'picnic',2,'最后一口','假装被辣到，谁先喝水谁输。']
 ]},
 snacks:{name:'夜宵搭子',line:'在门口碰头，进店挑夜宵，再坐到窗边。',paper:2,pack:'picnic',rows:[
  ['seoul',9,'picnic',6,'先拍你','拿起银色小相机，假装在拍对方。'],
  ['aisle',2,'picnic',3,'你一半','把三角饭团举到两个人中间。'],
  ['noodle',9,'picnic',2,'我一半','对着热乎乎的杯面吹气。'],
  ['noodle',11,'picnic',1,'干杯','举起香蕉牛奶，朝镜头碰一下。']
 ]},
 cake:{name:'零点生日',line:'拆礼物、许愿、吹蜡烛，最后抢镜。',paper:8,pack:'picnic',rows:[
  ['birthday',11,'picnic',8,'礼物到了','牵着气球，把另一只手藏在身后。'],
  ['birthday',1,'picnic',5,'许个愿','合上眼睛，偷偷想一件最想做的事。'],
  ['birthday',6,'picnic',5,'吹蜡烛','往前凑一点，一起鼓起腮帮。'],
  ['birthday',11,'leafcharms',7,'生日快乐','想象有人把奶油抹到了你脸上。']
 ]},
 pop:{name:'安可之后',line:'一张后台照，一场只有你和朋友的演唱会。',paper:3,pack:'punk',rows:[
  ['studio',10,'fluxcharms',8,'后台试妆','把头发别到一侧，露出耳朵。'],
  ['disco',9,'cyber',0,'开始打歌','戴上墨镜，对镜头挑挑眉。'],
  ['disco',6,'implant',7,'轮到你唱','把话筒递给身边的人，自己假装和声。'],
  ['studio',7,'punk',5,'安可一下','抱起吉他，做一个谢幕的动作。']
 ]},
 tokyo:{name:'东京来信',line:'一台卡片机，从富士山拍到东京塔。',paper:0,pack:'hand',rows:[
  ['fuji',5,'millennium',3,'先找到山','举起小相机，眯一只眼取景。'],
  ['fuji',8,'hand',3,'冰淇淋要化了','伸手接住快滴下来的冰淇淋。'],
  ['tokyo',9,'hand',7,'你到哪了','接起翻盖手机，向镜头另一头挥手。'],
  ['tokyo',11,'hand',6,'接住这一朵','拿一朵花挡住半边脸。']
 ]},
 eve:{name:'从圣诞到跨年',line:'从拆礼物那天，拍到烟花亮起来。',paper:11,pack:'holiday',rows:[
  ['xmas',1,'holiday',1,'碰一碰鹿角','手举到耳朵上方，和鹿角一起动。'],
  ['xmas',11,'holiday',5,'交换礼物','背对背，把礼物从身后递过去。'],
  ['fireworks',6,'holiday',7,'倒数三秒','戴上星星眼镜，一起比个三。'],
  ['fireworks',9,'holiday',8,'新年第一张','伸手抓住一朵烟花。']
 ]},
 paws:{name:'毛孩子在家',line:'不换背景、不闪屏。它什么时候看过来都可以拍。',paper:10,pack:'lineart',pet:true,rows:[
  ['',1,'lineart',6,'让它先入镜','把镜头放低，等它自己走过来。'],
  ['',0,'lineart',5,'眼睛看这里','把你俩最喜欢的东西放到镜头旁。'],
  ['',8,'lineart',3,'今天它最大','让它在前面，你往后靠一点。'],
  ['',1,'lineart',1,'一起发呆','靠在一起休息，不用看镜头。']
 ]}
};
let storyKey='',presetBG=false;
function currentPrompt(){
 const item=shoots[storyKey];if(!item||!currentSlot(owner()))return null;
 const row=item.rows[owner().base?at:pose];return [row[4],row[5]];
}
function restoreStorySettings(f){
 const prev=f.shootPrev;if(!prev)return;
 if(f.bg===prev.setBG)f.bg=prev.bg;
 if(f.film===prev.setFilm&&f.power===prev.setPower){f.film=prev.film;f.power=prev.power}
 delete f.shootPrev;
}
function clearStory(){
 for(const f of frames){
  if(!currentSlot(f))continue;
  f.layers=f.layers.filter(o=>!o.fromShoot);restoreStorySettings(f);
 }
 if(storyKey&&styleId===shoots[storyKey].paper)styleId=previousPaper;
 storyKey='';presetBG=false;
}
const storyAvailable=item=>availableHere(item.pack)&&item.rows.every(row=>availableHere(row[2]));
let previousPaper=defaultPaper;
function applyShoot(key,autoBG,petKey){
 if(playing||busy||exportMode||!canPlaceHere()||(key&&!storyAvailable(shoots[key])))return;
 if(locks.some(Boolean)){say('先完成这一格或松开定格，再换整套。');return}
 if(key&&frames.some(f=>currentSlot(f)&&f.layers.filter(o=>!o.fromShoot&&!o.template).length>=32)){say('一格最多放 32 件，请先移除一件道具。');return}
 mark();clearStory();resetSelection();stopRail();invalidateMask();
 if(!key){refresh();say('已撤下整套搭配，手动添加的道具还在。');return}
 const item=shoots[key];storyKey=key;presetBG=autoBG&&!item.pet;
 const newWho=item.pet?petKey:(isPet(who)?'solo':who);
 if(isPet(who)&&!isPet(newWho))quiet=savedSound;
 if(!isPet(who)&&isPet(newWho)){savedSound=quiet;quiet=true}
 who=newWho;pose=at;mission=false;pack=item.pack;previousPaper=styleId;styleId=item.paper;portraitErr='';
 frames.forEach((f,i)=>{
  if(!currentSlot(f))return;
  const [bg,film,group,id]=item.rows[i],hat=group==='holiday'&&id===1,
        glasses=(group==='cyber'&&id===0)||(group==='holiday'&&id===7),
        big=group==='picnic'&&id===5;
  const [ex,ey,es,tilt]=guideLayout(newWho,i).eyes,sz=hat?es*2.5:glasses?es*2.1:defaultSize(group,id);
  const [gx,gy]=fitGlasses(group,id,ex*2,ey*2,sz,tilt);
  const x=glasses?gx:hat?ex*2:big?W*.5:W*(i%2 ? .78 : .22);
  const y=hat?Math.max(85,ey*2-es*1.4):glasses?gy:big?H*.805:H*(id===8 ? .32 : .72);
  const setBG=presetBG&&!f.pet?bg:'',setPower=film===10||film===7?100:76;
  f.shootPrev={bg:f.bg,film:f.film,power:f.power,setBG,setFilm:film,setPower};
  f.bg=setBG;f.film=film;f.power=setPower;f.layers=f.layers.filter(o=>!o.template);
  f.layers.push(wires.connect({family:++layerNo,fromShoot:true,pack:group,id,name:collections[group][id+1],img:sprites[group][id],angle:glasses?tilt*PI/180:0,flip:false,strokes:[],rev:0,ax:propPivot(group,id),ay:propAim(group,id),x,y,size:sz}));
 });
 updatePieces();setPanel('props');refresh();
 say('「'+item.name+'」已放进'+roomTarget()+'。');
}
function openShoots(start=storyKey){
 if(playing||busy||exportMode||!canPlaceHere())return;
 const picks=Object.entries(shoots).filter(([,item])=>storyAvailable(item));
 if(!picks.length)return;
 if(!picks.some(([id])=>id===start))start=picks[0][0];
 if(locks.some(Boolean)){say('这格还有一半没拍完，先拍好再换整套。');return}
 let key=start;const area=document.createElement('div'),tabs=document.createElement('div'),grid=document.createElement('div');
 const sub=document.createElement('p'),options=document.createElement('div'),pets=document.createElement('select');
 let useOriginal=storyKey?!presetBG:false;
 tabs.className='shelfTabs shootTabs';grid.className='inspoGrid';options.className='inspoOpts';
 pets.add(new Option('和猫猫拍','cat'));pets.add(new Option('和狗狗拍','dog'));pets.value=who==='dog'?'dog':'cat';pets.setAttribute('aria-label','和谁一起拍');
 const original=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';check.checked=useOriginal;
 original.append(check,document.createTextNode('保留原背景'));options.append(original,pets);
 area.append(tabs,sub,grid,options);
 function render(){
  const item=shoots[key];sub.textContent=item.line;grid.replaceChildren();
  for(const b of tabs.children)pressed(b,b.dataset.story===key);
  original.hidden=!!item.pet;pets.hidden=!item.pet;
  item.rows.forEach(([bg,film,pack,id,title],i)=>{
   const card=document.createElement('div'),preview=canvas(360,270),b=ctx(preview);
   if(!currentSlot(frames[i])){
    paintPhoto(preview,frames[i]);
    const label=document.createElement('b');label.textContent=num(i)+'  '+roomEditions[frames[i].booth].short+' · 保留原照';
    card.append(preview,label);grid.append(card);return;
   }
   if(item.pet)b.drawImage(samples[pets.value][i],0,0,360,270);
   else if(useOriginal){
    const img=frames[i].base||samples[isPet(who)?'solo':who][i];
    b.save();b.scale(.25,.25);cover(b,img,frames[i]);b.restore();
   }else drawScenery(b,bg,0,0,360,270);
   b.save();b.scale(.25,.25);fillFX(b,film,76);b.restore();
   const s=item.pet?91:143;b.drawImage(sprites[pack][id],i%2?350-s:10,259-s,s,s);
   const name=document.createElement('b'),desc=document.createElement('small');
   name.textContent=num(i)+'  '+title;desc.textContent=collections[pack][id+1]+' · '+films[film][0];
   card.append(preview,name,desc);grid.append(card);
  });
 }
 for(const [id,item] of picks){
  const b=button(item.name,()=>{key=id;render()});b.dataset.story=id;tabs.append(b);
 }
 check.onchange=()=>{useOriginal=check.checked;render()};pets.onchange=render;
 const actions=storyKey?[['移除主题',()=>applyShoot(''), 'outline']]:[];
 actions.push(['使用主题',()=>applyShoot(key,!useOriginal,pets.value)]);
 modal(currentEdition().short+'限定主题',['背景、道具和滤镜只用到'+roomTarget()+'。相纸边框整条共用。'],actions,area,()=>$('dialog').classList.remove('inspiration'));
 $('dialog').classList.add('inspiration');render();
}

// Backgrounds never flatten the original. Changing crop/flip transforms the matte with its source.
const commonScenes={seoul:'便利店门口',aisle:'便利店内',noodle:'雨夜窗边',cafe:'小巷咖啡馆',river:'汉江野餐',birthday:'生日派对',fuji:'富士山',tokyo:'东京塔',home:'阳光客厅',xmas:'圣诞小屋',fireworks:'跨年烟花',studio:'黑白影棚',disco:'Y2K 镜球'};
const sceneNames={'':'原背景',...commonScenes};
for(const room of Object.values(roomEditions)){
 for(const [key,name] of room.editions)sceneNames[key]=name;
}
const portraitMasks=new WeakMap(),portraitJobs=new WeakMap();
let portraitErr='',activeMask=null,maskEpoch=0,liveBusy=false,maskStart=0,sceneId=0;
let matteLayer=null,mixedStill=null;
function invalidateMask(){
 activeMask=null;mixedStill=null;maskStart=0;maskEpoch++;
}
function mixedPreview(){
 if(!locks.some(Boolean)||owner().base||videoStream)return null;
 const f=owner(),key=[baseAt(),...locks,split,f.zoom,f.flip,f.panX,f.panY];
 if(mixedStill&&key.every((v,i)=>v===mixedStill.key[i]))return mixedStill.photo;
 const photo=snapshot();mixedStill={key,photo};return photo;
}
function stillSource(f){
 if(f.base)return f.base;
 if(videoStream)return null;
 if(f!==owner()){
  if(!previewRoll())return null;
  return samples[who][frames.indexOf(f)]||null;
 }
 return mixedPreview()||samples[who][pose];
}
// Refinements are strokes in source coordinates, so a later crop or flip keeps them aligned.
let penMode='',penPointer=null,penHint=null;
const fixesCache=new WeakMap();
function correctedMask(img,f){
 if(!img||!f.base||!f.fixes?.length)return img;
 const last=f.fixes[f.fixes.length-1],cached=fixesCache.get(f);
 if(cached&&cached.stroke===last&&cached.n===last.path.length&&cached.src===img)return cached.layer;
 const scale=Math.min(1,1440/Math.max(f.base.width,f.base.height));
 const w=Math.max(1,Math.round(f.base.width*scale)),h=Math.max(1,Math.round(f.base.height*scale));
 const layer=cached&&cached.layer.width===w&&cached.layer.height===h?cached.layer:canvas(w,h);
 const b=ctx(layer);b.save();b.clearRect(0,0,w,h);b.drawImage(img,0,0,w,h);
 for(const {path,mode,thickness} of f.fixes){
  b.globalCompositeOperation=mode==='keep'?'source-over':'destination-out';
  const pts=[thickness*w];
  for(let i=0;i<path.length;i+=2)pts.push(path[i]*w,path[i+1]*h);
  paintStroke(b,pts);
 }
 b.restore();fixesCache.set(f,{layer,stroke:last,n:last.path.length,src:img});
 return layer;
}
function penXY(p){
 const f=owner(),{w,h,limX,limY}=fit(f.base,f);
 return [.5+(p.x-W/2-clamp(f.panX,-limX,limX))*(f.flip?-1:1)/w,.5+(p.y-H/2-clamp(f.panY,-limY,limY))/h];
}
function penDown(e,p){
 if(!penMode||!owner().base||!owner().bg||penPointer!==null)return;
 const f=owner();mark();
 f.fixes=[...(f.fixes||[]),{path:penXY(p),mode:penMode,thickness:Number($('pen').value)/fit(f.base,f).w}];
 penPointer=e.pointerId;penHint=p;$('stage').setPointerCapture(e.pointerId);$('undoDetail').disabled=false;draw();
}
function penMove(e){
 if(!penMode||!owner().base||busy||playing)return;
 const p=onStage(e.clientX,e.clientY);penHint=p;
 if(e.pointerId===penPointer){
  e.preventDefault();
  const paths=owner().fixes;if(paths?.length)paths[paths.length-1].path.push(...penXY(p));
 }
 draw();
}
function penCircle(b){
 if(!penHint||!penMode)return;
 b.save();b.beginPath();b.arc(penHint.x,penHint.y,Number($('pen').value)/2,0,PI*2);
 b.strokeStyle='#fff';b.lineWidth=5;b.stroke();b.strokeStyle=penMode==='keep'?'#1c1c1c':'#335a99';b.lineWidth=2;b.stroke();b.restore();
}
function stopPen(){
 penMode='';penPointer=null;penHint=null;
}
function setPen(mode){
 const same=mode===penMode;resetSelection();penMode=same?'':mode;
 reflectScenes();actbar();draw();
 if(penMode)ensureView();
}
function initPen(){
 $('keepDetail').onclick=()=>setPen('keep');$('eraseDetail').onclick=()=>setPen('erase');
 $('finishDetail').onclick=()=>setPen('');
 $('undoDetail').onclick=()=>{
  const f=owner();if(!f.fixes?.length)return;
  mark();f.fixes=f.fixes.slice(0,-1);draw();reflectScenes();updateStrip();
 };
 $('pen').oninput=e=>{text('penVal',e.target.value);draw()};
 $('stage').addEventListener('pointerleave',()=>{if(penMode&&penPointer===null){penHint=null;draw()}});
}

function currentMask(f){
 const img=stillSource(f);
 return img?correctedMask(portraitMasks.get(img),f):activeMask;
}
function sceneFallback(){
 portraitErr='这台设备没能完成人像抠图，已保留原背景。可用新版浏览器重试。';
 for(const f of frames)f.bg='';
 invalidateMask();reflectScenes();say(portraitErr,5200);
}
function prepareStill(img){
 if(portraitMasks.has(img))return Promise.resolve(true);
 if(portraitJobs.has(img))return portraitJobs.get(img);
 const run=(async()=>{
  try{
   const segment=await window.fourVision.load('portrait');
   if(!frames.some(f=>f.bg&&stillSource(f)===img))return false;
   const small=capImage(img,576),mask=await segment(small);
   portraitMasks.set(img,mask);return true;
  }catch(_){
   if(frames.some(f=>f.bg&&stillSource(f)===img))sceneFallback();
   return false;
  }finally{
   portraitJobs.delete(img);
   if(ready&&!exportMode){reflectScenes();draw();updateStrip();if(tab==='filters')showLooks()}
  }
 })();
 portraitJobs.set(img,run);return run;
}
function syncScenes(){
 for(const f of frames){
  if(!f.bg)continue;
  const img=stillSource(f);if(img)prepareStill(img);
 }
 reflectScenes();
}
function updateLiveMask(){
 if(!isLive()||!owner().bg||liveBusy||document.hidden||performance.now()-maskStart<92)return;
 const stamp=maskEpoch,f=owner();
 maskStart=performance.now();liveBusy=true;
 (async()=>{
  try{
   const segment=await window.fourVision.load('portrait');
   if(!isLive()||!f.bg||stamp!==maskEpoch||f!==owner())return;
   const thumb=canvas(384,288),b=ctx(thumb);b.scale(thumb.width/W,thumb.height/H);liveBase(b);
   const mask=await segment(thumb);
   if(stamp!==maskEpoch||!isLive()||f!==owner()||!f.bg)return;
   const first=!activeMask;activeMask=mask;
   if(first){reflectScenes();if(tab==='filters')showLooks()}
  }catch(_){if(stamp===maskEpoch&&isLive()&&f.bg)sceneFallback()}
  finally{liveBusy=false}
 })();
}
function paintScene(b,f,stage=false){
 const raw=c=>stage?liveBase(c):cover(c,f.base,f);
 if(!f.bg||!backdrops[f.bg]){raw(b);return}
 const mask=currentMask(f);
 if(!mask){raw(b);return}
 if(!matteLayer)matteLayer=canvas(W,H);
 const fg=ctx(matteLayer);
 fg.clearRect(0,0,W,H);fg.save();raw(fg);fg.globalCompositeOperation='destination-in';
 // Portrait masks from saved photographs are in source coordinates. Live masks include framing and split.
 if((!f.base&&videoStream)||(!f.base&&locks.some(Boolean)))fg.drawImage(mask,0,0,W,H);
 else cover(fg,mask,f);
 fg.restore();
 drawScenery(b,f.bg,0,0,W,H);
 b.drawImage(matteLayer,0,0,W,H);
}
function reflectScenes(){
 const f=owner(),pet=isPet(who)||f.pet;
 const canFix=!!(f.bg&&f.base&&portraitMasks.has(f.base)&&!pet);
 if(!canFix&&penMode){stopPen();actbar()}
 hide('matteTools',!canFix);hide('retouch',!penMode);hide('finishDetail',!penMode);
 pressed('keepDetail',penMode==='keep');pressed('eraseDetail',penMode==='erase');
 $('undoDetail').disabled=!f.fixes?.length;
 text('penHelp',penMode==='keep'?'在照片上涂抹，把手机或头发补回来。':'涂掉多余的原图，露出新背景。');
 const custom=typeof f.bg==='string'&&f.bg.startsWith('local-');
 for(const btn of $('places').children){
  pressed(btn,btn.dataset.scene===f.bg);btn.disabled=!!pet&&!!btn.dataset.scene;
 }
 pressed('sceneFile',custom);pressed('sceneReset',!f.bg);
 for(const id of ['sceneFile','bgAll','bgSeries'])$(id).disabled=!!pet;
 $('sceneReset').disabled=!!pet||!f.bg;
 text('bgAll',f.bg?'四格用同一张':'还原四格背景');
 const picked=custom?'自带背景':sceneNames[f.bg];
 text('sceneInfo',pet?'宠物合照':f.bg?picked:'点图换背景');
 const note=pet?'宠物合照保留原背景，避免抠掉毛茸茸的小伙伴。':portraitErr||
  (f.bg&&!currentMask(f)?'正在本机抠出人像…':canFix?'用「补回来」保留手里的物件。':'自动抠图在本机完成。');
 text('sceneStatus',note);
}
function changeScene(key){
 if(busy||playing||exportMode||key&&(isPet(who)||owner().pet))return;
 if(owner().bg!==key){mark();owner().bg=key}
 portraitErr='';if(!key)invalidateMask();refresh();
}
let sceneGroup=rooms[roomIndex].key;
function selectSceneGroup(key){
 sceneGroup=key;
 const common=key==='library',gallery=$('places');
 gallery.dataset.collection=key;
 gallery.setAttribute('aria-label',common?'更多背景':roomEditions[key].short+'背景');
 for(const b of $('sceneGroups').children)pressed(b,b.dataset.collection===key);
 for(const b of gallery.children)b.hidden=b.dataset.collection!==key;
 hide('bgSeries',common);
 $('scenery').scrollTop=0;
 reflectScenes();
}
function changeAllScenes(series){
 if(busy||playing||exportMode||owner().pet||isPet(who))return;
 const chosen=owner().bg,room=roomEditions[sceneGroup];
 if(series&&!room)return;
 let skipped=false;
 const scenes=frames.map((f,i)=>{
  const key=series?room.editions[i][0]:chosen;
  if(f.pet&&key){skipped=true;return ''}
  return key;
 });
 if(scenes.every((bg,i)=>bg===frames[i].bg)){
  say(series?'已经用上这组背景了。':chosen?'四格已是同一个背景。':'四格都是原背景。',1700);return;
 }
 mark();
 frames.forEach((f,i)=>{f.bg=scenes[i]});
 if(!scenes.some(Boolean))invalidateMask();
 portraitErr='';refresh();
 const note=series?'已按顺序配上'+room.short+'的四张背景。':chosen?'四格已用上同一张背景。':'四格已恢复原背景。';
 say(note+(skipped?'宠物合照保留原背景。':''));
}
function setupScenes(){
 for(const [key,room] of [...Object.entries(roomEditions),['library',{short:'更多'}]]){
  const b=button(room.short,()=>selectSceneGroup(key));
  b.dataset.collection=key;b.setAttribute('aria-controls','places');
  $('sceneGroups').append(b);
  const entries=room.editions||Object.entries(commonScenes);
  for(const [id,label] of entries){
   const tile=button('',()=>changeScene(id),'look place');
   const preview=canvas(256,192);drawScenery(ctx(preview),id,0,0,256,192);
   tile.append(preview,document.createTextNode(label));
   tile.dataset.scene=id;tile.dataset.collection=key;
   $('places').append(tile);
  }
 }
 $('sceneReset').onclick=()=>changeScene('');
 $('bgAll').onclick=()=>changeAllScenes(false);
 $('bgSeries').onclick=()=>changeAllScenes(true);
 $('sceneFile').onclick=()=>$('bgFile').click();
 $('bgFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const f=owner();try{
   const image=await decodeFile(file,1800);if(f!==owner()||exportMode||playing||busy)return;
   const key='local-'+(++sceneId),bg=canvas(W,H);cover(ctx(bg),image,blank());backdrops[key]=bg;changeScene(key);
  }catch(_){say('背景没有打开，试试 JPG、PNG 或 WebP。')}
 };
 selectSceneGroup(sceneGroup);
}
function clearUserBackgrounds(){
 for(const key of Object.keys(backdrops))if(key.startsWith('local-'))delete backdrops[key];
 portraitErr='';invalidateMask();matteLayer=null;
}

// The extra strip is real camera space. Only the left 4:3 region can reach snapshot()/export.
let wideCamera=null,railOn=false,railPage=0,railToken=0,railTimer=0,handModel=null;
let palm=null,held=null,palmTime=0,waitingForHand=false,handInput=null,handNoteUntil=0;
let handSpan=0,canPinch=false,openSince=null,handEpoch=0;
const railHint='把手伸到右侧道具架，捏住喜欢的道具移进来。';
function handNote(state,message,linger=0){
 const el=$('grabNote');
 if(el.dataset.state!==state)el.dataset.state=state;
 if(el.textContent!==message)el.textContent=message;
 handNoteUntil=linger?performance.now()+linger:0;
}
function drawWide(){
 if(!isLive()||!owner().railCrop)return;
 if(!wideCamera)wideCamera=canvas(1920,H);
 const v=$('stream'),b=ctx(wideCamera),ratio=Math.max(1920/v.videoWidth,H/v.videoHeight);
 const w=v.videoWidth*ratio,h=v.videoHeight*ratio;
 b.save();b.translate(960,H/2);if(mirrorVideo)b.scale(-1,1);
 b.drawImage(v,-w/2,-h/2,w,h);b.restore();
}
function rawView(c){
 const f=owner();
 if(!f.base&&f.railCrop&&wideCamera&&isLive()){
  const z=railOn?1:f.zoom,px=clamp(f.panX,-W*(z-1)/2,W*(z-1)/2),py=clamp(f.panY,-H*(z-1)/2,H*(z-1)/2);
  c.save();c.translate(W/2+px,H/2+py);if(f.flip&&!railOn)c.scale(-1,1);
  c.drawImage(wideCamera,0,0,W,H,-W*z/2,-H*z/2,W*z,H*z);c.restore();return;
 }
 cover(c,baseAt(),f,!f.base&&!!videoStream&&mirrorVideo);
}
function clearHand(){
 handEpoch++;palm=null;held=null;palmTime=0;
 handSpan=0;canPinch=false;openSince=null;
}
function railUI(){
 $('view').classList.toggle('reach',railOn);
 for(const id of ['handRail','handCue','grabBar'])hide(id,!railOn);
 $('cutLine').style.left=split*(railOn?75:100)+'%';pressed('grab',railOn);
 text('grab',waitingForHand?'准备中…':railOn?'收起道具架':'隔空拿道具');
 $('grab').disabled=waitingForHand;
 pressed('quickGrab',railOn);
 text('quickGrabText',waitingForHand?'准备中…':railOn?'收起道具架':'隔空拿道具');
 $('quickGrab').disabled=waitingForHand||playing||busy;
}
function stopRail(redraw=false){
 if(railOn)for(const id of ['handRail','handCue']){const img=$(id);ctx(img).clearRect(0,0,img.width,img.height)}
 railToken++;waitingForHand=false;railOn=false;clearHand();handInput=null;handNoteUntil=0;
 clearTimeout(railTimer);railUI();
 if(redraw&&ready){refresh();say('已收起道具架，保留刚才的构图。点「调整」里的复位回到原画面。',3800)}
}
function changeRail(reset=false){
 railPage=reset?0:(railPage+1)%3;clearHand();
 text('moreRail','换一排 '+(railPage+1)+'/3');
 handNote('waiting',railHint);
}
// A spread thumb and index finger mean "drop". Only the palm, from the
// wrist to the knuckles, is used as a ruler for near/far movement.
function palmSpan(point){
 const wrist=point(0),width=distance(point(5),point(17));
 const length=(distance(wrist,point(5))+2*distance(wrist,point(9))+distance(wrist,point(13)))/4;
 return Math.max(25,.76*Math.max(width,length)+.24*Math.min(width,length));
}
function beginAirHold(group,id,byTouch=false){
 if(!palm||(!byTouch&&palm.x<W)||!availableHere(group)||!currentSlot(owner()))return;
 if(owner().layers.length>=32){
  handNote('seen','这一格已满，点选道具即可移除。',2000);return;
 }
 const prop=newProp(group,id,palm.x,palm.y);
 held={frame:owner(),prop,byTouch,dx:.5-prop.ax,dy:.5-prop.ay,startSize:prop.size,reference:0};
 resetSelection();actbar();moveInHand();
}
function moveInHand(){
 if(!held||!palm)return;
 const h=held,o=h.prop;
 if(!h.byTouch&&palm.x<W){
  if(!h.reference)h.reference=handSpan;
  const ratio=handSpan/h.reference;
  const target=clamp(h.startSize*(Math.abs(ratio-1)<.04?1:ratio),45,2260);
  if(Math.abs(target/o.size-1)>.018)o.size=target;
 }
 o.x=palm.x+h.dx*o.size;o.y=palm.y+h.dy*o.size;
 // Keep a clickable portion inside the photo, including the low pivot of clothing.
 if(palm.x<W){
  o.x=clamp(o.x,0,W);o.y=clamp(o.y,0,isClothing(o.pack,o.id)?H*1.53:H);
 }
}
function releaseAirHold(lost=false){
 if(!held)return;
 const f=owner(),h=held;
 const dropped=h.frame===f&&palm&&palm.x<W&&f.layers.length<32;
 // Keep the live player on release so the cable can finish settling.
 // Only the shutter freezes a moving cord mid-swing.
 const arranged=dropped?layersInHand(f):null;
 // End this grab before repainting, so the first released frame is clean.
 clearHand();
 if(!arranged){handNote('waiting','已放回道具架。',1100);draw();return}
 mark();f.layers=arranged;
 resetSelection();actbar();draw();updateStrip();
 if(playing)$('undo').disabled=true;
 handNote('waiting',h.prop.wire?'放好了。用鼠标或手指拖耳塞到耳边。':lost?'道具已停在最后的位置，点它可以微调。':'放好了。想微调时，点一下道具。',2100);
}
function handScaleBadge(b,viewWidth){
 const px=clamp(13*1920/Math.max(viewWidth,1),32,70);
 const label=Math.round(held.prop.size/held.startSize*100)+'%';
 b.save();b.font='650 '+px+'px -apple-system, system-ui, sans-serif';
 b.textAlign='center';b.textBaseline='middle';
 const w=b.measureText(label).width+px*1.1,h=px*1.6;
 const x=clamp(palm.x-w/2,16,W-w-16);
 const y=palm.y>h+px+30?palm.y-h-px-24:palm.y+px+24;
 b.fillStyle='rgba(12,26,51,.83)';b.beginPath();
 if(b.roundRect)b.roundRect(x,y,w,h,h/2);else b.rect(x,y,w,h);
 b.fill();b.fillStyle='#fff';b.fillText(label,x+w/2,y+h*.52);b.restore();
}
function drawRail(){
 if(!railOn||!wideCamera)return;
 const rail=$('handRail'),cue=$('handCue'),c=ctx(rail),b=ctx(cue);
 c.save();c.setTransform(.75,0,0,.75,0,0);
 c.drawImage(wideCamera,W,0,480,H,0,0,480,H);
 c.fillStyle='rgba(255,255,255,.36)';c.fillRect(0,0,480,H);
 c.fillStyle='rgba(255,255,255,.88)';c.fillRect(0,0,6,H);
 b.clearRect(0,0,cue.width,cue.height);
 b.save();b.setTransform(.75,0,0,.75,0,0);
 for(let row=0;row<3;row++){
  const i=row+3*railPage,y=row*360+180;
  const hovering=palm&&palm.x>=W&&Math.floor(palm.y/360)===row&&!held;
  c.beginPath();c.arc(240,y,150,0,PI*2);c.fillStyle=hovering?'#fff':'rgba(255,255,255,.56)';c.fill();
  if(hovering){c.lineWidth=9;c.strokeStyle='#335a99';c.stroke()}
  c.globalAlpha=held&&held.prop.pack===pack&&held.prop.id===i ? .27 : .95;
  c.drawImage(shelfImage(pack,i),99,y-141,282,282);c.globalAlpha=1;
 }
 c.restore();
 if(palm&&(held||palm.x>=W)){
  // Let a prop span the seam. Once the pinch is inside the photo the
  // stage already paints its left part, so only finish the right edge here.
  if(held){
   b.save();
   if(palm.x<W){b.beginPath();b.rect(W,0,480,H);b.clip()}
   if(palm.x<W)paintLayer(b,held.prop);
   else paintLayer(b,held.prop.wire?{...held.prop,wire:null}:held.prop);
   b.restore();
  }
  if(playing&&held&&palm.x<W){b.restore();return}
  // Even at the seam, the idle cursor is confined to the shelf.
  if(!held){b.beginPath();b.rect(W,0,480,H);b.clip()}
  if(held&&!held.byTouch&&palm.x<W){
   // Only the loose prop has corner marks. This cue canvas never exports.
   const o=held.prop,{w,h,y}=worn.box(o),t=Math.min(38,w*.38,h*.52);
   b.save();b.beginPath();b.rect(0,0,W,H);b.clip();
   b.translate(o.x,o.y);b.rotate(o.angle);b.translate(0,y);b.strokeStyle='#fffe';b.lineWidth=4;
   b.shadowColor='#16244699';b.shadowBlur=5;
   for(const sx of [-1,1])for(const sy of [-1,1]){
    b.beginPath();b.moveTo(sx*w,sy*(h-t));b.lineTo(sx*w,sy*h);b.lineTo(sx*(w-t),sy*h);b.stroke();
   }
   b.restore();handScaleBadge(b,cue.clientWidth);
  }
  b.beginPath();b.arc(palm.x,palm.y,held?14:27,0,2*PI);
  b.lineWidth=12;b.strokeStyle='#fff';b.stroke();b.lineWidth=6;b.strokeStyle='#335a99';b.stroke();
  if(held){b.fillStyle='#335a99';b.fill()}
 }
 b.restore();
}
function readHand(landmarks){
 const now=performance.now();
 const idle=()=>{
  if(palm)clearHand();
  if(now>=handNoteUntil)handNote('waiting',railHint);
 };
 if(!landmarks||landmarks.length<21){
  if(!held)idle();
  else if(now-palmTime>600)releaseAirHold(true);
  return;
 }
 const pt=i=>({x:landmarks[i].x*1920,y:landmarks[i].y*H});
 const a=pt(4),b=pt(8),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 // Gate on the unsmoothed fingertip midpoint. Ordinary hand movements in
 // the portrait neither arm the shelf nor leave a cursor trailing behind.
 if(!held&&(x<W||x>=1920||y<0||y>=H)){idle();return}
 const span=palmSpan(pt),gap=distance(a,b)/span;
 const dt=clamp(now-palmTime,12,125);palmTime=now;
 // Freeze while the fingers open, to keep the last deliberate placement.
 if(held&&gap>.58){
  if(openSince===null)openSince=now;
  if(gap>=.84||now-openSince>=45)releaseAirHold();
  return;
 }
 openSince=null;
 const rate=1-Math.exp(-dt/44);
 const px=clamp(x,0,1919),py=clamp(y,0,H-1);
 palm=palm?{x:palm.x+rate*(px-palm.x),y:palm.y+rate*(py-palm.y)}:{x:px,y:py};
 const ease=1-Math.exp(-dt/(Math.abs(span-handSpan)>handSpan*.12?65:115));
 handSpan=handSpan?handSpan+ease*(span-handSpan):span;
 if(!held){
  // Every new grab requires an open hand in the right-hand shelf first.
  const id=3*railPage+Math.floor(palm.y/360);
  if(gap>.58)canPinch=true;
  if(canPinch&&gap<.34){
   canPinch=false;
   beginAirHold(pack,id);
   if(!held)return;
  }else{
   if(now>=handNoteUntil)handNote('seen',canPinch?
    '对准了「'+collections[pack][id+1]+'」，捏住往左移。':
    '张开拇指和食指，对准道具再捏住。');
   return;
  }
 }
 moveInHand();
 handNote('picked',palm.x<W?'靠近镜头放大，远离镜头缩小。张开手指放下。':
  '拿到了「'+held.prop.name+'」，捏住往左移。');
}
async function watchHand(token){
 if(!railOn||token!==railToken||!isLive())return;
 if(!busy&&!document.hidden&&!$('dialog').open&&!points.size&&!partDrag&&wideCamera){
  try{
   if(!handInput)handInput=canvas(544,306);
   ctx(handInput).drawImage(wideCamera,0,0,544,306);
   const epoch=handEpoch;
   const pts=await handModel(handInput);
   if(railOn&&token===railToken&&epoch===handEpoch&&!busy&&!document.hidden&&!$('dialog').open&&isLive()&&!points.size&&!partDrag)readHand(pts);
  }catch(_){
   if(token===railToken){stopRail();draw();say('本机手势识别暂停了，仍可用鼠标或手指拖入道具。',4600)}
   return;
  }
 }else if(!held?.byTouch)clearHand();
 if(railOn&&token===railToken)railTimer=setTimeout(()=>watchHand(token),38);
}
async function startRail(){
 if(busy||playing||exportMode)return;
 if(railOn){stopRail(true);return}
 if(waitingForHand)return;
 if(locks.some(Boolean)){say('先拍好这格或松开定格，再切到宽幅取景。');return}
 if(owner().base&&nextFree()===undefined){say('先点「换照片」，选「重拍这格」打开相机。');return}
 if(tab!=='props')setPanel('props');
 if(owner().base&&videoStream)chooseIndex(nextFree());
 if(!videoStream)await startCam();
 if(!isLive()||tab!=='props'||exportMode||document.hidden)return;
 const token=++railToken,f=owner();waitingForHand=true;railUI();
 say('正在准备本机手势识别，首次打开会慢一点。');
 try{
  handModel=await window.fourVision.load('pinch');
  if(token!==railToken||!isLive()||playing||busy||owner()!==f||tab!=='props'||locks.some(Boolean))return;
  mark();resetCrop(f);f.railCrop=true;railOn=true;resetSelection();invalidateMask();changeRail(true);
  drawWide();railUI();refresh();watchHand(token);ensureView();$('stage').focus({preventScroll:true});
 }catch(_){if(token===railToken)say('手势组件未能启动。请用新版浏览器，或把道具直接拖进照片。',5200)}
 finally{if(token===railToken){waitingForHand=false;railUI()}}
}
function setupRail(){
 $('quickGrab').onclick=$('grab').onclick=startRail;$('endRail').onclick=()=>stopRail(true);
 $('moreRail').onclick=()=>{changeRail();$('stage').focus({preventScroll:true})};
 // The outside rail also works by touch if the camera cannot keep the hand in sight.
 const el=$('handRail');let drag=null;
 el.onpointerdown=e=>{
  if(!railOn||playing||busy||!e.isPrimary)return;
  el.setPointerCapture(e.pointerId);
  const r=el.getBoundingClientRect(),j=clamp(Math.floor(3*(e.clientY-r.top)/r.height),0,2);
  drag={id:e.pointerId,n:railPage*3+j};clearHand();
  partDrag={id:e.pointerId,moved:true,x:e.clientX,y:e.clientY};
 };
 el.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const r=$('view').getBoundingClientRect();
  palm={x:1920*(e.clientX-r.left)/r.width,y:H*(e.clientY-r.top)/r.height};
  if(!held)beginAirHold(pack,drag.n,true);
  else moveInHand();
 };
 el.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const n=drag.n,p=onStage(e.clientX,e.clientY);drag=null;stopPart();clearHand();
  if(!railOn)return;
  if(p.in)putObject(pack,n,p.x,p.y);else if(el.contains(document.elementFromPoint(e.clientX,e.clientY)))putObject(pack,n);
 };
 el.onpointercancel=el.onlostpointercapture=()=>{if(drag){drag=null;stopPart();clearHand()}};
}

// A burst never starts automatically. Capture in memory with neither sound nor a flash overlay.
async function petBurst(){
 if(playing||busy||exportMode||owner().base||!isPet(who))return;
 if(!videoStream)await startCam();
 if(!isLive()||owner().base||!isPet(who)||playing||busy)return;
 comparePhoto(false);const seq=++seqId,f=owner(),shots=[];playing=true;resetSelection();refresh();
 const task=currentTask(),delay=Math.max(Number($('timer').value),task&&(task.covered||task.play)?5:0);
 if(delay){
  hide('countdown',false);text('hintBig',mission?tellTask():'轻轻靠近，接下来会静音连拍');
  for(let i=delay;i>0;i--){if(seq!==seqId)return;text('bigNum',i);await wait(1000)}
  if(seq!==seqId)return;hide('countdown');
 }
 for(let i=0;i<6;i++){
  if(seq!==seqId)return;
  if(document.hidden||!isLive()||f!==owner()){cancelCapture();return}
  if(railOn)drawWide();
  const layers=layersInHand(f,true).map(wires.freeze);
  shots.push({photo:snapshot(),layers});text('cancelSeries','停止抓拍 · '+(i+1)+' / 6');
  if(i<5)await wait(235);
 }
 playing=false;text('cancelSeries','停一下');refresh();
 const grid=document.createElement('div');grid.className='petPicks';
 shots.forEach(({photo:shot,layers},i)=>{
  const preview=canvas(400,300),tmp={...f,layers,base:shot,bg:'',railCrop:false};resetCrop(tmp);paintPhoto(preview,tmp);
  const b=button('',()=>{
   $('dialog').close();if(owner()!==f)return;
   mark();f.bg='';f.pet=true;f.layers=layers;f.fixes=[];f.base=shot;f.sample=false;resetCrop(f);cancelLocks();resetSelection();
   if(count()===4)stopCam(false);refresh();
  },'petPick');
  b.append(preview,document.createTextNode('第 '+(i+1)+' 张'));grid.append(b);
 });
 modal('这六张，最喜欢哪张？',['点一张放进这一格。其他五张不会保存。'],[['都不要',null,'outline'],['再拍一组',petBurst]],grid);
}

function openPhone(){
 const panel=$('phoneTemplate').content.firstElementChild.cloneNode(true);
 modal('手机打开',[],[],panel);
 window.FourPhone.mount(panel);
}
$('phoneOpen').onclick=openPhone;
function showLicense(){
 const license=$('license');if(!license){window.open('本地组件/LICENSE.txt','_blank','noopener');return}
 const pre=document.createElement('pre');pre.textContent=$('iconLicense').textContent+'\n'+$('typeLicenses').textContent+'\n'+license.textContent;
 modal('第三方许可',[],[],pre);
}
function info(){
 const box=document.createElement('div');box.className='helpList';
 const entries=[
  ['第一次怎么拍？','点「打开相机」，按快门拍第一张，再点「拍下一格」。点「连拍四格」可以自动倒数。手机里已有照片，点「从相册选」，一次最多选四张。'],
  ['房间里有哪些小机关？','延南照相馆里可以点冰美式和雏菊。丝绒化妆室里，拖动红色帘边开合帘子，点首饰盒戴珍珠链。夜雨盥洗室里，点右下角的镜前灯切换明暗，拖动把手开合玻璃门。合上帘子或移门后，仍可点「关闭相机」。'],
  ['中途能换拍照亭吗？','点右下角的箭头就能换一间，电脑也能用方向键。手机上可以在标题或墙面左右滑。还没开始拍时，每间有自己的样片。换亭后，你已拍或选入的照片、镜头和编辑都保留。刷新或关闭网页前请先保存。'],
  ['想用样片试效果','点「用样片」，选整组或单张，放进相纸后就能加道具和滤镜。点「换照片」可改成自己的照片。'],
  ['不知道怎么摆姿势','在「姿势」里选和谁拍，点动作看示范。相机里的示范在倒数时会隐藏。想换个玩法，可以抽任务卡，和朋友演一场四格小剧场。'],
  ['两个人想分开拍','开相机，点「分开拍」。谁先准备好就定住那边，再拍另一边。两个人的手跨过中线时，一起拍效果更好。'],
  ['道具怎么拿在手上？','点「隔空拿道具」，把手伸到右侧架子，张开拇指和食指，用蓝圈对准道具。捏住移进照片，靠近镜头放大，远离镜头缩小。张开手指放下，也可以捏着拍。'],
  ['怎么戴有线耳机？','选 Y2K 或数码里的随身听，把两只白色耳塞分别拖到耳边。也能点「试戴」或「一人一只」，再用手微调。拖中间的分线扣调节弧度，点「收线」把耳塞收回机身旁边。'],
  ['怎么调贴纸的角度？','选中贴纸后点「旋转」。拖动角度滑杆，或用减号和加号每次转一度。「归零」让道具回正。手机也可以用两根手指一边旋转一边缩放。'],
  ['怎么擦掉一部分道具？','点照片里的道具，再点「局部擦除」。拖动「笔刷大小」时，小圆圈会显示擦除范围。涂在道具上就能露出手指，耳机线也能擦。擦多了点「撤一笔」，「全部还原」会还原这件道具上所有擦过的地方。想去掉整件道具就点「移除」。'],
  ['放下后怎么再调？','松手后道具就固定了，可以随意摆姿势。想再调整，点选道具，拖动位置，用右下角的蓝点缩放。也可以双指旋转和缩放。点「完成」收起编辑框。'],

  ['其他房间的贴纸在哪？','点道具架上的「限定」小吊牌可以看四间的道具，点房间名就能过去。每间有自己的贴纸。同一格只能用一间的道具，四格可以分开去拍。'],
  ['校园和应援怎么选？','弘大拍贴机有 K-pop 应援。延南照相馆有韩女高、美高和中国高中。点一个分类，就能单独选道具或一键装饰。'],
  ['怎么换一套贴纸？','先选下方的分类，再点「一键装饰」。选 Y2K 就只换 Y2K，选美式字就只换美式字。切分类后点「换一套」才会替换原搭配。手动放的道具会保留。'],
  ['给四格换背景','点「背景」，选一张替换当前格。点「四格各一张」会按顺序用上本组四张图。选「更多」可以找便利店等原有场景。宠物合照保留实景。'],
  ['相纸外面也能换景吗？','在排版页选分享图或手机壁纸，就能在「相纸外的背景」选房间布景，整张照片都会保留。'],
  ['怎么保存？','点「排版与保存」，可以换相纸、写留言。日期默认用设备当天的日期。iPhone 点「存到相册」，在系统菜单选「存储图像」。下载会保存到文件夹。'],
  ['手机上继续玩','右上角的二维码只打开拍摄页。照片留在当前设备，刷新或关闭前要先保存。']
 ];
 entries.forEach(([title,line],i)=>{
  const d=document.createElement('details'),h=document.createElement('summary'),p=document.createElement('p');
  h.textContent=title;p.textContent=line;d.open=i===0;d.append(h,p);box.append(d);
 });
 modal('使用帮助',[],[],box);
}
function showCredits(){
 modal('关于样片与道具',[
 '四间的主题样片和原有六组样片由 AI 生成，出镜人物均为虚构的成年人。房间用网页绘制，道具和背景为本项目制作。',
 '自动换景和隔空拿道具使用 Google MediaPipe，在你的浏览器里计算。仅识别人像轮廓或手部关键点。组件遵循 Apache License 2.0。',
 '界面图标来自 Phosphor Icons，遵循 MIT 许可。三款拉丁字体 Parisienne、Anton、Silkscreen 遵循 SIL 开源字体许可。',
 '二维码由本机使用 Kazuhiko Arase 的 QRCode for JavaScript 生成，遵循 MIT 许可。网址不会发送给第三方制码服务。',
 '照片在你的浏览器内处理。页面没有登录、外传照片、分析跟踪或云端相册。下载后的文件由你的设备管理。',
 '导出的相纸不附加水印。请用自己有权使用的图片作道具，分享合照前也记得问问同伴。'
 ],[['第三方许可',showLicense,'outline']]);
}
function setLarge(on){
 document.body.classList.toggle('bigView',on);pressed('enlarge',on);
 text('enlarge',on?'退出放大':'放大取景');
 $('enlarge').setAttribute('aria-label',on?'退出放大':'放大取景');
 $('enlarge').title=(on?'退出放大':'放大取景')+'（F）';
 if(on){resetSelection();actbar();draw();$('stage').focus({preventScroll:true})}
 window.scrollTo(0,0);
}
function toggleLarge(){
 if(!exportMode&&!playing&&!busy)setLarge(!document.body.classList.contains('bigView'));
}
function reset(){
 comparePhoto(false);filmCache=new WeakMap();grades?.release();$('filmDetails').open=false;setLarge(false);
 cancelCapture();stopCam(false);stopPart();points.clear();gesture=null;old=[];
 storyKey='';previousPaper=defaultPaper;presetBG=false;hide('inspire',false);
 $('paperFold').open=$('formatFold').open=false;taskDecks.clear();frames=emptyStrip();at=0;who=rooms[roomIndex].sample;pose=0;guideOn=false;mission=false;selectedPrint=0;
 front=mirrorVideo=true;quiet=savedSound=false;clearUserBackgrounds();cancelLocks();resetSelection();
 exportMode=false;hide('desk',false);hide('paper');pressed('shootTab',true);pressed('printTab',false);

 mountKey='cherry';showMountGroup(rooms[roomIndex].key);selectSceneGroup(rooms[roomIndex].key);$('layout').value='strip';$('width').value=1080;$('edge').value=66;$('round').value=13;styleId=defaultPaper;
 ctx($('result')).clearRect(0,0,$('result').width,$('result').height);
 $('caption').value='';followToday=true;$('dateOn').checked=true;$('day').disabled=false;syncPaperDate();
 $('order').replaceChildren();$('looks').replaceChildren();
 trayMemory.delete(rooms[roomIndex].key);pack=rooms[roomIndex].rack;updatePieces();setPanel('props');refresh();say('这一卷已清空。')
}
// All rooms share one mirror. No photo, media stream or editing state is
// mounted in a moving layer. Only untouched demonstration portraits follow the room.
let roomMoving=false,pendingMoves=0,houseCurtain=null;
const trayMemory=new Map();
function chooseTray(key){
 if(roomMoving||!requireTray(key))return;
 trayMemory.set(document.body.dataset.booth,key);
 pack=key;updatePieces();
}
const wrapRoom=i=>(i+rooms.length)%rooms.length;
const roomScene=i=>document.querySelector('[data-interior="'+rooms[i].key+'"]');
function canChangePortraits(){
 return previewRoll()&&!!roomPortraits[who]&&!mission&&!guideOn&&!storyKey&&!splitMode&&
  canTourDecor()&&frames.every(f=>!f.bg&&!f.fixes?.length&&f.zoom===1&&!f.turn&&!f.flip);
}
function alignRoomFrames(room,slot){
 const guide=!!roomPortraits[who]&&!mission&&!guideOn&&!splitMode;
 const touring=canChangePortraits();
 if(storyKey&&!availableHere(shoots[storyKey].pack,room)){
  // Keep finished shots exactly as composed. A prompt from the previous
  // room must never direct the next shot or remove an earlier decoration.
  for(const f of frames){
   if(!f.shootPrev)continue;
   if(!f.base)restoreStorySettings(f);
   else delete f.shootPrev;
  }
  storyKey='';presetBG=false;previousPaper=styleId;
 }
 for(const f of frames)if(!f.base)moveStack(f,room.key);
 if(Number.isInteger(slot)&&frames[slot]?.booth===room.key)at=slot;
 else if(!currentSlot(owner())){
  const destination=nextFree()??frames.findIndex(currentSlot);
  if(destination>=0)at=destination;
 }
 if(guide){
  who=room.sample;
  if(touring&&frames.every(f=>!f.layers.length)){
   const choices=decorForShelf();
   const layers=composeCharms(choices,suggestedLooks(choices,null));
   frames.forEach((f,j)=>{f.layers=layers[j]});
  }
 }
 pose=at;
 resetSelection();invalidateMask();
}
function setRoomLabels(i,slot){
 const room=rooms[i];
 document.body.dataset.booth=room.key;
 if(room.key==='rain')requestSheet('nightHorizon');
 document.querySelector('meta[name="theme-color"]').content=room.color;
 text('roomName',room.name);text('roomNo',num(i));text('roomTotal',String(rooms.length).padStart(2,'0'));
 $('localPose').dataset.key=room.sample;
 $('localPose').textContent=roomPortraits[room.sample].name;
 $('localPose').title=roomPortraits[room.sample].name+'动作';
 pack=trayMemory.get(room.key)||room.rack;
 alignRoomFrames(room,slot);
 updatePieces();
 selectSceneGroup(room.key);showMountGroup(room.key);
 if(ready){
  refresh();
  if(!currentSlot(owner()))say('这间还没拍过。四格已满，点「换照片」可在'+room.name+'重拍这一格。',3700);
 }
 houseCurtain?.setRoom(room.key);
 $('desk').setAttribute('aria-label',room.name+'拍摄区');
 for(const [id,step,title] of [['roomPrev',-1,'上一间'],['roomNext',1,'下一间']]){
  const label=title+' · '+rooms[wrapRoom(i+step)].name;
  $(id).setAttribute('aria-label',step>0?'换一间，'+label:label);$(id).title=label;
 }
}
function canBrowseRooms(){
 return ready&&!houseCurtain?.dragging&&!busy&&!playing&&!exportMode&&!partDrag&&!gesture&&!points.size&&
  !$('dialog').open&&!document.body.classList.contains('bigView');
}
async function changeRoom(step,slot){
 if(!canBrowseRooms())return;
 if(roomMoving){pendingMoves=(pendingMoves+step)%rooms.length;return}
 const to=wrapRoom(roomIndex+step);step=Math.sign(step);
 const out=roomScene(roomIndex),into=roomScene(to);
 const body=document.body;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=530;
 const items=[document.querySelector('.roll'),$('panels'),document.querySelector('.drawers'),
  document.querySelector('.moulding'),document.querySelector('.shutterRow:not([hidden])'),
  $('curtainTrack'),(!owner().base||slot!=null||nextFree()!==undefined)?$('stage'):null].filter(Boolean);
 const tracks=[];
 function run(el,frames,ms,easing){
  const a=el.animate(frames,{duration:ms,fill:'both',easing});
  tracks.push(a);return a.finished.catch(()=>{});
 }
 roomMoving=true;
 try{
  if(!reduced&&typeof into.animate==='function'){
   // Translate the actual full-bleed walls past the live lens. The props and
   // strip are single, interactive DOM nodes, so move them in two half-steps.
   body.classList.add('crossing');
   into.classList.add('coming');
   const ease='cubic-bezier(.58,0,.28,1)';
   const walls=[
    run(out,[{transform:'translate3d(0,0,0)'},{transform:'translate3d('+(-100*step)+'%,0,0)'}],duration,ease),
    run(into,[{transform:'translate3d('+(100*step)+'%,0,0)'},{transform:'translate3d(0,0,0)'}],duration,ease)
   ];
   const offset=(el,n)=>'translate3d('+(n*(el.id==='stage'?24:el.classList.contains('moulding')?18:
      el.classList.contains('shutterRow')?36:Math.min(innerWidth*.16,235)))+'px,0,0)';
   await Promise.all(items.map(el=>run(el,[
    {opacity:1,transform:offset(el,0)},{opacity:0,transform:offset(el,-step)}],duration*.46,'ease-in')));
   setRoomLabels(to,slot);
   await Promise.all([...walls,...items.map(el=>run(el,[
    {opacity:0,transform:offset(el,step)},{opacity:1,transform:offset(el,0)}],duration*.54,'cubic-bezier(.19,.79,.31,1)'))]);
  }
 }finally{
  out.classList.remove('current');into.classList.add('current');into.classList.remove('coming');
  roomIndex=to;
  if(body.dataset.booth!==rooms[to].key)setRoomLabels(to,slot);
  for(const a of tracks)a.cancel();
  body.classList.remove('crossing');roomMoving=false;
  const queued=pendingMoves;pendingMoves=0;
  if(queued&&canBrowseRooms()){
   const nextStep=Math.sign(queued);
   pendingMoves=queued-nextStep;
   changeRoom(nextStep);
  }
 }
}
function setupRooms(){
 const requested=roomInHash();
 if(requested>=0)roomIndex=requested;
 rooms.forEach((r,i)=>roomScene(i).classList.toggle('current',i===roomIndex));
 setRoomLabels(roomIndex);
 window.addEventListener('hashchange',()=>{
  const i=roomInHash();
  if(i<0||i===roomIndex||roomMoving||!canBrowseRooms())return;
  const forward=wrapRoom(i-roomIndex);
  const delta=forward>rooms.length/2?forward-rooms.length:forward;
  const step=Math.sign(delta);
  pendingMoves=delta-step;
  changeRoom(step);
 });
 $('nightLamp').onclick=()=>{
  const dim=document.body.classList.toggle('nightLight');
  pressed('nightLamp',!dim);
  $('nightLamp').title=dim?'打开镜前灯':'关掉镜前灯，看看夜景';
 };
 $('dayBloom').onclick=()=>putObject('picnic',4,W*.235,H*.29);
 $('dayCoffee').onclick=()=>putObject('picnic',0,W*.715,H*.725);
 $('vanityJewel').onclick=()=>{
  const n=owner().layers.length;
  putObject('ribbon',3,W*.5,H*.70);
  if(owner().layers.length>n)say('把珍珠链拖到颈间。双指拉开，或拖右下角的蓝点调大小。');
 };
 $('roomPrev').onclick=()=>changeRoom(-1);$('roomNext').onclick=()=>changeRoom(1);
 $('roomPrev').setAttribute('aria-keyshortcuts','ArrowLeft');
 $('roomNext').setAttribute('aria-keyshortcuts','ArrowRight');
 // Leave panning, retouching, pinch gestures, prop dragging and sliders alone.
 let swipe=null;
 const area='#curtainRig,button,a,input,textarea,summary,select,label,details,dialog,#view,#actbar,.panel,.roll,#lineSettings';
 document.addEventListener('pointerdown',e=>{
  swipe=null;
  if(e.pointerType==='mouse'||!e.isPrimary||!canBrowseRooms()||e.target.closest(area))return;
  swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
 },{passive:true});
 document.addEventListener('pointercancel',()=>{swipe=null},{passive:true});
 document.addEventListener('pointerup',e=>{
  if(!swipe||swipe.id!==e.pointerId)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
  if(Math.abs(dx)>Math.min(82,innerWidth*.13)&&Math.abs(dx)>Math.abs(dy)*1.8)changeRoom(dx<0?1:-1);
 },{passive:true});
 document.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(!canBrowseRooms()||$('extraMenu').open||e.target.closest('input,select,textarea,[contenteditable],#view,#actbar,.panel,.roll'))return;
  e.preventDefault();changeRoom(e.key==='ArrowRight'?1:-1);
 });
}
function startUI(){
 setExtraMenu();
 const localPose=button(roomPortraits[rooms[roomIndex].sample].name,()=>groupSelect(rooms[roomIndex].sample));
 localPose.id='localPose';localPose.dataset.key=rooms[roomIndex].sample;$('groups').append(localPose);
 for(const key in commonGuides){
  const b=button(guides[key].name,()=>groupSelect(key));b.dataset.key=key;$('groups').append(b);
 }
 $('roomCatalog').onclick=openRoomCatalog;
 $('autoDecor').onclick=()=>dressStrip();
 $('removeDecor').onclick=()=>dressStrip(true);
 for(const b of $('panels').children)b.onclick=()=>setPanel(b.dataset.panel);
 $('cam').onclick=camButton;$('switchCam').onclick=()=>{front=!front;startCam(true)};
 $('mirror').onclick=()=>{mirrorVideo=!mirrorVideo;clearHand();invalidateMask();controls();draw()};
 $('camOff').onclick=()=>stopCam();
 $('files').onclick=$('pickLive').onclick=()=>{$('file').multiple=true;$('file').click()};$('file').onchange=e=>importPhotos(e.target);
 $('enlarge').onclick=toggleLarge;$('snap').onclick=()=>capture();
 $('series').onclick=()=>capture(true);
 $('cancelSeries').onclick=cancelCapture;
 $('undo').onclick=undo;
 $('next').onclick=()=>{const next=nextFree();if(next===undefined)openPaper();else chooseIndex(next)};
 $('replace').onclick=changePhoto;$('drop').onclick=dropCurrent;
 $('lockL').onclick=()=>freeze(0);$('lockR').onclick=()=>freeze(1);
 $('splitDemo').onclick=$('splitMode').onclick=()=>{
  const close=()=>{if(locks.some(Boolean))mark();cancelLocks();controls();draw()};
  if(locks.some(Boolean))confirmWith('松开定格？','刚才定住的半边画面会回到实时取景。',close,'松开');
  else if(splitMode)close();
  else{splitMode=true;controls();say('谁先摆好，就点一下对应的那边。')}
 };
 $('splitSettings').onclick=()=>{adjustSplit=!adjustSplit;controls()};
 rememberRange($('line'),v=>{split=v/100;$('cutLine').style.left=(v*(railOn ? .75:1))+'%'});
 $('mid').onclick=()=>{mark();split=.5;controls();draw()};
 $('sound').onclick=()=>{quiet=!quiet;if(!quiet)initAudio();updateEdit()};
 $('inspire').onclick=()=>openShoots();$('shelf').onclick=samplePicker;$('dress').onclick=()=>outfitGallery(pack);
 $('poseNext').onclick=()=>choosePose(pose+1);
 $('poseGhost').onclick=()=>{
  if(!isLive()){
   guideOn=true;
   if(videoStream&&nextFree()!==undefined){const ref=pose;chooseIndex(nextFree());choosePose(ref);return}
   startCam();return;
  }
  guideOn=!guideOn;showPose();
  if(guideOn)say('示范只显示在取景框里，倒数时自动隐藏。');
 };
 wireTasks();
 $('poseDemo').onclick=()=>{
  const info=guides[who].poses[pose],image=canvas(720,540);ctx(image).drawImage(samples[who][pose],0,0);
  modal(info[0],[info[1]],[[isLive()?'在镜头里显示':'开相机跟拍',()=>{
   if(isLive()){guideOn=true;showPose()}else $('poseGhost').click();
  }]],image)
 };
 $('keepL').onclick=()=>keepHalf(0);$('keepR').onclick=()=>keepHalf(1);

 $('flip').onclick=()=>frameChange(f=>{f.flip=!f.flip;f.panX=-f.panX});
 $('reframe').onclick=()=>frameChange(resetCrop);
 $('sameFilter').onclick=()=>{
  const {film,power,ev,grain,glow}=owner();mark();frames.forEach(f=>Object.assign(f,{film,power,ev,grain,glow}));refresh();say('四格用上了同一款滤镜。');
 };
 rememberRange($('zoom'),n=>{const f=owner();f.zoom=n/100;shiftPan(f,f.panX,f.panY);updateEdit()});
 rememberRange($('strength'),n=>{owner().power=n;showFilmSettings()});
 $('help').onclick=info;$('credits').onclick=showCredits;
 $('clear').onclick=()=>confirmWith('清空这一卷？','本页的照片、道具和撤销记录都会移除，下载到设备的照片仍会保留。',reset,'清空');
 document.addEventListener('keydown',e=>{
  if(!ready||busy||$('dialog').open||e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(houseCurtain?.covered){if(e.key==='Escape')houseCurtain.open();return}
  if(e.key==='Escape'){
   if(playing)cancelCapture();
   else if(!exportMode&&chosen()&&!gesture){
    if(eraser||copyOpen||rotateOpen){eraser=rotateOpen=copyOpen=false;actbar();draw()}
    else $('doneObj').click();
   }
   else if(exportMode)returnToShoot();
   else if(document.body.classList.contains('bigView'))setLarge(false);
   else if(railOn)stopRail(true);
   else{resetSelection();stopPart();refresh()}
   return;
  }
  if(playing||exportMode)return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&e.code==='KeyF'){e.preventDefault();toggleLarge()}
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&['KeyA','KeyD'].includes(e.code)){e.preventDefault();freeze(e.code==='KeyA'?0:1)}
  if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,a,summary')){
   e.preventDefault();if(!owner().base){if(videoStream||locks.every(Boolean))capture();else startCam()}
  }
 });
 const leave=()=>{
  if(!ready)return;comparePhoto(false);stopPart();if(playing)cancelCapture();stopCam(false);controls();draw();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
 window.addEventListener('pagehide',leave);
 setupFilm();initPen();setupScenes();setupRail();$('petShot').onclick=petBurst;enableDrag();enablePaper();updatePieces();setPanel('props');
}
function init(){
 prepArt();startUI();setupRooms();ready=true;refresh();hide('loading');
 // Room decoration is independent of the camera and the image pipeline.
 try{
  houseCurtain=window.createRoomDrapes?.({
   room:rooms[roomIndex].key,
   canPull:()=>!roomMoving&&canBrowseRooms(),
   closeCamera:()=>stopCam()
  });
 }catch(err){hide('curtainRig');console.warn('拍照亭布景未能打开',err)}
 if(location.hash==='#phone'&&!$('dialog').open)openPhone();
}
try{init()}catch(error){
 console.error('拍照亭启动失败',error);
 text('loading','拍照亭没有打开，请刷新重试。');hide('loading',false);
}
})();
