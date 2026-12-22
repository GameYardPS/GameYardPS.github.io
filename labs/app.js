import {$,esc,icon,btn,title,block,options,select,slider,note,row,metric,tabset,out,toast,close,pop,download,fmtDate,verdicts,read,save,summarize,verifyCert} from './common.js';
import {issuer} from './verify-key.js';
import {sound} from './sound.js';
import {screenLab} from './screen.js';
import {keyboardLab} from './keyboard.js';
import {mouseLab,consoleLab} from './devices.js';
const pages={
 sound:['السماعات','مختبر السماعات','SOUND LAB','افحص اتجاه الصوت، استجابة الترددات ونقاء الميكروفون.',sound],
 screen:['الشاشة','مختبر الشاشة','SCREEN LAB','افحص البكسلات والإضاءة والتدرجات ووضوح الحركة.',screenLab],
 mouse:['الفأرة','مختبر الفأرة','MOUSE LAB','اختبر النقرات والتمرير وثبات الحركة وحساسية المؤشر.',mouseLab],
 keyboard:['الكيبورد','مختبر لوحة المفاتيح','KEYBOARD LAB','اختبر كل مفتاح على حدة ثم جرّب الضغط المتزامن.',keyboardLab],
 console:['الكونسول','فحص أجهزة الألعاب','CONSOLE LAB','افحص الجهاز خطوة بخطوة وسجّل ما لاحظته قبل التسليم.',consoleLab],
 pad:['التحكم','مختبر أيدي التحكم','CONTROLLER LAB','الفحص المباشر والمعايرة وملفات DualSense Edge.'],
 verify:['التحقق','التحقق من الشهادة','GAMEYARD CERTIFIED','تحقّق من توقيع شهادة الفحص وتاريخ الضمان.'],
 reports:['التقارير','تقارير المختبر','REPORTS','تقارير الفحص المحفوظة على هذا المتصفح.'],
 labs:['المختبرات','مختبرات GameYard','GAMEYARD LABS','اختر الجهاز لفتح أدوات فحصه أو راجع نتائج الفحوصات السابقة.']
};
const labKeys=['sound','screen','mouse','keyboard','console','pad'];
const destination=k=>k==='pad'?'https://gameyardps.github.io/controller/':'#'+k;
// The Windows-hosted interface includes its own repair module.
const inWindows=!!document.querySelector('.gy-desktop-strip');
const repairIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6.5 3 3L22 5a6 6 0 0 1-7.7 7.7l-8.1 8.1a2.2 2.2 0 0 1-3.1-3.1l8.1-8.1A6 6 0 0 1 19 2z"/><path d="m5 19 .1-.1"/></svg>';
const repairHeader=inWindows?'':'<a class="workshop-link" href="./repair/">'+repairIcon+'الصيانة</a>';
function repairBanner(){
 if(inWindows)return '';
 return `<section class="repair-hero" aria-labelledby="repair-entry">
 <div class="repair-copy"><span dir="ltr">GAMEYARD &nbsp;/&nbsp; REPAIR LAB</span>
 <h2 id="repair-entry"><a href="./repair/">مختبر الصيانة</a></h2>
 <p>استكشف وجهي لوحة PS5 بإصدار <bdi>EDM-010</bdi>، وقارن قراءات HDMI والطاقة قبل الإصلاح وبعده.</p>
 <div class="repair-links"><a class="btn accent" href="./repair/">فتح المختبر <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg></a><a class="btn" href="./repair/#hdmi">فحص HDMI</a><a class="btn" href="./repair/#power">الطاقة والأعطال</a><a href="./repair/#library" class="btn">مراجع الصيانة</a></div></div>
 <a class="boardView" href="./repair/#board" aria-label="خريطة لوحة PS5"><img src="./repair/board-cover.webp" width="492" height="430" alt="" decoding="async"><span dir="ltr">PS5 &nbsp; / &nbsp; EDM-010</span></a>
 </section>`;
}

