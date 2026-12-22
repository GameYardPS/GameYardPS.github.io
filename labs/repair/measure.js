import {profiles,origin} from './diodes.js';
export {origin};
export const models=[
 ...profiles.filter(p=>p.id!=='ps3-slim-unconf').map(p=>({...p,name:({
 'edm-010':'PS5 • EDM-010','cfi-1216a':'PS5 • CFI-1216A','1004':'PS4 • 1004','2016a':'PS4 Slim • 2016A',
 'xbone-orig':'Xbox One • Original','xbone-s':'Xbox One S','xbone-x':'Xbox One X','zephyr':'Xbox 360 • Zephyr','corona':'Xbox 360 S • Corona'
 })[p.id]||p.device+' • '+p.edition})),
 ...Object.entries({ps5:'PS5 • Other board',slim:'PS5 Slim',pro:'PS5 Pro',ps4:'PS4 / Pro • Other board',seriesx:'Xbox Series X',seriess:'Xbox Series S',dock:'Nintendo Switch • Dock',other:'Other • HDMI Type A'}).map(([id,name])=>({id,name}))
];
export const modelFor=j=>models.find(m=>m.id===j.model);
export const modelName=j=>modelFor(j).name+(j.variant.trim()?' / '+j.variant.trim():'');
export const keyFor=j=>j.model+'|'+j.variant.trim().toLowerCase();
export const ps5=j=>modelFor(j).name.startsWith('PS5');
export const sony=j=>modelFor(j).name.startsWith('PS');
export const symptoms={display:'يشتغل بدون صورة',loss:'الصورة تتقطع',dead:'لا يعمل',shutdown:'يطفئ بعد التشغيل',port:'ضرر في المنفذ',other:'فحص عام'};
export const pins=['D2+','GND','D2−','D1+','GND','D1−','D0+','GND','D0−','CK+','GND','CK−','CEC','HEAC','SCL','SDA','GND','+5V','HPD'];
export const groups=[
 {code:'DATA',label:'إشارة الصورة',list:[1,3,4,6,7,9,10,12],hint:'خطوط تفاضلية تنقل الإشارة. قارن طرفي كل زوج على اللوحة ذاتها، ثم راجع أي اختلاف مع لوحة سليمة.'},
 {code:'GND',label:'الأرضي والتدريع',list:[2,5,8,11,17],hint:'نقاط الأرضي والتدريع. قرب القراءة من الصفر متوقع في هذه النقاط.'},
 {code:'DDC',label:'تعريف الشاشة',list:[15,16],hint:'خطا الساعة والبيانات لتبادل معلومات الشاشة. افحص أيضًا الكابل والمدخل المختار.'},
 {code:'HPD',label:'اكتشاف الشاشة',list:[19],hint:'إشارة اكتشاف وجود شاشة. تغيّر قراءة الدايود وحده لا يثبت تلف المنفذ.'},
 {code:'+5V',label:'تغذية المنفذ',list:[18],hint:'اسم الخط يشير إلى وظيفته. أدخل هبوط الجهد بوضع الدايود مع فصل الطاقة، ولا تدخل جهد التشغيل.'},
 {code:'CEC',label:'التحكم',list:[13],hint:'خط أوامر التحكم المشترك بين الأجهزة المتوافقة.'},
 {code:'HEAC',label:'استخدام إضافي',list:[14],hint:'قد يكون غير موصول في بعض الإصدارات. قارن بالمرجع المطابق.'}
];
export const rails=[
 ['12 V','مدخل اللوحة',12],['5 V','استعداد',5],['3.3 V','استعداد',3.3],['2 V','استعداد',2],['1.8 V','استعداد',1.8],
 ['1.1 V','وقت الاستعداد',0],['1.1 V','بعد أمر التشغيل',1.1]
];
export const grades=['لم يُفحص','سليم','ملاحظة','خلل','لا ينطبق'];
export const lightStates={none:'لا ضوء',white:'أبيض ثابت',blue:'أزرق مستمر أو أبيض يومض باستمرار',orange:'برتقالي ثابت',brief:'يضيء ثم ينطفئ',na:'لم يُسجّل'};
export function checksFor(j){
 return [
 ['cord','سلامة كابل الطاقة والمقبس','افحص الحالة الخارجية دون فتح مزوّد الطاقة. توقف إذا لاحظت ضررًا أو بللًا.'],
 ['boot','استقرار التشغيل','سجّل حالة مؤشر الطاقة وصوت بدء التشغيل.'],
 ['tv','الشاشة ومدخل الصورة','اختبر شاشة ومدخلًا آخرين مع اختيار المصدر الصحيح.'],
 ['cable','كابل HDMI والاتصال المباشر','جرّب كابلًا سليمًا بدون موزّع أو مستقبل بين الجهاز والشاشة.'],
 ['socket','سلامة منفذ HDMI','افحص المنفذ بصريًا بحثًا عن التواء أو تآكل.'],
 ['signal','ثبات الصورة والصوت','اختبر الدقة المطلوبة على شاشة متوافقة بعد تجميع الجهاز.'],
 ['air','التهوية وحالة المروحة','تأكد من خلو فتحات التهوية الخارجية من العوائق.'],
 ['repeat','إعادة التشغيل بعد الإصلاح','أعد اختبار الحالة الأصلية بعد الإصلاح والتجميع الكامل.']
 ].sort((a,b)=>order(j).indexOf(a[0])-order(j).indexOf(b[0]));
}
function order(j){return ['shutdown','dead'].includes(j.issue)?['cord','boot','air','tv','cable','socket','signal','repeat']:['tv','cable','socket','signal','cord','boot','air','repeat']}
export function clean(v,n=100){return String(v??'').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n)}
export function parseValue(raw,max=10,allowOpen=true){
 const s=String(raw??'').trim().toUpperCase().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٫,]/g,'.');
 if(!s)return null;
 if(allowOpen&&s==='OL')return 'OL';
 if(!/^(?:\d{1,3}(?:\.\d{1,4})?|\.\d{1,4})$/.test(s)||Number(s)>max)return NaN;
 return Number(s);
}
export function compare(raw,base,tol){
 const x=parseValue(raw),v=parseValue(base);
 if(x===null)return 'empty';
 if(Number.isNaN(x)||Number.isNaN(v))return 'bad';
 if(v===null)return 'record';
 if(x==='OL'||v==='OL'||x===0||v===0)return x===v?'near':'review';
 return Math.abs(x-v)<=Number(tol)+1e-8?'near':'review';
}
export const states={near:'ضمن الهامش',review:'راجع الفرق',record:'بلا مرجع',bad:'صحّح القيمة',empty:'لم يُقَس'};
export function delta(raw,base,dc=false){
 const x=parseValue(raw,dc?60:10,!dc), v=parseValue(base,dc?60:10,!dc);
 if(!Number.isFinite(x)||!Number.isFinite(v))return '—';
 const d=Math.round((x-v)*10000)/10000;
 return (d>0?'+':'')+d;
}
export function refFor(j){return j.verified?(j.custom?.values||modelFor(j).readings||[]):[]}
export function sourceFor(j){
 if(!j.verified)return 'المطابقة غير مفعّلة';
 if(j.custom)return 'مرجع المحل · '+j.custom.meter+' · '+j.custom.from;
 return modelFor(j).readings?'Console Diode Readings · CC BY-SA 4.0':'تسجيل فقط';
}
export function totals(j,phase){
 const r=refFor(j),out={near:0,empty:0,bad:0,review:0,record:0,flags:[],measured:0};
 j[phase].forEach((v,i)=>{const state=compare(v,r[i],j.tol);out[state]++;if(state==='review')out.flags.push(i+1)});
 out.measured=19-out.empty-out.bad;
 return out;
}
export function validJob(j){
 return !totals(j,'before').bad&&!totals(j,'after').bad&&!j.volts.some(a=>a.some(x=>Number.isNaN(parseValue(x,60,false))));
}
export function advice(j){
 const c=j.checks;
 if(c.cord===3)return 'توقف عن التشغيل. سجّل الضرر في الكابل أو مصدر الكهرباء الخارجي وأحله لفني مؤهل.';
 if(j.issue==='dead'&&j.light==='white')return 'الضوء الأبيض الثابت يشير إلى جهاز يعمل. راجع وصف العطل وابدأ بفحص الصورة.';
 if(j.light==='blue')return 'قد يكون الجهاز متوقفًا أثناء الإقلاع. راجع إرشادات سوني لمؤشر الطاقة قبل ترجيح خلل HDMI.';
 if(j.light==='orange')return 'المؤشر البرتقالي الثابت يدل عادة على وضع السكون. تحقق من الاستئناف أولًا.';
 if(['dead','shutdown'].includes(j.issue)||j.light==='brief'||j.light==='none'){
  if(!c.cord)return 'ابدأ بالحالة الخارجية ومصدر الكهرباء والكابل. سجّل حالة التشغيل قبل فتح الجهاز.';
  if(j.issue==='shutdown'&&c.air!==1)return 'راجع التهوية ورسائل الحرارة قبل أي اختبار مطوّل. توقف إذا ظهر تحذير حرارة.';
  if(c.boot!==1)return 'وثّق مدة التشغيل وأي إضاءة أو صفارة. إذا استمر العطل راجع دليل الجهاز أو أحل قياسات اللوحة لفني مختص.';
 }
 if(c.cable===3||c.tv===3)return 'ظهر خلل في مسار العرض الخارجي. جرّب شاشة وكابلًا سليمين مباشرة قبل فحص اللوحة.';
 if(c.socket===3)return 'وثّق ضرر المنفذ بصورة مكبّرة وتحقق من آثار الضرر حوله. تجنّب تكرار توصيل الكابل التالف.';
 if(['display','loss','port'].includes(j.issue)&&(!c.tv||!c.cable))return 'ابدأ بمدخل الشاشة ثم الكابل المباشر. إذا استمرت المشكلة افحص حالة المنفذ وسجّل نتائج المقارنة.';
 if(c.repeat===1&&c.boot===1&&(!['display','loss','port'].includes(j.issue)||c.signal===1))return 'دوّن ما أصلحته واحتفظ بنتائج ما بعد الإصلاح للمقارنة. راجع البنود المتبقية قبل التسليم.';
 return 'وثّق الملاحظات وأعد الاختبار بعد الإصلاح. لا يكفي اختلاف قراءة واحدة لتحديد القطعة التالفة.';
}
export function makeJob(id,model='edm-010'){
 return {id,model,variant:'',ticket:'',meter:'',issue:'display',notes:'',fix:'',before:Array(19).fill(''),after:Array(19).fill(''),marked:[],light:'na',checks:{},tol:'0.05',verified:false,custom:null,volts:rails.map(()=>['','']),dcConfirm:false,photoNames:{},markers:[],updated:Date.now()};
}
export function serviceReport(j){
 if(!validJob(j))throw Error('invalid measurement');
 const r=refFor(j),metrics=[['رقم الفحص',j.id],['العرض',symptoms[j.issue]],['المقارنة',sourceFor(j)]];
 const add=(k,s)=>{if(s)metrics.push([clean(k),clean(s,250)])};
 add('رمز الفحص',j.ticket);add('جهاز القياس',j.meter);
 if(j.light!=='na')add('المؤشر',lightStates[j.light]);
 if(r.length)add('هامش الدايود','± '+j.tol+' V • الأحمر على الأرضي');
 if(r.length&&!j.custom)add('مصدر القيم',origin.replace('/tree/','/blob/')+modelFor(j).origin);
 const checks=checksFor(j).map(([id,name])=>({name,state:j.checks[id]||0}));
 for(const phase of ['before','after']){
  const t=totals(j,phase);
  if(t.measured)add(phase==='before'?'HDMI قبل':'HDMI بعد',t.measured+'/19'+(t.flags.length?' • راجع '+t.flags.join(', '):''));
 }
 pins.forEach((p,i)=>{
  if(j.before[i]||j.after[i]||j.marked.includes(i+1))add('HDMI '+(i+1)+' / '+p,'قبل '+(j.before[i]||'—')+' • بعد '+(j.after[i]||'—')+' • مرجع '+(r[i]??'—')+(j.marked.includes(i+1)?' • علامة فنية':''));
 });
 j.volts.forEach(([a,b],i)=>{if(a||b)add('DC '+rails[i][0]+' · '+rails[i][1],'قبل '+(a||'—')+' • بعد '+(b||'—')+' V')});
 j.markers.forEach((m,i)=>add('موضع '+(i+1)+' • '+(m.side==='before'?'قبل':'بعد'),m.text+' ('+m.x+'%, '+m.y+'%)'));
 add('الإجراء',j.fix);
 return {format:'GameYard.Lab',version:1,model:clean(modelName(j),70),notes:clean(j.notes,420),metrics,checks,createdAt:new Date(j.updated).toISOString()};
}
export function pinCSV(j){
 if(!validJob(j))throw Error('invalid measurement');
 const ref=refFor(j);
 const rows=[['Case','Profile','Pin','Line','Reference_V','Before_V','After_V','Before','After','Mark','Tolerance_V','Source']];
 const normal=v=>parseValue(v)??'';
 pins.forEach((p,i)=>rows.push([j.id,modelName(j),i+1,p,normal(ref[i]),normal(j.before[i]),normal(j.after[i]),compare(j.before[i],ref[i],j.tol),compare(j.after[i],ref[i],j.tol),j.marked.includes(i+1)?1:0,j.tol,j.verified&&!j.custom&&ref.length?origin.replace('/tree/','/blob/')+modelFor(j).origin+' (CC BY-SA 4.0)':sourceFor(j)]));
 return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^([=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n');
}
export function normalize(s){return s.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^0-9a-z\u0621-\u064a]/g,'')}

