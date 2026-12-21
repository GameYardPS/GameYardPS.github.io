import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import * as e from '../edge-codec.js';
import {createEdge} from '../edge.js';

const setCRC=bytes=>new DataView(bytes.buffer).setUint32(170,crc32(bytes.subarray(0,170)),true);
// Independent sample matching the 174-byte USB layout. No customer data.
function fixture(){
 const b=new Uint8Array(174),v=new DataView(b.buffer);
 b[0]=1;b.set(Buffer.from('GameYard تجريبي','utf16le'),4);
 for(let i=0;i<16;i++)b[84+i]=i+15;
 b.set([3,0,0,128,128,196,196,225,225],100);
 b.set([4,0,0,85,40,149,83,206,140],109);
 b.set([13,222,13,222,2,9],118);
 b.set([0,1,2,3,4,5,6,7,8,9,10,11,12,13,5,4],124);
 b[143]=128;b.set([0,128,2,0],144);
 v.setBigUint64(148,1790000000000n,true);
 b[159]=45;setCRC(b);return b;
}
function fake(options={}){
 const slots=[fixture(),fixture(),null,fixture()],events=[],sent=[],staging=new Uint8Array(174);
 const d={vendorId:1356,productId:0x0df2,opened:true,collections:[{featureReports:[96,97,98,99,100,101,104,128,129].map(id=>({reportId:id,items:[{reportCount:63,reportSize:8}]}))}],
  async receiveFeatureReport(id){
   events.push('get'+id);
   const ar=new Uint8Array(69).subarray(5);ar[0]=id;
   if(id===129)return options.page();
   if(id>=112&&id<=123){
    const part=(id-112)%3,slot=Math.floor((id-112)/3),data=slots[slot];
    ar[1]=data?part:16;
    if(data)ar.set(data.subarray(part*58,part*58+58),2);
    if(options.order)ar[1]=2;
    if(options.header)ar[0]=0;
   }
   return new DataView(ar.buffer,ar.byteOffset,options.short?32:64);
  },
  async sendFeatureReport(id,bytes){
   assert.equal(bytes.byteLength,63);events.push('send'+id);sent.push([id,...bytes]);
   if(options.disconnect)d.opened=false;
   if(options.ignore||id===128)return;
   if(id===104){slots[bytes[0]-1]=null;return}
   assert.ok([96,97,98].includes(id));
   staging.set(bytes.subarray(1,59),bytes[0]*58);
   if(bytes[0]===2){
    assert.equal(crc32(staging.subarray(0,170)),new DataView(staging.buffer).getUint32(170,true));
    slots[id-95]=staging.slice();
   }
  }
 };
 const frame={bt:false};
 return {d,slots,sent,frame,events,io:e.edgeChannel(d,()=>frame)};
}
test('UTF-16LE, both sticks, linked triggers, power and UUID round-trip against independent fixture',()=>{
 const bytes=fixture(),p=e.parseRecord(bytes);
 assert.equal(p.name,'GameYard تجريبي');
 assert.deepEqual(p.power,[1,2]);assert.deepEqual(p.sticks[1],e.curve(2));
 assert.equal(e.hasBit(p,31),true);assert.equal(p.linked,true);
 assert.deepEqual(e.encodeRecord(p,bytes,1790000000000),bytes);
 assert.equal(e.crc32(bytes),crc32(bytes));
 const updated=e.encodeRecord({...p,name:'يد 🎮'},bytes,2000000000000);
 assert.deepEqual(updated.slice(84,100),bytes.slice(84,100));
 assert.equal(updated[159],45);assert.equal(e.parseRecord(updated).name,'يد 🎮');
});
test('checksum, unknown versions, invalid labels and conflicting button assignments are rejected',()=>{
 const a=fixture();a[60]^=1;assert.throws(()=>e.parseRecord(a),/crc/);
 a[0]=2;setCRC(a);assert.throws(()=>e.parseRecord(a),/version/);
 for(const name of ['',' ', 'abc\u0000', 'a'.repeat(41),'\ud800'])assert.throws(()=>e.checkProfile(e.blankProfile(name)),/name/);
 for(const [edit,code] of [[p=>p.map[5]=4,/navigation/],[p=>p.map[9]=3,/triggerMap/],[p=>p.ranges[0]=[88,22],/range/],[p=>p.sticks[0].points[4]=4,/curve/],[p=>p.power[0]=4,/power/],[p=>p.map[3]=99,/map/]]){
  const p=e.blankProfile();edit(p);assert.throws(()=>e.encodeRecord(p),code);
 }
});
test('six presets across dead zones and adjustment steps encode bounded coordinates',()=>{
 for(let n=0;n<6;n++)for(let d=0;d<=50;d++)for(let a=-5;a<=5;a++){
  const c=e.curve(n,d,a),p=e.blankProfile();p.sticks[1]=c;e.checkProfile(p);
  if(n)assert.equal(e.adjustmentOf(c),a);
  assert.equal(e.response(c.points,0),0);assert.equal(e.response(c.points,1),1);
  assert.ok([0,.25,.5,.75,1].every(f=>e.response(c.points,f)>=0&&e.response(c.points,f)<=1));
 }
});
test('GameYard and compatible DualSense Tester files use settings only, never report bytes',()=>{
 for(const n of ['fps','race','action','base']){
  const p=e.presetProfile('يد',n),copy=JSON.parse(JSON.stringify(e.exportProfile(p)));
  assert.deepEqual(e.importProfile(copy),p);
  assert.equal('rawData' in copy.profile,false);
 }
 const p=e.blankProfile();
 const doc={label:'Edge',leftJoystick:{preset:0,curvePoints:p.sticks[0].points},rightJoystick:{preset:2,curvePoints:e.curve(2).points},triggerDeadzone:{unified:[5,85]},vibrationIntensity:'strong',triggerEffectIntensity:'medium',disableButtons:0xc00400,buttonMapping:p.map,rawData:['bad'],uniqueId:'rejected'};
 const q=e.importProfile(doc);assert.equal(q.mask,0xc00000);assert.deepEqual(q.ranges,[[13,217],[13,217]]);
 assert.deepEqual(q.power,[0,1]);assert.ok(!('uniqueId' in q)&&!('rawData' in q));
 const target=e.blankProfile();e.setBit(target,5,true);assert.ok(e.hasBit(e.importProfile(e.exportProfile(q),target),5));
 assert.throws(()=>e.importProfile({...doc,triggerDeadzone:{unified:[101,102]}}),/range/);
 assert.throws(()=>e.importProfile({...doc,buttonMapping:[99,...p.map.slice(1)]}),/map/);
});
test('Bluetooth, unknown products, non-Sony devices and missing descriptors never write',async()=>{
 for(const change of [x=>x.frame.bt=true,x=>x.d.vendorId=1,x=>x.d.productId=0x0ce6,x=>x.d.opened=false,x=>x.d.collections=[]]){
  const x=fake(),expected=await x.io.read(1);
  change(x);await assert.rejects(x.io.update(expected,e.blankProfile(),()=>true),/connection|descriptor/);
  assert.equal(x.sent.length,0);
 }
});
test('all four shortcut IDs and empty slot marker are read in the correct order',async()=>{
 const x=fake();for(let i=0;i<4;i++)assert.equal((await x.io.read(i)).slot,i);
 assert.deepEqual(x.events,[112,113,114,115,116,117,118,121,122,123].map(n=>'get'+n));
 for(const [opt,msg] of [['short',/size/],['header',/header/],['order',/order/]])await assert.rejects(fake({[opt]:true}).io.read(1),msg);
});
test('never touch default or stale slots and fail closed when local backup is unavailable',async()=>{
 const x=fake(),next=e.blankProfile(),def=await x.io.read(0),expected=await x.io.read(1);
 await assert.rejects(x.io.update(def,next,()=>true),/readonly/);
 await assert.rejects(x.io.update(def,null,()=>true),/readonly/);
 await assert.rejects(x.io.update(expected,next,()=>false),/backup/);
 await assert.rejects(x.io.update(expected,null,()=>false),/backup/);
 x.slots[1][160]++;setCRC(x.slots[1]);
 await assert.rejects(x.io.update(expected,next,()=>true),/conflict/);
 assert.equal(x.sent.length,0);
});
test('one-slot writes verify three fragments, prior backup, acknowledgement and readback',async()=>{
 const x=fake(),p=e.presetProfile('GY FPS','fps');
 const expected=await x.io.read(1);
 const after=await x.io.update(expected,p,item=>{assert.equal(x.sent.length,0);assert.deepEqual(item.data,expected.data);x.events.push('backup');return true});
 assert.equal(e.sameSettings(p,after.profile),true);
 assert.deepEqual(x.events.slice(-8),['backup','send96','send96','send96','get99','get115','get116','get117']);
 assert.deepEqual(x.sent.map(a=>a.slice(0,2)),[[96,0],[96,1],[96,2]]);
 assert.deepEqual(x.slots[1].slice(84,100),fixture().slice(84,100));
 assert.deepEqual(x.slots[0],fixture());assert.equal(x.slots[2],null);assert.deepEqual(x.slots[3],fixture());
});
test('create a profile in an empty slot and clear only a selected populated slot',async()=>{
 const x=fake(),p=e.presetProfile('GY','race');
 const after=await x.io.update(await x.io.read(2),p,()=>assert.fail());
 assert.deepEqual(after.profile,p);assert.equal(x.sent[0][0],97);
 const empty=await x.io.update(await x.io.read(3),null,()=>true);
 assert.equal(empty.data,null);assert.deepEqual(x.sent.at(-1).slice(0,2),[104,4]);
 assert.deepEqual(x.slots[0],fixture());assert.deepEqual(x.slots[1],fixture());assert.deepEqual(x.slots[2],after.data);
});
test('disconnect after part one and a lost write both report an unverified result',async()=>{
 for(const o of [{disconnect:true},{ignore:true}]){
  const x=fake(o);await assert.rejects(x.io.update(await x.io.read(3),e.blankProfile(),()=>true),/uncertain/);
  assert.equal(x.sent.length,o.ignore?3:1);
 }
});
test('live USB and Bluetooth decode only full DualSense input frames',()=>{
 for(const off of [0,1]){
  const a=new Uint8Array(off?77:63),id=off?49:1;
  a[48+off]=0xb0;a[49+off]=0x92;a[52+off]=0x18;a[53+off]=15;a[54+off]=1;
  const v=new DataView(a.buffer);
  const x=e.decodeLive('edge',id,v);
  assert.deepEqual(x,{charge:1,headphones:true,headset:true,usbData:true,usbPower:false,mic:true,muted:true,active:2,locked:true,modules:2,stops:[1,2]});
  assert.equal(e.decodeLive('ps5',id,v).stops,undefined);assert.equal(e.decodeLive('ps4',id,v),null);
  assert.equal(e.decodeLive('edge',id,new DataView(a.buffer,0,20)),null);
 }
});
test('paged Edge history, unit counters, unknown fields, firmware and short block fallback',async()=>{
 const raw=new Uint8Array(280),a=raw.subarray(1),v=new DataView(raw.buffer,1);
 a.set(Buffer.from('GY00000'));a.set(Buffer.from('L012345678'));a.set(Buffer.from('M123456789'),182);
 v.setUint32(21,7401,true);v.setUint16(60,0xffff,true);v.setUint32(199,1201,true);v.setUint32(215,405,true);v.setUint16(176,65,true);v.setUint16(86,901,true);
 let i=0;const x=fake({page:()=>{
  const u=new Uint8Array(64);u.set([129,112,1,i===4?2:3]);
  u.set(raw.subarray(56*i,56*i+56),4);i++;return new DataView(u.buffer);
 }});
 const result=await x.io.counters(375);
 assert.equal(x.sent.length,1);assert.deepEqual(x.sent[0].slice(0,3),[128,112,1]);
 assert.equal(result.active,7401);assert.equal(result.fullCharges,null);assert.equal(result.buttons['Back L'],65);
 assert.equal(result.buttons['↑'],901);assert.equal(result.sticks[0].x,1201);assert.equal(result.sticks[0].fn,405);
 assert.equal(result.sticks[0].serial,'M123456789');
 assert.equal(e.parseCounters(a,true,374).full,false);assert.equal(e.parseCounters(a.subarray(0,55),true,600).full,false);
 assert.equal(e.parseCounters(a,false,1107).sticks[0].x,901);
 assert.throws(()=>e.parseCounters(new Uint8Array(260).fill(255),false,1300),/unavailable/);
});
test('UI diagnostics never include serials in the service report',async()=>{
 const a=new Uint8Array(280);a.set(Buffer.from('SAMPLE123'),1);a.set(Buffer.from('UNIT23456'),183);a[22]=96;
 let i=0;const x=fake({page:()=>{const buf=new Uint8Array(64);buf.set([129,112,1,i===4?2:3]);buf.set(a.subarray(56*i,56*i+56),4);i++;return new DataView(buf.buffer)}});
 const noop=()=>{},lab=createEdge({t:(ar,en)=>en,context:()=>({page:'studio',device:x.d,frame:x.frame,info:{version:'0400'}}),show:noop,toast:noop,pop:noop,close:noop,stopHardware:noop});
 await lab.action('stats');
 const report=lab.diagSummary();assert.equal(report.active,96);
 assert.doesNotMatch(JSON.stringify(report),/serial|SAMPLE123|UNIT23456/i);
 lab.onDeviceChange();assert.equal(lab.diagSummary(),null);
});


