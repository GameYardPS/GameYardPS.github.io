// Standard DualSense only. Confirm temporary mode before starting any device adjustment.
// This module never changes flash permissions and has no permanent save path.
export const boards={3:'BDM-010',4:'BDM-020',5:'BDM-030',6:'BDM-040',7:'BDM-050',8:'BDM-050',9:'BDM-060R',17:'BDM-060M',19:'BDM-060X'};
function length(device,id){
 const entry=device.collections.flatMap(c=>c.featureReports||[]).find(r=>r.reportId===id);
 return (entry?.items||[]).reduce((sum,v)=>sum+v.reportCount*v.reportSize,0)/8;
}
function fail(reason){throw Error(reason)}
export function allowsAdjustment(device,info,frame){
 const year=Number(info?.build?.slice(-4));
 if(!device?.opened||device?.vendorId!==0x054c||device.productId!==0x0ce6||!frame||frame.bt!==false)return false;
 if(!(year>=2022&&year<=new Date().getFullYear()&&info.board&&info.version&&info.version!=='0000'))return false;
 return [128,129,130,131].every(i=>{const n=length(device,i);return Number.isInteger(n)&&n>=3&&n<65});
}
export async function adjustment(device,info,read,mode,progress,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 if(!['center','range'].includes(mode)||!allowsAdjustment(device,info,read()))fail('unsupported');
 const range=mode==='range';
 function frame(){
  const s=read();
  if(!s||s.bt||!device.opened||s.axes.length!==4||s.axes.some(v=>!Number.isFinite(v)))fail('interrupted');
  return s;
 }
 async function request(id,args){
  frame();let data=new Uint8Array(length(device,id));data.set(args);
  let timer;
  try{
   const step=async()=>{await device.sendFeatureReport(id,data);frame();return device.receiveFeatureReport(id+1)};
   const res=await Promise.race([step(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),2200)})]);
   frame();if(res.byteLength<4||res.getUint8(0)!==id+1)fail('reply');
   return res;
  }finally{clearTimeout(timer)}
 }
 const status=await request(128,[3,3]);
 if(status.byteLength<5||status.getUint32(1,false)!==0x03030201)fail('mode');
 async function advance(cmd){
  const res=await request(130,[cmd,1,range?2:1]);
  if(res.getUint8(1)!==1||res.getUint8(2)!==(range?2:1)||res.getUint8(3)!==(cmd===2?2:1))fail('reply');
 }
 const initial=frame().axes.slice();
 function atRest(){
  const s=frame();
  if(s.axes.some((v,i)=>Math.abs(v)>.18||Math.abs(v-initial[i])>.045)||s.buttons.some(x=>x>.1))fail('movement');
 }
 for(let n=0;n<20;n++){atRest();progress('rest',n/20);await sleep(70)}
 atRest();
 await advance(1);
 if(range){
  const sectors=[new Set(),new Set()];
  let complete=false;
  for(let count=0;count<1250;count++){
   const a=frame().axes;
   for(let j=0;j<2;j++){
    const x=a[j*2],y=a[j*2+1];
    if(Math.hypot(x,y)>.72)sectors[j].add((32+Math.round(Math.atan2(y,x)*16/Math.PI))%32);
   }
   const covered=sectors[0].size+sectors[1].size;
   progress('sweep',covered/64,sectors.map(s=>s.size));
   if(covered===64&&count>=200){complete=true;break}
   await sleep(20);
  }
  if(!complete)fail('coverage');
 }else{
  for(let i=0;i<6;i++){
   atRest();await advance(3);progress('center',(i+1)/6);await sleep(350);
  }
  atRest();
 }
 await advance(2);
 return true;
}