const logo=`<a class="brand" dir="ltr" href="#labs" aria-label="مختبرات GameYard"><img src="gameyard.jpg" width="42" height="42" alt=""><strong>GAME<span>YARD</span></strong></a>`;
const historyRows=()=>{const data=read('saved',[]);return Array.isArray(data)?data.filter(v=>pages[v?.lab]?.[4]&&Array.isArray(v.checks)&&Array.isArray(v.metrics)):[]};
let page='',session=null,tool=null,display=null,token=0;
const working=new Map();
function navigate(){
 tool?.leave?.();tool=null;close();display=null;let [k,code]=location.hash.slice(1).split('/');
 page=Object.hasOwn(pages,k)&&k!=='pad'?k:'sound';token++;
 let [,heading,tag,desc,factory]=pages[page];
 document.title='GameYard | '+heading;
 $('top').innerHTML=`<div class="wrap head">${logo}
 <nav>${labKeys.map(k=>`<a href="${destination(k)}" ${k===page?'aria-current="page"':''}>${icon(k,19)}${pages[k][0]}</a>`).join('')}</nav>
 <div class="admin">${repairHeader}<a class="square" href="#labs" title="كل المختبرات" aria-label="كل المختبرات">${icon('labs')}</a><a class="square" href="#reports" title="التقارير" aria-label="التقارير">${icon('file')}</a><button data-go="guide" class="square" aria-label="دليل الاستخدام">${icon('info')}</button></div></div>`;
 $('main').innerHTML=`<div class="intro"><div><div class="eyebrow" dir="ltr">${tag}</div><h1>${heading}</h1><p>${desc}</p></div>
 <div class="tools">${factory?btn('reset','reset','جلسة جديدة')+btn('report','file','تقرير الفحص','accent'):page!=='labs'?'<a class="btn" href="#labs">'+icon('labs')+'المختبرات</a>':'<a class="btn accent" href="#verify">'+icon('verify')+'التحقق من شهادة</a>'}</div></div><div id="lab"></div><section id="checkArea"></section>`;
 $('footer').innerHTML=`<span>${icon('lock',16)} القياسات تبقى على جهازك</span><div><a href="#verify">التحقق من شهادة</a><button data-go="sources">المراجع</button><b dir="ltr">GameYard · Tripoli</b></div>`;
 if(factory){
  if(!working.has(page))working.set(page,{lab:page,at:Date.now(),id:crypto.randomUUID(),model:'',ref:'',notes:'',states:{},facts:{},settings:{}});
  session=working.get(page);
  tool=factory({session,renderChecks,report,observe,selected:(item)=>session.states[item]||0,grade,setModel:name=>{session.model=name;if($('model'))$('model').value=name}});
  tool.init();renderChecks();
 }else if(page==='labs'){
  $('lab').innerHTML=`${repairBanner()}<div class="gallery">${labKeys.map(k=>`<a href="${destination(k)}" class="box labCard"><div class="tile">${icon(k,34)}</div><small dir="ltr">${pages[k][2]}</small><h2>${pages[k][1]}</h2><p>${pages[k][3]}</p></a>`).join('')}</div>`;
 }else if(page==='reports')savedView();
 else verification(code,token);
 if(!inWindows&&(page==='console'||page==='reports')){
  const reports=page==='reports';
  $('lab').insertAdjacentHTML('beforebegin',`<div class="gy-access"><div>${repairIcon}<strong>${reports?'تقارير صيانة اللوحات':'فحص مكوّنات اللوحة'}</strong></div><a href="./repair/${reports?'#history':''}" target="_blank" rel="noopener">${reports?'سجل الورشة':'مختبر الصيانة'} ↗</a></div>`);
 }
 window.scrollTo(0,0);
}
function observe(k,v){session.facts[k]=String(v)}
function grade(name,n){if(tool?.checks().includes(name)){session.states[name]=n;renderChecks()}}
function report(){
 return {format:'GameYard.Lab',version:1,lab:page,date:Date.now(),id:session.id,ref:session.ref,model:session.model,notes:session.notes,
  metrics:Object.entries(session.facts),checks:tool.checks().map(n=>({name:n,state:session.states[n]||0}))};
}
function renderChecks(){
 if(!tool)return;const r=report(),summary=summarize(r.checks);
 $('checkArea').innerHTML=`<section class="box checkPanel"><div class="between">${title('check','نتيجة الفحص اليدوي')}<b class="count" dir="ltr">${summary.done} / ${summary.total}</b></div>
 <p>سجّل النتيجة بعد تجربة كل بند. ما لم تختبره يظلّ بدون تقييم.</p>
 <div class="checkGrid">${r.checks.map((c,i)=>`<label class="checkRow"><span>${esc(c.name)}</span><select class="state${c.state}" data-state="${i}">${options(verdicts.map((x,n)=>[n,x]),c.state)}</select></label>`).join('')}</div>
 <div class="reportInputs"><label class="field">الجهاز أو الموديل<input id="model" maxlength="70" dir="auto" placeholder="اسم الجهاز" value="${esc(r.model)}"></label>
 <label class="field">مرجع الصيانة<input id="ref" maxlength="32" dir="auto" placeholder="اختياري" value="${esc(r.ref)}"></label><label class="field">ملاحظة الفني<input id="notes" maxlength="420" dir="auto" placeholder="ما الذي لاحظته؟" value="${esc(r.notes)}"></label></div>
 <div class="actions">${btn('report','file','معاينة التقرير','accent')+btn('save','save','حفظ محلي')+btn('export','download','تصدير JSON')}</div></section>`;
}
function reportHTML(r){
 let z=summarize(r.checks);return `<div class="result"><div class="between"><strong dir="ltr">GAMEYARD · TRIPOLI</strong><small>${fmtDate(r.date)}</small></div>
 <h2>${esc(pages[r.lab][1])}</h2>${row('الموديل',r.model||'—')+row('المرجع',r.ref||'—')+row('البنود المفحوصة',z.done+' / '+z.total)}
 ${r.metrics.length?'<h3>القياسات والملاحظات</h3>'+r.metrics.map(([k,v])=>row(k,v)).join(''):''}
 <h3>تقييم الفني</h3>${r.checks.map(c=>row(c.name,verdicts[c.state])).join('')}
 ${r.notes?'<p>'+esc(r.notes)+'</p>':''}<p>تقرير جلسة فحص. لا يُثبت وجود ضمان أو سلامة مكوّن داخلي لم يخضع للفحص.</p></div>`;
}
function savedView(){
 const rows=historyRows();
 $('lab').innerHTML=block('time','آخر 30 تقريرًا',`<p>الحفظ محلي. احتفظ بنسخة JSON لنقل التقرير إلى لوحة صيانة المحل أو قبل مسح بيانات المتصفح.</p>${rows.map((r,i)=>`<div class="listRow"><div>${esc(r.model||pages[r.lab][1])}<small>${esc(r.ref)} · ${pages[r.lab][0]} · ${fmtDate(r.date)}</small></div><div class="actions">${btn('open:'+i,'file','عرض')+btn('delete:'+i,'trash','حذف','ghost')}</div></div>`).join('')||'<div class="empty">لا توجد تقارير محفوظة بعد. <a href="#sound">ابدأ بفحص الصوت</a></div>'}`);
}
function saveReport(r){
 const rows=historyRows().filter(x=>x.id!==r.id);
 if(save('saved',[r,...rows].slice(0,30)))toast('حُفظ آخر تقرير لهذه الجلسة في التقارير');
}
function showReport(r){
 display=r;pop('تقرير الفحص',reportHTML(r)+`<div class="actions">${btn('print','print','طباعة / PDF','accent')+btn('export','download','JSON')+(tool?btn('save','save','حفظ محلي'):'')}</div>`);
}
async function verification(code,epoch){
 $('lab').innerHTML=`<div class="verifyPanel">${block('verify','شهادة GameYard',`<p>امسح رمز QR على الورقة بكاميرا الهاتف، أو الصق رابط الشهادة هنا.</p><label class="field">رابط الشهادة<input id="certLink" dir="ltr" maxlength="2600" autocomplete="off" placeholder="https://gameyardps.github.io/labs/#verify/…"></label><div class="actions">${btn('verify','verify','تحقق من التوقيع','accent')}</div><div id="verified" role="status"></div>`)}</div>`;
 if(!code)return;
 try{
  const doc=await verifyCert(code,issuer);
  if(epoch!==token)return;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Tripoli'}).format(new Date());
  const state=!doc.end?'فحص فقط':doc.day>today?'لم يبدأ':doc.end<today?'انتهت المدة':'ضمن المدة المسجّلة';
  $('verified').innerHTML=`<h2 class="ok">${icon('verify')}توقيع GameYard صحيح</h2>${row('رقم الشهادة',doc.id)+row('الجهاز',doc.model)+row('نهاية الرقم التسلسلي',doc.tail?'•••• '+doc.tail:'—')+row('تقييم الفني',doc.grade)+(doc.count?row('البنود المفحوصة',doc.count):'')+row('تاريخ الإصدار',doc.day)+row('نهاية الضمان',doc.end||'—')+row('المدة',state)+(doc.cover?row('التغطية',doc.cover):'')}${note('طابق الجهاز مع بيانات الورقة. هذه النسخة تثبت البيانات الموقّعة وقت الإصدار. راجع المحل لأي إلغاء أو تغيير لاحق.') }`;
 }catch{if(epoch===token)$('verified').innerHTML='<p class="bad">لم يمكن التحقق من توقيع الشهادة. راجع الرابط أو اطلب من المحل نسخة صحيحة.</p>'}
}
function guide(){
 pop('دليل مختبرات GameYard',`<ol><li>اختر أداة من الشريط العلوي. فحص أيدي التحكم يفتح المختبر المتخصص.</li><li>ابدأ الصوت بمستوى منخفض. اختر مخرج السماعة من النظام وأوقف الصوت قبل تبديل الأجهزة.</li><li>سجّل رأيك في كل بند أسفل الفحص. القياسات الآلية تضاف عند توفرها. احتفظ بالتقرير قبل بدء جلسة جديدة.</li><li>التقرير المحلي قابل للتصدير والطباعة. يتحقق رابط QR من الشهادات التي أصدرها المحل فقط.</li></ol>${btn('close','check','تم','accent')}`);
}
const refs=[['Audio Test Bench','github.com/Michael-pdlsn/Audio-Test-Bench'],['Web Audio Spectrum','github.com/deftio/WebAudioSpectrum'],['Screen Tester','github.com/keshon/screen-tester'],['Monitor Ghosting Test','github.com/zRafaF/monitor-ghosting-test'],['Mouse Tester','github.com/bhapsalapitra/mousetester-xyz'],['KeyboardEvent','developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code'],['Safe Listening','www.who.int/news-room/questions-and-answers/item/deafness-and-hearing-loss-safe-listening'],['Open Repair Manager','github.com/Open-Repair-Manager'],['QR Code Generator','github.com/nayuki/QR-Code-generator']];
document.addEventListener('click',async ev=>{
 const el=ev.target.closest('[data-go]');if(!el)return;
 let a=el.dataset.go;
 try{
  if(['guide','report','reset','sources'].includes(a))tool?.pause?.();
  if(a==='guide')guide();
  else if(a==='close')close();
  else if(a==='sources')pop('مراجع الفحص',refs.map(([s,url])=>`<a class="ref" href="https://${url}" target="_blank" rel="noopener noreferrer">${s}</a>`).join(''));
  else if(a==='reset')pop('بدء جلسة جديدة',`<p>تُمسح قراءات هذه الجلسة فقط. احفظ التقرير أولًا إذا احتجته.</p><div class="actions">${btn('new','reset','ابدأ من جديد','accent')+btn('close',null,'إلغاء')}</div>`);
  else if(a==='new'){working.delete(page);navigate()}
  else if(a==='report')showReport(report());
  else if(a==='save')saveReport($('dialog').open?display:report());
  else if(a==='export'){const r=$('dialog').open?display:report();download('GameYard-'+r.lab+'-'+r.date+'.json',r)}
  else if(a==='print'){$('paper').innerHTML=reportHTML(display);window.print()}
  else if(a.startsWith('open:'))showReport(historyRows()[+a.split(':')[1]]);
  else if(a.startsWith('delete:')){
   const r=historyRows()[+a.split(':')[1]];
   pop('حذف التقرير المحلي؟',`<p>${esc(r.model)} · ${fmtDate(r.date)}</p><div class="actions">${btn('drop:'+r.date,'trash','حذف')+btn('close',null,'إلغاء','accent')}</div>`);
  }else if(a.startsWith('drop:')){
   if(save('saved',historyRows().filter(r=>r.date!==Number(a.split(':')[1])))){close();savedView()}
  }else if(a==='verify'){
   let url;try{url=new URL($('certLink').value.trim())}catch{}
   if(url?.origin!=='https://gameyardps.github.io'||url?.pathname!=='/labs/'||!/^#verify\/[\w-]+\.[\w-]+$/.test(url.hash)){toast('الصق رابط شهادة GameYard كاملًا');return}
   if(url.hash===location.hash)navigate();else location.hash=url.hash;
  }else await tool?.action?.(a,el,ev);
 }catch(e){console.error(e);toast('تعذّر تشغيل الخيار. تحقق من دعم المتصفح أو الأذونات.')}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.type==='range')out(el.id+'Out',el.value+(el.dataset.unit||''));
 if(session&&['model','ref','notes'].includes(el.id))session[el.id]=el.value;
 if(el.dataset.state!==undefined&&tool){session.states[tool.checks()[+el.dataset.state]]=+el.value;el.className='state'+el.value;const z=summarize(report().checks);document.querySelector('.checkPanel .count').textContent=z.done+' / '+z.total}
 tool?.input?.(el);
});
document.addEventListener('change',e=>tool?.change?.(e.target));
$('dialog').addEventListener('cancel',e=>{e.preventDefault();close()});
window.addEventListener('hashchange',navigate);
window.addEventListener('pagehide',()=>tool?.pause?.());
window.addEventListener('blur',()=>tool?.blur?.());
document.addEventListener('visibilitychange',()=>{if(document.hidden)tool?.pause?.()});
navigate();
if('serviceWorker'in navigator&&location.hostname==='gameyardps.github.io')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});

