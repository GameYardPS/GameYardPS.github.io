import test from 'node:test';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import * as c from '../core.js';
import {allowsAdjustment,adjustment} from '../temporary.js';
import {padSVG} from '../pad.js';
test('model labels and drawings',()=>{
 for(const m in c.modelNames){const svg=padSVG(m);assert.ok(svg.includes('data-stick="1"'));assert.ok(svg.includes('data-stick="0"'));assert.ok(!svg.includes('undefined'))}
 for(const [id,m] of Object.entries({'0df2':'edge','0ce6':'ps5','09cc':'ps4',xinput:'xbox','joy-con':'switch','custom joystick':'other'}))assert.equal(c.detect(id),m);
});
test('full range and incomplete range',()=>{
 const a=c.circle();c.trace(a,.01,.05);assert.equal(c.circularity(a).coverage,0);
 c.trace(a,1,0);assert.equal(c.circularity(a).error,null);
 for(let i=0;i<360;i++)c.trace(a,Math.cos(i*Math.PI/180),Math.sin(i*Math.PI/180));
 assert.equal(c.circularity(a).coverage,1);assert.ok(c.circularity(a).error<1e-10);
 assert.ok(Math.abs(c.circularity(a.map(v=>v*.8)).error-.2)<1e-8);
});
test('drift and jitter',()=>{
 const m=c.rest([[.03,.04,0,0],[.03,.04,0,0]],0);assert.equal(m.bias,.05);assert.equal(m.noise,0);
 const n=c.rest([[0,0,-.01,0],[0,0,.01,0]],2);assert.equal(n.noise,.01);assert.equal(n.bias,0);
});
test('preview, mapping, limits and profile validation',()=>{
 const cfg=c.settings();assert.ok(c.validSettings(cfg));
 assert.deepEqual(c.adjusted([.03,.02,1,0],cfg),[0,0,1,0]);cfg.flip[2]=true;
 assert.equal(c.adjusted([.02,.03,1,0],cfg)[2],-1);
 cfg.map={1:0,0:1};cfg.trig[0]=20;cfg.ends[1]=80;
 let b=c.mapped([1,0,0,0,0,0,.15,.87],cfg);
 assert.equal(b[0],0);assert.equal(b[1],1);assert.equal(b[6],0);assert.equal(b[7],1);
 assert.equal(c.validSettings({...cfg,curve:[0,100]}),false);
 assert.equal(c.validSettings({...cfg,source:[0,1,2,-1]}),false);
 assert.equal(c.validSettings({...cfg,map:JSON.parse('{"__proto__":1}')}),false);
});
test('non-standard controller axes and buttons remain accessible',()=>{
 let p=c.readPad({axes:[-1,0,1,0,.95,-.95],buttons:[{value:0,pressed:true},0,.7]});assert.deepEqual(p.buttons,[1,0,.7]);assert.equal(p.axes.length,6);
});
test('DualSense USB and Bluetooth and Edge inputs, two-finger and motion packets',()=>{
 for(const bt of [false,true]){
  const v=new DataView(new ArrayBuffer(bt?77:63)),i=+bt;
  v.setUint8(i+7,0x21);v.setUint8(i+8,0x81);v.setUint8(i+9,0xf7);v.setUint8(i+4,155);
  v.setInt16(i+15,-420,true);v.setInt16(i+25,8200,true);v.setUint8(i+52,0x17);v.setUint8(i+33,0xc0);v.setUint8(i+34,0xc3);v.setUint8(i+35,33);
  const f=c.decode('edge',bt?49:1,v);assert.equal(f.bt,bt);assert.equal(f.battery,75);assert.equal(f.charging,true);
  assert.equal(f.touch[0].x,.5);assert.equal(f.touch[0].y,.5);
  assert.deepEqual(f.motion,[-420,0,0,0,0,8200]);assert.equal(f.buttons.length,23);
  for(const k of [0,4,11,12,15,16,17,18,19,20,21,22])assert.equal(f.buttons[k],1);
  assert.equal(f.buttons[6],155/255);
 }
 assert.equal(c.decode('ps5',1,new DataView(new ArrayBuffer(9))),null);
});
test('DualShock 4 reports',()=>{
 const a=new DataView(new ArrayBuffer(63));a.setUint8(4,0x48);a.setUint8(29,0x1b);a.setUint8(32,1);a.setUint8(34,128);
 const f=c.decode('ps4',1,a);assert.equal(f.battery,100);assert.equal(f.buttons[1],1);assert.equal(f.touch.length,1);
});
test('DualSense/DS4 outputs, checksum, colors and neutral effects',()=>{
 const left=c.effect('wall',3,4),right=c.effect('off');
 assert.equal(right[0],5);assert.equal(left[0],0x21);
 for(const model of ['ps5','ps4','edge'])for(const bt of [true,false]){
 const old=model==='ps4',off=bt?2:0;
 const {id,data}=c.packet(model,bt,5,{left,right,rgb:[42,108,204],motors:[30,70],players:4});
 assert.equal(data.length,bt?77:old?31:47);
 assert.equal(data[off+(old?5:44)],42);assert.equal(data[off+(old?4:3)],70);
 if(!old){assert.equal(data[off+10],5);assert.equal(data[off+21],33)}
 if(bt)assert.equal(crc32(Uint8Array.from([162,id,...data.slice(0,-4)])),new DataView(data.buffer).getUint32(73,true));
 }
});
const info={build:'Apr 12 2024',version:'0500',board:'BDM-040'};
const frame={bt:false,axes:[0,0,0,0],buttons:[0,0]};
function mock(mode=true){
 const log=[];
 return {opened:true,productId:0x0ce6,vendorId:0x054c,log,
 collections:[{featureReports:[128,129,130,131].map(reportId=>({reportId,items:[{reportSize:8,reportCount:8}]}))}],
 async sendFeatureReport(id,d){log.push([id,...d.slice(0,3)])},
 async receiveFeatureReport(id){let [,cmd,,type]=log.at(-1);return new DataView(new Uint8Array(id===129?[129,3,3,2,+mode]:[131,1,type,cmd===2?2:1]).buffer)}};
}
test('device calibration rejects incompatible models and non-temporary modes',async()=>{
 const d=mock(false);
 assert.equal(allowsAdjustment({...d,productId:0x0df2},info,frame),false);
 assert.equal(allowsAdjustment(d,info,{...frame,bt:true}),false);
 assert.equal(allowsAdjustment(d,{...info,build:'Jan 1 2021'},frame),false);
 await assert.rejects(adjustment(d,info,()=>frame,'center',()=>{},async()=>{}),/mode/);
 assert.deepEqual(d.log,[[128,3,3,0]]);
});
test('temporary calibration accepts a stable stick, refuses motion and stops on rejected reply',async()=>{
 const d=mock();
 await adjustment(d,info,()=>frame,'center',()=>{},async()=>{});
 assert.equal(d.log.length,9);assert.deepEqual(d.log.at(-1),[130,2,1,1]);
 const unstable=mock();
 await assert.rejects(adjustment(unstable,info,()=>({...frame,axes:[.3,0,0,0]}),'center',()=>{},async()=>{}),/movement/);
 assert.equal(unstable.log.length,1);
 const broken=mock();broken.receiveFeatureReport=async()=>new DataView(new ArrayBuffer(5));
 await assert.rejects(adjustment(broken,info,()=>frame,'center',()=>{},async()=>{}),/reply/);
});
test('range adjustment requires both rims',async()=>{
 const d=mock();let n=0;
 await adjustment(d,info,()=>{if(d.log.length<2)return frame;const u=(n++)*Math.PI/16;const p=[Math.cos(u),Math.sin(u)];return {...frame,axes:[...p,...p]}},'range',()=>{},async()=>{});
 assert.deepEqual(d.log.at(-1),[130,2,1,2]);
 const stalled=mock();
 await assert.rejects(adjustment(stalled,info,()=>frame,'range',()=>{},async()=>{}),/coverage/);
 assert.equal(stalled.log.length,2);
});

