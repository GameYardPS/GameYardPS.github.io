// DualSense Edge user profiles. See NOTICES.txt and README.md.
// A single 174-byte record is split across three feature reports.
export const symbols=['△','□','×','○'];
export const physical=['↑','←','↓','→','○','×','□','△','R1','R2','R3','L1','L2','L3','Back L','Back R','Options','Touch'];
export const disabledBits=[0,1,2,3,null,null,6,7,16,17,18,19,20,21,22,23];
export const permittedTargets=[0,1,2,3,4,5,6,7,8,10,11,13,16,17];
export const forceCodes=[[0,2,3,255],[0,6,9,255]];
export const presetNames=['Default','Quick','Precise','Steady','Digital','Dynamic'];
const curveSpecs=[
 [[128,128,0,0],[196,196,0,0],[225,225,0,0]],
 [[38,38,0,0],[107,167,-3,5.5],[255,255,0,0]],
 [[85,40,3,-3.5],[149,83,3,-6.5],[206,140,2,-7.5]],
 [[57,57,-1,-1],[100,127,-4,-.5],[210,152,2.5,-5.5]],
 [[38,38,0,0],[38,165,0,18],[255,255,0,0]],
 [[82,40,2.5,-3.5],[161,213,-4.5,3],[255,255,0,0]]
];
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const bytes=(a,len)=>Array.isArray(a)&&a.length===len&&a.every(n=>integer(n,0,255));
const pair=a=>Array.isArray(a)&&a.length===2;
const dataView=u=>new DataView(u.buffer,u.byteOffset,u.byteLength);
export const equal=(a,b)=>a===b||!!(a&&b&&a.length===b.length&&a.every((x,i)=>x===b[i]));
function demand(ok,why='invalid'){if(!ok)throw Error(why)}
export function curve(preset,dead=0,adjust=0){
 demand(integer(preset,0,5)&&integer(dead,0,50)&&integer(adjust,-5,5));
 const shifted=v=>Math.round(v+(255-v)*dead/100);
 return {preset,kind:[3,3,4,4,3,3][preset],points:[shifted(0),0,...curveSpecs[preset].flatMap(([x,y,dx,dy])=>[byte(Math.floor(shifted(x)+dx*adjust)),byte(y+dy*adjust)])]};
}
export function adjustmentOf(c){
 if(!c.preset||c.preset>5)return 0;
 let min=Infinity,chosen=0;
 for(let a=-5;a<=5;a++){
  const p=curve(c.preset,Math.min(50,Math.round(c.points[0]*100/255)),a).points;
  const score=p.reduce((s,n,i)=>s+Math.abs(n-c.points[i]),0);
  if(score<min){min=score;chosen=a}
 }
 return chosen;
}
export function response(pts,f){
 const x=Math.min(255,Math.max(0,f*255));
 if(x<=pts[0])return 0;
 const v=pts.concat([255,255]);
 for(let i=2;i<v.length;i+=2){
  if(x<v[i])return (v[i-1]+(v[i+1]-v[i-1])*(x-v[i-2])/(v[i]-v[i-2]))/255;
 }
 return 1;
}
export const hasBit=(p,bit)=>bit!==null&&Boolean((p.mask>>>bit)&1);
export function setBit(p,bit,on){
 demand(integer(bit,0,31));
 p.mask=(on?p.mask|(1<<bit):p.mask&~(1<<bit))>>>0;
}
export function blankProfile(name='GameYard'){
 return {name,sticks:[curve(0),curve(0)],ranges:[[0,255],[0,255]],linked:false,power:[0,0],map:Array.from({length:16},(_,i)=>i),mask:0xc00000};
}
export function presetProfile(name,type){
 const p=blankProfile(name);
 if(type==='fps'){p.sticks=[curve(1,5),curve(2,3)];p.ranges=[[0,108],[0,108]];p.linked=true;p.power=[2,3];p.map[14]=5;p.map[15]=4;p.mask=0}
 if(type==='race'){p.sticks=[curve(3,2),curve(0,3)];p.ranges=[[6,252],[6,252]];p.linked=true;p.power=[1,1];p.map[14]=11;p.map[15]=8;p.mask=0}
 if(type==='action'){p.sticks=[curve(5,4),curve(1,4)];p.map[14]=13;p.map[15]=10;p.mask=0}
 return p;
}
export function checkProfile(p){
 demand(p&&typeof p==='object');
 demand(typeof p.name==='string'&&p.name.trim().length&&p.name.length<=40&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(p.name)&&!/[\ud800-\udfff]/u.test(p.name),'name');
 demand(pair(p.sticks)&&p.sticks.every(c=>c&&integer(c.preset,0,5)&&[3,4].includes(c.kind)&&bytes(c.points,8)&&c.points[1]===0&&c.points[0]<=128&&[2,4,6].every(i=>c.points[i]>=c.points[i-2])),'curve');
 demand(pair(p.ranges)&&p.ranges.every(v=>bytes(v,2)&&v[0]<v[1])&&typeof p.linked==='boolean'&&(!p.linked||equal(...p.ranges)),'range');
 demand(pair(p.power)&&p.power.every(n=>integer(n,0,3)),'power');
 demand(bytes(p.map,16)&&integer(p.mask,0,4294967295),'map');
 demand((p.map[9]===9&&p.map[12]===12)||(p.map[9]===12&&p.map[12]===9),'triggerMap');
 demand(p.map.every((v,i)=>[9,12].includes(i)||permittedTargets.includes(v)||(i>=14&&i===v&&hasBit(p,disabledBits[i]))),'map');
 demand([4,5].every(v=>p.map.some((n,i)=>n===v&&!hasBit(p,disabledBits[i]))),'navigation');
 return p;
}
export function content(p){
 return {name:p.name,sticks:p.sticks.map(c=>({preset:c.preset,kind:c.kind,points:[...c.points]})),ranges:p.ranges.map(v=>[...v]),linked:p.linked,power:[...p.power],map:[...p.map],mask:p.mask};
}
export const sameSettings=(p,q)=>p===q||!!(p&&q&&JSON.stringify(content(p))===JSON.stringify(content(q)));
export function crc32(a){
 let c=-1;
 for(const b of a){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (~c)>>>0;
}
export function parseRecord(a){
 demand(a instanceof Uint8Array&&a.length===174,'size');
 const v=dataView(a);demand(v.getUint32(170,true)===crc32(a.subarray(0,170)),'crc');
 demand(v.getUint32(0,true)===1,'version');
 const name=new TextDecoder('utf-16le',{fatal:true}).decode(a.slice(4,84)).replace(/\0+$/g,'');
 const sticks=[100,109].map((o,i)=>({preset:a[144+i*2],kind:a[o],points:Array.from(a.slice(o+1,o+9))}));
 const ranges=[118,120].map(o=>[a[o],a[o+1]]);
 const linked=!!(a[145]&128);
 const power=forceCodes.map((v,i)=>v.indexOf(a[122+i]));
 return {name,sticks,ranges,linked,power,map:Array.from(a.slice(124,140)),mask:v.getUint32(140,true)};
}
// Preserve reserved fields and the destination UUID on updates. Imported JSON
// supplies only validated user settings, never raw commands or device IDs.
export function encodeRecord(p,previous=null,time=Date.now(),uuid=null){
 checkProfile(p);
 if(previous)parseRecord(previous);
 const a=previous?previous.slice():new Uint8Array(174),v=dataView(a);
 v.setUint32(0,1,true);a.fill(0,4,84);
 for(let i=0;i<p.name.length;i++)v.setUint16(4+i*2,p.name.charCodeAt(i),true);
 if(!previous){
  const id=uuid||crypto.getRandomValues(new Uint8Array(16));
  demand(id instanceof Uint8Array&&id.length===16,'id');a.set(id,84);
 }
 p.sticks.forEach((c,i)=>{
  const at=100+9*i;
  a[at]=c.kind;a.set(c.points,at+1);a[144+i*2]=c.preset;
  a.set(p.ranges[i],118+2*i);a[122+i]=forceCodes[i][p.power[i]];
 });
 a.set(p.map,124);v.setUint32(140,p.mask,true);
 a[145]=(a[145]&127)|(p.linked?128:0);
 v.setBigUint64(148,BigInt(time),true);
 v.setUint32(170,crc32(a.subarray(0,170)),true);
 demand(sameSettings(parseRecord(a),p),'verify');
 return a;
}
const mutableMask=(0x80ed0000|0xcf)>>>0;
export function importProfile(doc,base=blankProfile()){
 let p=doc?.format==='GameYard.Edge'&&doc.version===1?doc.profile:null;
 // Also accept the public .json data fields from DualSense Tester.
 if(!p&&doc?.format===undefined&&doc?.leftJoystick&&doc?.rightJoystick&&doc?.triggerDeadzone){
  const range=doc.triggerDeadzone,linked=Array.isArray(range.unified);
  const entries=linked?[range.unified,range.unified]:[range.left,range.right];
  demand(entries.every(a=>pair(a)&&a.every(n=>integer(n,0,100))),'range');
  p={name:doc.label,sticks:[doc.leftJoystick,doc.rightJoystick].map(c=>({preset:c.preset,kind:[3,3,4,4,3,3][c.preset],points:c.curvePoints})),ranges:entries.map(a=>a.map(x=>byte(x*255/100))),linked,power:[doc.vibrationIntensity,doc.triggerEffectIntensity].map(s=>['strong','medium','weak','off'].indexOf(s)),map:doc.buttonMapping??blankProfile().map,mask:doc.disableButtons??0xc00000};
 }
 const clean=content(checkProfile(p));
 // Preserve destination-only flags that the editor cannot display or change.
 clean.mask=((clean.mask&mutableMask)|(base.mask&~mutableMask))>>>0;
 return checkProfile(clean);
}
export function exportProfile(p){return {format:'GameYard.Edge',version:1,profile:content(checkProfile(p))}}
export function decodeLive(model,id,view){
 if(!['ps5','edge'].includes(model)||!((id===1&&view.byteLength>=63)||(id===49&&view.byteLength>=77)))return null;
 const get=n=>view.getUint8(n+Number(id===49)),state=get(53);
 const common={charge:get(52)>>4,headphones:!!(state&1),headset:!!(state&2),muted:!!(state&4),usbData:!!(state&8),usbPower:!!(state&16),mic:!!(get(54)&1)};
 if(model!=='edge')return common;
 const profile=get(48),aux=get(49);
 return {...common,active:((profile>>4)&7)-1,locked:!!(profile&128),modules:aux&15,stops:[(aux>>4)&3,aux>>6]};
}

export const usbOK=(d,frame,edgeOnly=true)=>!!(d?.opened&&d.vendorId===0x054c&&(d.productId===0x0df2||(!edgeOnly&&d.productId===0x0ce6))&&frame?.bt===false);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function reportLength(d,id){
 const items=d.collections.flatMap(c=>c.featureReports||[]).find(r=>r.reportId===id)?.items||[];
 return items.reduce((n,x)=>n+x.reportCount*x.reportSize,0)/8;
}
async function bounded(task){
 let timer;try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),2300)})])}finally{clearTimeout(timer)}
}
export function edgeChannel(device,getFrame){
 const guard=(edge=true)=>demand(usbOK(device,getFrame(),edge),'connection');
 async function receive(id,edge=true){
  guard(edge);const v=await bounded(device.receiveFeatureReport(id));guard(edge);
  demand(v.byteLength>=1&&v.getUint8(0)===id,'header');return v;
 }
 async function read(slot){
  demand(integer(slot,0,3),'slot');
  const data=new Uint8Array(174);
  for(let i=0;i<3;i++){
   const v=await receive(0x70+3*slot+i);
   demand(v.byteLength===64,'size');
   if(!i&&v.getUint8(1)===16)return {slot,data:null,profile:null};
   demand(v.getUint8(1)===i,'order');
   data.set(new Uint8Array(v.buffer,v.byteOffset+2,58),58*i);
  }
  const profile=parseRecord(data);
  return {slot,data,profile,time:Number(dataView(data).getBigUint64(148,true))};
 }
 async function update(expected,next,backup){
  const slot=expected?.slot;demand(integer(slot,1,3),'readonly');
  guard();
  const clear=next===null;
  if(!clear)checkProfile(next);
  const id=clear?0x68:0x60+slot-1;
  demand(reportLength(device,id)===63,'descriptor');
  const fresh=await read(slot);
  demand(equal(fresh.data,expected.data),'conflict');
  if(fresh.profile)checkProfile(fresh.profile);
  if(clear)demand(fresh.profile,'empty');
  if(fresh.profile)demand(await backup(fresh),'backup');
  const target=clear?null:encodeRecord(next,fresh.data);
  try{
   for(let i=0;i<(clear?1:3);i++){
    guard();const payload=new Uint8Array(63);payload[0]=clear?slot+1:i;
    if(target)payload.set(target.subarray(i*58,i*58+58),1);
    await bounded(device.sendFeatureReport(id,payload));
   }
   const ack=id+3;
   if(!clear&&reportLength(device,ack)>0)await receive(ack);
   await delay(160);
   const actual=await read(slot);
   demand(clear?actual.data===null:sameSettings(actual.profile,next)&&equal(actual.data.slice(84,100),target.slice(84,100)),'verify');
   return actual;
  }catch{throw Error('uncertain')}
 }
 async function counters(version){
  guard(false);
  const edge=device.productId===0x0df2,limit=edge?6:4;
  const size=reportLength(device,128);demand(size>=2&&size<=63,'descriptor');
  const query=new Uint8Array(size);query.set([0x70,1]);
  await bounded(device.sendFeatureReport(128,query));
  const result=[];
  for(let i=0;i<limit*4+8&&result.length<limit*56;i++){
   const v=await receive(129,false);
   demand(v.byteLength>=60,'size');
   if(v.getUint8(1)===0x70&&v.getUint8(2)===1){
    const state=v.getUint8(3);
    if(state===2||state===3){
     result.push(...new Uint8Array(v.buffer,v.byteOffset+4,56));if(state===2)break;
    }else if(state>3)throw Error('unavailable');
   }else if(result.length)break;
   await delay(12);
  }
  demand(result.length>=56,'unavailable');
  return parseCounters(new Uint8Array(result.slice(1)),edge,version);
 }
 return {read,update,counters};
}
export function parseCounters(a,edge,version){
 demand(a.length>=25&&a.some(x=>x!==255)&&a.some(x=>x!==0),'unavailable');
 const v=dataView(a);
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 const short=i=>u16(i)===65535?null:u16(i),long=i=>u32(i)===4294967295?null:u32(i);
 const seconds=i=>{let n=u32(i)&0xffffff;return n>=0xffff00?null:n};
 const serial=i=>String.fromCharCode(...a.slice(i,i+17)).match(/^[0-9A-Z-]{5,17}/)?.[0]||'';
 const record={serial:serial(0),active:seconds(21),full:false};
 if(!(version>(edge?374:1106))||a.length<(edge?256:190))return record;
 const chargeCount=short(41);
 Object.assign(record,{full:true,charge:seconds(25),haptics:seconds(29),charges:chargeCount===null?null:a[42]>=224?a[41]:chargeCount,fullCharges:short(60),usb:short(66),bt:short(68),timeouts:short(70),voltage:a[57]===255?null:a[57],temperature:a[58]===255?null:a[58],pmic:a[59]===255?null:a[59]});
 const controls=edge?['↑','↓','←','→','△','×','□','○','L1',null,null,null,'R1',null,null,null,'Touch','Click','Options','Create','PS']:['↑','↓','←','→','△','×','□','○','L1','L2','L3','R1','R2','R3','Touch','Click','Options','Create','PS','Mute'];
 const counts={};
 controls.forEach((name,i)=>{if(name){const at=(edge?86:110)+i*4;counts[name]=u16(at)>=65280&&at+4<=a.length&&u16(at+2)>=65280?null:short(at)}});
 if(edge){
  const high=i=>u16(i)>=65280?null:short(i);
  counts.Mute=high(172);counts['Back L']=high(176);counts['Back R']=high(180);
  for(const [i,offset] of [122,138].entries()){
   for(const [k,kind] of ['Short','Mid','Full'].entries()){
    const n=long(offset+k*4);
    counts[(i?'R2 ':'L2 ')+kind]=n===null?null:(n&65535)>=65280?n&255:n;
   }
  }
 }
 record.buttons=counts;
 record.sticks=edge?[182,219].map(i=>({serial:serial(i),x:long(i+17),y:long(i+23),rx:short(i+21),ry:short(i+27),clicks:long(i+29),fn:long(i+33)})):[86,98].map(i=>({x:long(i),y:long(i+6),rx:short(i+4),ry:short(i+10)}));
 return record;
}


