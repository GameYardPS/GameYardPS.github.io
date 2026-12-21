// Input conversion and test calculations. No DOM or external dependencies.
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(x)?x:0));
export const modelNames={ps5:"DualSense",edge:"DualSense Edge",ps4:"DualShock 4",xbox:"Xbox",switch:"Switch Pro",other:"Generic"};
export const family=m=>['ps5','edge','ps4'].includes(m);
export const names=m=>{
  let face=m==='switch'?['B','A','Y','X']:['A','B','X','Y'];
  if(family(m)) return ['×','○','□','△','L1','R1','L2','R2',m==='ps4'?'Share':'Create','Options','L3','R3','↑','↓','←','→','PS','Touch',...(m==='ps4'?[]:['Mic']),...(m==='edge'?['Fn L','Fn R','Back L','Back R']:[])];
  if(m==='other')return Array.from({length:18},(_,i)=>'B'+i);
  return [...face,...(m==='switch'?['L','R','ZL','ZR','−','+']:['LB','RB','LT','RT','View','Menu']),'LS','RS','↑','↓','←','→','Home',...(m==='switch'?['Capture']:[])];
};
export function detect(id){
  if(/0df2|dualsense edge/i.test(id))return 'edge';
  if(/0ce6|dualsense|playstation 5|ps5/i.test(id))return 'ps5';
  if(/05c4|09cc|dualshock|playstation 4|ps4/i.test(id))return 'ps4';
  if(/switch|nintendo|joy-con|057e/i.test(id))return 'switch';
  if(/xbox|xinput|045e/i.test(id))return 'xbox';
  return 'other';
}
export const blank=()=>({axes:[0,0,0,0],buttons:[],touch:[],motion:null,battery:null});
export function readPad(p){
  return {...blank(),axes:Array.from(p.axes,x=>clamp(x,-1,1)),buttons:Array.from(p.buttons,b=>typeof b==='number'?clamp(b):clamp(b.value||+b.pressed))};
}
export function settings(){
  return {offset:[0,0,0,0],min:[-1,-1,-1,-1],max:[1,1,1,1],dead:[5,5],gain:[100,100],curve:[100,100],flip:[false,false,false,false],trig:[0,0],ends:[100,100],source:[0,1,2,3],map:{}};
}
export function validSettings(v){
  const pairs={offset:[-.32,.32],min:[-1,-.45],max:[.45,1],dead:[0,40],gain:[50,180],curve:[50,200],trig:[0,40],ends:[50,100],source:[0,255]};
  let defaults=settings();
  return v&&Object.entries(pairs).every(([k,[lo,hi]])=>Array.isArray(v[k])&&v[k].length===defaults[k].length&&v[k].every(n=>Number.isFinite(n)&&n>=lo&&n<=hi&&(k!=='source'||Number.isInteger(n))))&&Array.isArray(v.flip)&&v.flip.length===4&&v.flip.every(x=>typeof x==='boolean')&&v.map&&Object.getPrototypeOf(v.map)===Object.prototype&&Object.entries(v.map).every(([k,x])=>/^\d{1,3}$/.test(k)&&Number(k)<256&&Number.isInteger(x)&&x>=0&&x<256);
}
export function adjusted(a,c){
  const v=c.source.map((k,i)=>{
    const diff=(a[k]??0)-c.offset[i];
    return clamp(diff/(diff<0?c.offset[i]-c.min[i]:c.max[i]-c.offset[i]),-1,1)*(c.flip[i]?-1:1);
  });
  for(let j=0;j<2;j++){
    const k=j*2,r=Math.hypot(v[k],v[k+1]),d=c.dead[j]/100;
    const scale=r>d?clamp(Math.pow((r-d)/(1-d),c.curve[j]/100)*c.gain[j]/100)/r:0;
    v[k]*=scale;v[k+1]*=scale;
  }
  return v;
}
export function mapped(b,c){
  const out=[];
  b.forEach((v,i)=>{
    if(i===6||i===7)v=clamp((100*v-c.trig[i-6])/(c.ends[i-6]-c.trig[i-6]));
    const k=c.map[i]??i;
    out[k]=Math.max(out[k]||0,v);
  });return out;
}
export const circle=()=>Array(48).fill(null);
export function trace(a,x,y){
  const r=Math.hypot(x,y);
  if(r<.45)return;
  const i=(Math.round(Math.atan2(y,x)*a.length/(Math.PI*2))+a.length)%a.length;
  a[i]=Math.max(a[i]??0,r);
}
export function circularity(a){
  const v=a.filter(x=>x!==null);
  return {coverage:v.length/a.length,error:v.length===a.length?v.reduce((s,r)=>s+Math.abs(1-r),0)/a.length:null};
}
export function rest(samples,k){
  const avg=i=>samples.reduce((s,a)=>s+a[i],0)/samples.length;
  const x=avg(k),y=avg(k+1);
  return {x,y,bias:Math.hypot(x,y),noise:Math.sqrt(samples.reduce((s,a)=>s+(a[k]-x)**2+(a[k+1]-y)**2,0)/samples.length),peak:Math.max(...samples.map(a=>Math.hypot(a[k],a[k+1])))};
}
// Sony input report offsets exclude report ID. Values for sensors are signed raw counts.
export const products={0x0ce6:'ps5',0x0df2:'edge',0x05c4:'ps4',0x09cc:'ps4'};
export function decode(model,id,data){
  const ds4=model==='ps4',bt=id===(ds4?0x11:0x31),off=bt?(ds4?2:1):0;
  if((!bt&&id!==1)||data.byteLength<(bt?77:63))return null;
  const byte=i=>data.getUint8(off+i);
  const axes=[0,1,2,3].map(i=>byte(i)/127.5-1);
  const start=ds4?4:7, hat=byte(start)&15, face=byte(start), mid=byte(start+1), ext=byte(start+2);
  const bit=(b,i)=>(b>>i)&1;
  const buttons=[bit(face,5),bit(face,6),bit(face,4),bit(face,7),bit(mid,0),bit(mid,1),byte(ds4?7:4)/255,byte(ds4?8:5)/255,bit(mid,4),bit(mid,5),bit(mid,6),bit(mid,7),+[0,1,7].includes(hat),+[3,4,5].includes(hat),+[5,6,7].includes(hat),+[1,2,3].includes(hat),bit(ext,0),bit(ext,1)];
  if(!ds4)buttons.push(bit(ext,2));
  if(model==='edge')buttons.push(...[4,5,6,7].map(i=>bit(ext,i)));
  const motion=Array.from({length:6},(_,i)=>data.getInt16(off+(ds4?12:15)+2*i,true));
  const touch=[];
  if(!ds4||byte(32)>0){
    const base=ds4?34+9*(Math.min(bt?4:3,byte(32))-1):32;
    for(const i of [base,base+4]){
      if(byte(i)&128)continue;
      touch.push({x:clamp((byte(i+1)+256*(byte(i+2)&15))/1920),y:clamp(((byte(i+2)>>4)+16*byte(i+3))/(ds4?942:1080))});
    }
  }
  const power=byte(ds4?29:52),level=power&15,status=power>>4;
  const charging=ds4?!!(power&16)&&level<11:status===1;
  const battery=ds4?(level>11?null:Math.min(100,level*10+5)):(status===2?100:status>2||level>10?null:Math.min(100,level*10+5));
  return {axes,buttons,motion,touch,battery,charging,bt};
}
// Only output fields selected by the operator are enabled.
export function effect(mode,position,strength){
  const data=new Uint8Array(11);
  if(!strength||mode==='off'){data[0]=5;return data}
  let mask=0,force=0;
  const power=Math.round(clamp(strength,1,8))-1,begin=Math.round(clamp(position,0,9));
  if(mode==='click'){
    const start=clamp(begin,2,7);
    mask=(1<<start)|(1<<Math.min(8,start+2));force=power;data[0]=0x25;
  }else{
    for(let i=begin;i<=9;i++){mask|=1<<i;force|=power<<(3*i)}
    data[0]=0x21;
  }
  const v=new DataView(data.buffer);
  v.setUint16(1,mask,true);v.setUint32(3,force,true);return data;
}
function bluetoothFrame(id,bytes){
  let crc=-1;
  for(const b of [0xa2,id,...bytes.subarray(0,-4)]){
    crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  new DataView(bytes.buffer).setUint32(bytes.length-4,~crc,true);
}
export function packet(model,bt,seq,opts,size=0){
  const old=model==='ps4',id=bt?(old?17:49):(old?5:2);
  const data=new Uint8Array(bt?77:old?31:size===62?62:47);
  if(bt){data[0]=old?0xc0:((seq&15)<<4);data[1]=old?0:0x10}
  const c=data.subarray(bt?2:0);
  if(opts.motors){c[0]|=old?1:3;c.set(opts.motors,old?3:2)}
  if(opts.rgb){
    if(old)c[0]|=2;
    else {c[1]|=0x15;c[8]=opts.mic?1:0;c[43]=opts.players&31}
    c.set(opts.rgb,old?5:44);
  }
  if(!old&&opts.right){c[0]|=4;c.set(opts.right,10)}
  if(!old&&opts.left){c[0]|=8;c.set(opts.left,21)}
  if(bt)bluetoothFrame(id,data);
  if(!c[0]&&!c[1])throw Error('No applicable fields');
  return {id,data};
}