test('stability sample derives transport timing and six-axis deviation without fabricating missing data',()=>{
 const test=e.stabilityWindow(500,'USB');
 for(let at=500;at<=5500;at+=4)test.add(at,[1,2,3,4,5,6]);
 test.add(6000,[100,100,100,100,100,100]);
 assert.deepEqual(test.finish(),{transport:'USB',count:1251,durationMs:5000,rate:250,meanMs:4,maxMs:4,p95Ms:4,jitterMs:0,mean:[1,2,3,4,5,6],noise:[0,0,0,0,0,0]});
 const uneven=e.stabilityWindow(0,'Bluetooth');
 for(let i=0;i<1000;i++)uneven.add(5*i+(i%2),[2*(i%2),0,0,0,0,0]);
 const result=uneven.finish();
 assert.equal(result.noise[0],1);assert.equal(result.p95Ms,6);assert.equal(result.maxMs,6);assert.equal(result.jitterMs,1);
 const short=e.stabilityWindow(0,'USB');short.add(0,[1,2,3]);assert.throws(()=>short.finish(),/shortSample/);
});
test('profile actions require confirmation before replacing a slot and keep a recoverable local copy',async t=>{
 const x=fake(),state={device:x.d,frame:x.frame,info:{version:'0400'},page:'edge'},stored={},dialogs=[],messages=[];
 const noop=()=>{};globalThis.document={getElementById:()=>null,querySelector:()=>null};
 t.after(()=>{delete globalThis.document});
 const lab=createEdge({t:(ar,en)=>en,context:()=>state,show:noop,toast:s=>messages.push(s),out:noop,line:(a,b)=>a+' '+b,notice:s=>s,pop:(id,txt,body)=>dialogs.push([id,txt,body]),close:noop,stopHardware:noop,get:(k,d)=>stored[k]??d,save:(k,v)=>{stored[k]=v;return true}});
 await lab.action('read');assert.match(messages.at(-1),/Profiles loaded/);
 lab.input({id:'edgeName',value:'New test settings'});
 await lab.action('write');assert.equal(x.sent.length,0);assert.equal(dialogs.at(-1)[0],'edgeReview');
 assert.match(dialogs.at(-1)[2],/New test settings/);
 await lab.action('confirm');assert.equal(x.sent.length,3);assert.match(messages.at(-1),/verified/);
 const prior=stored['edge.saved.v1'][0];
 assert.equal(prior.backup,true);assert.equal(prior.slot,1);assert.deepEqual(e.importProfile(prior.data),e.parseRecord(fixture()));
 assert.equal(e.parseRecord(x.slots[1]).name,'New test settings');
 await lab.action('remove');assert.equal(x.sent.length,3);lab.onDeviceChange();await lab.action('confirm');
 assert.equal(x.sent.length,3);
});
test('uncertain writes lock further changes until a fresh read',async t=>{
 const x=fake({ignore:true}),messages=[],dialogs=[],noop=()=>{},storage={};
 globalThis.document={getElementById:()=>null,querySelector:()=>null};t.after(()=>{delete globalThis.document});
 const lab=createEdge({t:(ar,en)=>en,context:()=>({device:x.d,frame:x.frame,page:'edge'}),show:noop,toast:s=>messages.push(s),out:noop,line:noop,notice:s=>s,pop:(id)=>dialogs.push(id),close:noop,stopHardware:noop,get:()=>storage.saved||[],save:(_,items)=>{storage.saved=items;return true}});
 await lab.action('read');lab.input({id:'edgeName',value:'Stale draft'});
 await lab.action('write');await lab.action('confirm');
 assert.match(messages.at(-1),/Could not confirm/);assert.equal(x.sent.length,3);
 await lab.action('write');assert.equal(dialogs.at(-1),'edgeReadFirst');assert.equal(x.sent.length,3);
});