// Measure arrivals in the browser, not USB polling or end-to-end input lag.
// Per-axis noise is the population standard deviation in raw sensor counts.
export function stabilityWindow(start,transport){
 const intervals=[],means=Array(6).fill(0),m2=Array(6).fill(0);
 let count=0,last=null,first=null;
 function add(now,values){
  if(now<start||now>start+5000||now<last||count>=50000||!Array.isArray(values)||values.length!==6||!values.every(Number.isFinite))return;
  if(count)intervals.push(now-last);else first=now;
  last=now;count++;
  for(let i=0;i<6;i++){
   const diff=values[i]-means[i];
   means[i]+=diff/count;m2[i]+=diff*(values[i]-means[i]);
  }
 }
 const round=n=>Math.round(n*100)/100;
 function finish(){
  demand(count>=30&&last-first>=4500&&count<50000,'shortSample');
  intervals.sort((a,b)=>a-b);
  const avg=(last-first)/intervals.length;
  const jitter=Math.sqrt(intervals.reduce((sum,x)=>sum+(x-avg)**2,0)/intervals.length);
  return {transport,count,durationMs:round(last-first),rate:round(1000/avg),meanMs:round(avg),p95Ms:round(intervals[Math.ceil(.95*intervals.length)-1]),maxMs:round(intervals.at(-1)),jitterMs:round(jitter),
   mean:means.map(round),noise:m2.map(v=>round(Math.sqrt(Math.max(0,v/count))))};
 }
 return {add,finish};
}

