import {models,modelFor,modelName,origin,keyFor,ps5,sony,symptoms,pins,groups,rails,grades,lightStates,checksFor,clean,parseValue,compare,states,delta,refFor,sourceFor,totals,validJob,advice,makeJob,serviceReport,pinCSV,normalize} from './measure.js';
import {marks,faceURL} from './landmarks.js';
import {library} from './references.js';
import {openCapture,stopCapture,loadPhoto,removePhotos} from './microscope.js';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],stage=$('stage');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts=(items,val)=>Object.entries(items).map(([v,label])=>`<option value="${esc(v)}"${String(val)===v?' selected':''}>${esc(label)}</option>`).join('');
const link=(url,label)=>`<a class="external" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const pool=library.flatMap((s,i)=>s.items.map(it=>({...it,section:i}))), urls=Object.fromEntries(pool.map(it=>[it.key,it.url]));
const refLink=(key,label)=>link(urls[key],label);
const panels={board:'خريطة اللوحة',hdmi:'فحص HDMI',power:'الطاقة والأعطال',capture:'الميكروسكوب',library:'المراجع',report:'التقرير',history:'السجل'};
const prefix='gameyard.repair.v1.',slot=prefix+'job.',active=prefix+'active',bank=prefix+'sample.';
let flashTimer,renderNo=0,pin=19,filter='all',face='A',point=0,zoom=1,tab,photoZoom=true;
const serial=()=>crypto.randomUUID().slice(0,8).toUpperCase();
function flash(s){clearTimeout(flashTimer);$('toast').textContent=s;$('toast').hidden=false;flashTimer=setTimeout(()=>$('toast').hidden=true,3700)}
function failure(s){$('failure').textContent=s;$('failure').hidden=!s}
function read(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function getJob(id){const v=read(slot+id);return v&&v.id===id&&modelFor(v)&&Array.isArray(v.before)&&v.before.length===19&&v.after?.length===19&&v.volts?.length===7?v:null}
let j=getJob(read(active))||makeJob(serial()),stamp=j.updated,dirty=false;
function write(){
 try{
  const old=getJob(j.id);
  if(old&&old.updated!==stamp){
   failure('عُدّل الفحص في نافذة أخرى. صدّر نتائج هذه النافذة قبل فتح سجل آخر.');dirty=true;return false;
  }
  j.updated=Math.max(stamp+1,Date.now());dirty=true;
  localStorage.setItem(slot+j.id,JSON.stringify(j));stamp=j.updated;
  localStorage.setItem(active,JSON.stringify(j.id));
  $('saveState').textContent='محفوظ محليًا';dirty=false;failure('');return true;
 }catch{
  $('saveState').textContent='لم يُحفظ';failure('تعذّر الحفظ المحلي. صدّر التقرير قبل إغلاق النافذة أو تغيير الفحص.');return false;
 }
}
function existing(){return !!getJob(j.id)}
function switchJob(next,section){
 if(dirty&&!confirm('توجد تغييرات لم تُحفظ. هل تريد مغادرة الفحص؟'))return false;
 stopCapture();j=next;stamp=j.updated;dirty=false;point=0;face='A';pin=19;zoom=1;filter='all';photoZoom=true;
 try{localStorage.setItem(active,JSON.stringify(j.id))}catch{}
 setup();if(section&&location.hash!=='#'+section)location.hash=section;else render();
 return true;
}
function setup(){
 $('number').textContent='GY / '+j.id;
 $('model').innerHTML=opts(Object.fromEntries(models.map(m=>[m.id,m.name])),j.model);
 $('variantBox').hidden=!!modelFor(j).readings;
 $('variant').value=j.variant;
 $('issue').innerHTML=opts(symptoms,j.issue);$('ticket').value=j.ticket;
 $('saveState').textContent=existing()?'محفوظ محليًا':'فحص جديد';
 failure('');
}
$('newCase').onclick=()=>{
 if(!validJob(j)&&!confirm('الفحص يحتوي قراءات غير مكتملة. سيبقى في السجل. فتح فحص جديد؟'))return;
 switchJob(makeJob(serial(),j.model),'board');
};
$('model').onchange=()=>{
 const next=$('model').value;
 if(existing()&&!confirm('سيبقى فحص الجهاز الحالي في السجل. هل تريد فتح فحص مستقل للموديل الجديد؟')){$('model').value=j.model;return}
 if(!switchJob(makeJob(serial(),next),tab==='board'&&next!=='edm-010'?'hdmi':tab))$('model').value=j.model;
};
$('variant').onchange=()=>{
 const v=clean($('variant').value,24);
 if(j.variant===v)return;
 if(j.variant&&(j.verified||j.marked.length||j.before.some(Boolean)||j.after.some(Boolean)||j.volts.flat().some(Boolean)||j.markers.length||Object.keys(j.photoNames).length)){
  if(!confirm('هل تريد بدء فحص مستقل للوحة الجديدة؟ يبقى الفحص السابق في السجل.')){$('variant').value=j.variant;return}
  const draft=makeJob(serial(),j.model);draft.variant=v;if(!switchJob(draft))return;
 }
 j.variant=v;j.verified=false;j.custom=null;write();render();
};
$('issue').onchange=()=>{j.issue=$('issue').value;write();if(['report','power','history'].includes(tab))render()};
$('ticket').oninput=()=>{j.ticket=$('ticket').value;write();if(tab==='report')report()};
function render(){
 stopCapture();renderNo++;
 tab=Object.hasOwn(panels,location.hash.slice(1))?location.hash.slice(1):'board';
 $('tabs').innerHTML=Object.entries(panels).map(([k,v],i)=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}><small dir="ltr">0${i+1}</small>${v}</a>`).join('');
 $('tabs').querySelector('[aria-current]').scrollIntoView({block:'nearest',inline:'nearest'});
 document.title=panels[tab]+' • GameYard';
 stage.innerHTML='';
 ({board,hdmi,power,library:directory,history,report,capture:()=>openCapture({j,write,flash,stage,esc,serial})})[tab]();
}
function change(){render();window.scrollTo(0,0)}
const tag=(txt,cls='')=>`<span dir="auto" class="tag ${cls}">${esc(txt)}</span>`;
const head=(title,en,action='')=>`<div class="split heading2"><div><div class="eyebrow" dir="ltr">${en}</div><h2>${title}</h2></div>${action}</div>`;
function download(filename,body,type){
 const a=document.createElement('a'),href=URL.createObjectURL(new Blob([body],{type}));a.href=href;a.download='GameYard-'+j.id+'-'+filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),45000)
}
function board(){
 if(j.model!=='edm-010'){
  stage.innerHTML=`<article class="box">${head('خريطة اللوحة','BOARD LIBRARY',tag(modelName(j)))}
   <p>تتوفر حاليًا صور الوجهين للوحة PS5 EDM-010. اختر هذا الإصدار في فحص مستقل لاستعراضها. يمكنك توثيق لوحتك الحالية محليًا وتحديد مواقع القطع عليها.</p>
   <div class="row"><a class="btn green" href="#capture">تحميل صورة اللوحة وتحديد النقاط</a><a class="btn" href="#hdmi">نقاط HDMI</a><a class="btn" href="#library">مكتبة المراجع</a>${refLink('openboardview','عارض ملفات BRD')}</div></article>`;return;
 }
 stage.innerHTML=`<div class="boardgrid"><article class="box imagebox">
 <div class="split boardtools"><div class="row"><button id="aSide" dir="ltr">A</button><button id="bSide" dir="ltr">B</button><span class="mono">EDM-010</span></div>
 <div class="row" dir="ltr"><button aria-label="تصغير" id="minus">−</button><button id="fit">100%</button><button aria-label="تكبير" id="plus">+</button><button id="hidepoints" title="إظهار العلامات أو إخفاؤها">العلامات</button></div></div>
 <div id="scope" dir="ltr"><div id="plane"><img draggable="false" id="boardPhoto" alt="صورة مرجعية للوحة EDM-010"><div id="pins"></div></div></div>
 <p id="photoFail" class="warn" hidden>تعذر عرض الصورة. راجع اتصال الإنترنت وأعد تحميل الصفحة.</p>
 <div class="split caption2"><small>اسحب لتحريك الصورة بعد التكبير. العلامات تحدد مناطق القطع فقط.</small>${link('https://commons.wikimedia.org/wiki/File:Sony@Motherboard@Side_A@EDM-010_(50980097732).jpg','FritzchensFritz · CC0')}</div>
 </article>
 <div class="side"><article class="box">${head('دليل مكوّنات اللوحة','PS5 / BOARD MAP',tag(marks.length+' موضعًا'))}
 <input type="search" id="partsearch" placeholder="ابحث برمز القطعة أو وظيفتها" aria-label="بحث في وجهي اللوحة">
 <div id="pointList"></div><div id="part"></div></article>
 <article class="box compact"><h3>المخطط الكهربائي</h3><p>يفتح رابط IronMod صفحة عارض ويندوز المستقل لتتبّع التوصيلات على EDM-010. صور اللوحة أعلاه لا تعرض الطبقات الداخلية.</p>
 <div class="row">${refLink('iron','IronMod View')}${link('https://www.ifixit.com/Teardown/PlayStation%2B5%2BTeardown/138280','تعريف الشرائح')}</div></article></div></div>`;
 const view=$('scope'),plane=$('plane');
 const photoFailure=$('photoFail');
 $('boardPhoto').onerror=()=>{photoFailure.hidden=false};
 $('boardPhoto').onload=()=>{photoFailure.hidden=true};
 function list(){
  let q=normalize($('partsearch').value);
  $('pointList').innerHTML=marks.map(([side,x,y,code,title],i)=>!q||normalize(code+title).includes(q)?`<button data-point="${i}" class="${i===point?'chosen':''}"><bdi dir="ltr">${code}</bdi><span>${title}</span><small>${side}</small></button>`:'').join('')||'<p>لا تطابق. جرّب HDMI أو F7002.</p>';
 }
 function center(){
  const m=marks[point];if(!m)return;
  view.scrollTo({left:m[1]*plane.offsetWidth/100-view.clientWidth/2,top:m[2]*plane.offsetHeight/100-view.clientHeight/2});
 }
 function paint(move=false){
  const [side,x,y,code,title,desc,to]=marks[point];
  $('aSide').className=face==='A'?'chosen':'';$('bSide').className=face==='B'?'chosen':'';
  plane.style.width=(zoom*100)+'%';$('fit').textContent=(zoom*100)+'%';
  if($('boardPhoto').getAttribute('src')!==faceURL[face])$('boardPhoto').src=faceURL[face];
  $('pins').innerHTML=marks.map(([s,l,t,c,n],i)=>s===face?`<button class="spot ${i===point?'picked':''}" title="${c} · ${n}" data-point="${i}" style="left:${l}%;top:${t}%" aria-label="${c}">${i+1}</button>`:'').join('');
  $('part').innerHTML=`<div class="split"><bdi class="mono">${code}</bdi>${tag('الوجه '+side)}</div><h3>${title}</h3><p>${desc}</p><div class="row"><button id="focuspart" class="btn">تكبير الموضع</button>${to?`<a class="btn green" href="#${to}">${to==='hdmi'?'فحص HDMI':'قسم الطاقة'}</a>`:''}</div>`;
  $('focuspart').onclick=()=>{zoom=4;paint(true)};list();
  if(move)requestAnimationFrame(()=>{if(view.isConnected)center()});
  if(!$('partsearch').value && $('pointList').querySelector('.chosen')){const sel=$('pointList').querySelector('.chosen');$('pointList').scrollTop+=sel.getBoundingClientRect().top-$('pointList').getBoundingClientRect().top-40}
 }
 $('partsearch').oninput=list;
 $('partsearch').onkeydown=e=>{if(e.key==='Enter')$('pointList').querySelector('button')?.click()};
 const pick=e=>{
  const b=e.target.closest('[data-point]');if(!b)return;
  point=Number(b.dataset.point);face=marks[point][0];
  if($('pointList').contains(b))zoom=Math.max(zoom,2);
  $('pins').hidden=false;paint(true);
 };
 $('pins').onclick=pick;$('pointList').onclick=pick;
 $('aSide').onclick=$('bSide').onclick=e=>{face=e.target.textContent;point=marks.findIndex(m=>m[0]===face);zoom=1;$('partsearch').value='';paint(true)};
 $('hidepoints').onclick=()=>{$('pins').hidden=!$('pins').hidden};
 $('plus').onclick=()=>{zoom=Math.min(6,zoom+.5);paint(true)};
 $('minus').onclick=()=>{zoom=Math.max(1,zoom-.5);paint(true)};
 $('fit').onclick=()=>{zoom=1;paint(true)};
 let pan;
 view.onpointerdown=e=>{if(e.target.closest('button')||e.pointerType==='touch')return;pan=[e.clientX,e.clientY,view.scrollLeft,view.scrollTop];view.setPointerCapture(e.pointerId)};
 view.onpointermove=e=>{if(pan){view.scrollLeft=pan[2]+pan[0]-e.clientX;view.scrollTop=pan[3]+pan[1]-e.clientY}};
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=()=>{pan=null};
 paint(true);
}

function hdmi(){
 const m=modelFor(j),photo=j.model==='edm-010',vals=m.readings||[],sampleKey=bank+keyFor(j);
 const sample=read(sampleKey),canStore=m.readings||j.variant.trim();
 const desc=photo?'المرجع من لوحة PS5 Digital لجيل الإطلاق. طابق رقم EDM-010 المطبوع.':j.model==='cfi-1216a'?'هذا مرجع لموديل الجهاز CFI-1216A. رقم CFI وحده لا يحدد كل تفاصيل إصدار اللوحة.':j.model==='corona'?'الإصدار الفرعي للوحة Corona غير محدد في المصدر.':m.readings?'طابق الموديل وإصدار اللوحة قبل المقارنة.':'لا توجد قراءات مدمجة لهذا الموديل. اكتب رقم اللوحة لتسجيل مرجع محل من جهاز سليم مطابق.';
 stage.innerHTML=`<article class="box config">
 <div class="split"><div><div class="eyebrow">HDMI • TYPE A / 19</div><h2>مقارنة نقاط HDMI</h2></div><div class="row">${tag(modelName(j))}<button class="btn" id="csv">تصدير CSV ↓</button></div></div>
 <div class="row tools">
 <label>جهاز القياس<input id="meter" maxlength="34" dir="auto" placeholder="موديل الملتيميتر" value="${esc(j.meter)}"></label>
 <label>مرجع المقارنة<select id="known">${opts({source:m.readings?'المرجع المجتمعي':'دون مرجع',...((sample||j.custom)?{bank:'لوحة المحل السليمة'}:{})},j.custom?'bank':'source')}</select></label>
 <label>هامش تنبيه يدوي<select id="tol" dir="ltr">${opts({'0.01':'± 0.01 V','0.025':'± 0.025 V','0.05':'± 0.05 V','0.1':'± 0.10 V'},j.tol)}</select></label>
 <label class="verify"><input type="checkbox" id="verified" ${j.verified?'checked':''} ${canStore?'':'disabled'}>طابقت الجهاز واتجاه المجسّات</label>
 </div>
 <p class="brief">${desc} ${m.readings?link(origin.replace('/tree/','/blob/')+m.origin,'مصدر القراءات · '+m.confirmed+' عينة'):''} ${j.custom?' · '+esc(sourceFor(j)):''}</p>
 <div class="caution">للفني المؤهل فقط. تُسجّل قراءات الدايود بعد عزل الطاقة والتأكد من زوال الشحنة طبقًا لدليل العداد. الأحمر على الأرضي والأسود على النقطة. أدخل هبوط الجهد بالفولت أو OL، واترك غير المقاس فارغًا.</div>
 </article>
 <div class="benchgrid"><article class="box pinsBox">
 <div class="split"><h3>${photo?'مواضع اللحام · الوجه العلوي':'ترقيم نقاط اللحام'}</h3>${photo?'<button id="togglePhoto" class="lite">عرض المنفذ بالكامل</button>':tag('رسم توضيحي')}</div>
 ${photo?`<div id="connector"><div id="hdmiPhoto" dir="ltr"><img src="hdmi-edm010.webp" alt="مواضع اللحام من 19 يسارًا إلى 1 يمينًا على لوحة EDM-010">
 ${pins.map((p,i)=>`<button class="padSpot" style="left:${(805.6-i*(805.6-338.1)/18)*100/1120}%;top:${(589.2+i*.5/18)*100/842}%" data-pick="${i+1}" aria-label="نقطة ${i+1}"></button>`).join('')}</div></div>`:'<p>هذا ترتيب رقمي لمرجع HDMI A. راجع اتجاه لوحتك قبل تحديد النقطة الفعلية.</p>'}
 <div class="pinScroll"><div class="pinstrip" dir="ltr">${pins.map((p,i)=>`<button data-pick="${19-i}" aria-label="${19-i} ${pins[18-i]}"><i></i><span>${19-i}</span></button>`).join('')}</div></div>
 <div class="pinDetails" id="pinDetails"></div>
 ${signalMap()}
 <small>ترقيم نقاط اللحام هنا يختلف عن النظر داخل مقبس الكابل. ${photo?'الصورة والقراءات من koznov ومساهميه · CC BY-SA 4.0.':''}</small>
 </article>
 <article class="box resultsBox"><div class="split"><h3>قبل الإصلاح وبعده</h3><a class="external" href="#report">عرض التقرير ←</a></div>
 <div id="summary"></div><small id="refNotice"></small>
 <details><summary>حفظ مرجع خاص بالمحل</summary><p>سجّل نقاط لوحة سليمة ومطابقة في عمود «قبل» بفحص مستقل، واكتب نوع العداد وأكّد المطابقة. يتوفر مرجع محلي واحد لكل إصدار.</p>
 <div class="row"><button class="btn" id="saveSample">حفظ القراءات الـ19</button>${sample?'<button class="btn" id="forgetSample">حذف المرجع المحلي</button>':''}</div></details>
 </article></div>
 <article class="box measurements">
 <div class="split"><h3>جدول القياس · V</h3><div class="row"><label class="inline">عرض<select id="filter">${opts({all:'جميع النقاط',review:'الاختلافات',marked:'علامات الفني',missing:'قبل الإصلاح غير مكتمل'},filter)}</select></label><button class="lite" id="goPin">الانتقال إلى النقطة</button></div></div>
 <small>اضغط Enter للانتقال إلى القراءة التالية. النجمة تحفظ علامة للفحص البصري. الهامش للتنبيه ولا يمثّل مواصفات المصنع.</small>
 <div class="tableWrap"><table id="readings"><thead><tr><th>النقطة</th><th>الخط</th><th>المرجع</th><th>قبل</th><th>الفرق</th><th>بعد</th><th>الفرق</th><th>ملاحظة المقارنة</th></tr></thead><tbody>
 ${pins.map((p,i)=>`<tr id="row${i+1}"><td><button class="star" data-mark="${i+1}" aria-label="علامة ${i+1}">☆</button><button data-pick="${i+1}" class="pinNo">${i+1}</button></td><td class="mono">${p}</td><td dir="ltr" id="ref${i}"></td>${['before','after'].map(k=>`<td><input dir="ltr" autocomplete="off" maxlength="8" data-phase="${k}" data-i="${i}" id="${k}${i}" aria-label="${k==='before'?'قبل':'بعد'} ${i+1}" placeholder="V / OL" value="${esc(j[k][i])}"></td><td dir="ltr" id="delta${k}${i}"></td>`).join('')}<td id="status${i}"></td></tr>`).join('')}
 </tbody></table></div><p id="noRows" hidden>لا توجد نقاط مطابقة لهذا المرشّح.</p>
 <p class="brief">المرجع قياسات مجتمعية قد تختلف باختلاف العداد واللوحة. ${j.model==='2016a'?'سُجّلت على النقطة 18 قراءة OL أيضًا في عينتين من ثلاث. تحقّق بشكل مستقل.':''} ${link('REPAIR-NOTICES.txt','المصادر والترخيص')}</p></article>`;
 const focusPin=()=>{filter='all';$('filter').value=filter;paint();const i=pin-1;$(j.before[i]?'after'+i:'before'+i).focus()};
 function paint(){
  const ref=refFor(j),available=j.custom?.values||vals,g=groups.find(t=>t.list.includes(pin));
  if(photo){
   $('connector').classList.toggle('full',!photoZoom);$('togglePhoto').textContent=photoZoom?'عرض المنفذ بالكامل':'تكبير نقاط اللحام';
  }
  let visible=0;
  pins.forEach((p,i)=>{
   const num=i+1,marked=j.marked.includes(num),row=$('row'+num);
   let phaseStates=[];
   for(const phase of ['before','after']){
    const input=$(phase+i),v=j[phase][i],s=compare(v,ref[i],j.tol);
    phaseStates.push(s);input.className=s;input.setAttribute('aria-invalid',String(s==='bad'));
    $('delta'+phase+i).textContent=delta(v,ref[i]);$('delta'+phase+i).className='mono '+s;
   }
   const s=phaseStates[1]!=='empty'?phaseStates[1]:phaseStates[0];
   const state=phaseStates.includes('bad')?'bad':s;
   $('status'+i).innerHTML=tag(states[state],state);
   $('ref'+i).textContent=available[i]??'—';
   const star=row.querySelector('.star');star.textContent=marked?'★':'☆';star.setAttribute('aria-pressed',marked);
   row.classList.toggle('picked',pin===num);
   row.hidden=filter==='review'?!phaseStates.some(x=>['review','bad'].includes(x)):filter==='marked'?!marked:filter==='missing'?!['empty','bad'].includes(phaseStates[0]):false;
   if(!row.hidden)visible++;
   for(const b of all('.pinsBox [data-pick="'+num+'"]')){
    b.dataset.state=state;b.classList.toggle('picked',num===pin);b.classList.toggle('marked',marked);
    b.title=num+' · '+p+' · '+(available[i]??'—')+' · '+states[state];
   }
  });
  $('noRows').hidden=visible!==0;
  $('pinDetails').innerHTML=`<div class="split"><b class="mono">PIN ${pin} &nbsp; / &nbsp; ${pins[pin-1]}</b><bdi class="mono">${available[pin-1]!=null?(available[pin-1]==='OL'?'OL':available[pin-1]+' V'):'—'}</bdi></div>
  <h3>${g.label}</h3><p>${g.hint}</p><div class="row"><button id="measurePin" class="btn green">إدخال قراءة ${pin}</button><button class="lite" data-mark="${pin}">${j.marked.includes(pin)?'إزالة العلامة':'☆ وضع علامة'}</button></div>`;
  $('measurePin').onclick=focusPin;
  $('summary').innerHTML=['before','after'].map(phase=>{
   const z=totals(j,phase);
   return `<div class="stat"><div class="split"><b>${phase==='before'?'قبل':'بعد'}</b><bdi dir="ltr" class="mono">${z.measured} / 19</bdi></div>
    <div class="track"><i style="width:${100*z.near/19}%"></i><i style="width:${100*z.review/19}%"></i><i style="width:${100*z.record/19}%"></i></div>
    <div class="row">${z.record?tag(z.record+' مسجّلة'):tag(z.near+' ضمن الهامش','near')+tag(z.review+' للمراجعة','review')}${z.bad?tag(z.bad+' غير صالحة','bad'):''}</div>
    ${z.flags.length?`<small>راجع النقاط <bdi>${z.flags.join('، ')}</bdi></small>`:''}</div>`
  }).join('');
  $('refNotice').textContent=!j.verified?'يمكنك الاطلاع على القيم. فعّل المطابقة بعد التحقق من اللوحة لتبدأ المقارنة.':ref.length?'هامش الفولت للقيم الموجبة فقط. الصفر وOL حالتان مستقلتان. الحالة المعروضة تخص آخر قراءة مدخلة لكل نقطة.':'تسجيل دون مقارنة حتى تضيف مرجعًا مناسبًا.';
 }
 $('meter').oninput=e=>{j.meter=e.target.value;write()};
 $('verified').onchange=e=>{j.verified=e.target.checked;write();paint()};
 $('known').onchange=e=>{j.custom=e.target.value==='bank'?sample:null;j.verified=false;write();hdmi()};
 $('tol').onchange=e=>{j.tol=e.target.value;write();paint()};
 $('filter').onchange=e=>{filter=e.target.value;paint()};
 $('goPin').onclick=focusPin;
 if(photo)$('togglePhoto').onclick=()=>{photoZoom=!photoZoom;paint()};
 for(const container of all('.pinsBox,.measurements'))container.addEventListener('click',e=>{
  const b=e.target.closest('[data-pick],[data-mark]');if(!b)return;
  if(b.dataset.pick){pin=+b.dataset.pick;paint()}
  if(b.dataset.mark){const n=+b.dataset.mark;j.marked=j.marked.includes(n)?j.marked.filter(v=>v!==n):[...j.marked,n];write();paint()}
 });
 $('readings').oninput=e=>{
  const {phase,i}=e.target.dataset;if(!phase)return;
  j[phase][i]=e.target.value.trim().toUpperCase();pin=+i+1;write();paint();
 };
 $('readings').onkeydown=e=>{
  const {phase,i}=e.target.dataset;if(!phase||e.key!=='Enter')return;
  e.preventDefault();let n=+i+(e.shiftKey?-1:1);
  while(n>=0&&n<19&&$('row'+(n+1)).hidden)n+=e.shiftKey?-1:1;
  if($(phase+n)){$(phase+n).focus();$(phase+n).select()}
 };
 $('saveSample').onclick=()=>{
  if(!canStore||!j.verified||!j.meter.trim()||totals(j,'before').measured!==19)return flash('راجع الموديل، اسم العداد، المطابقة واكتمال جميع قراءات «قبل».');
  if(!confirm('هل هذه قراءات لوحة سليمة مؤكدة؟ سيحل هذا المرجع محل أي مرجع محلي لنفس الموديل.'))return;
  try{localStorage.setItem(sampleKey,JSON.stringify({meter:clean(j.meter),values:[...j.before],from:j.id}));flash('حُفظ المرجع للأجهزة المطابقة. اختره من قائمة المقارنة.');hdmi()}catch{flash('تعذّر حفظ المرجع.')}
 };
 if($('forgetSample'))$('forgetSample').onclick=()=>{if(confirm('حذف مرجع المحل لهذا الموديل؟ تبقى النسخ المستخدمة في تقارير سابقة.')){localStorage.removeItem(sampleKey);j.custom=null;j.verified=false;write();hdmi()}};
 $('csv').onclick=()=>validJob(j)?download('HDMI.csv',pinCSV(j),'text/csv;charset=utf-8'):flash('صحّح القيم غير الصالحة في فحص HDMI أو الطاقة أولًا.');
 paint();
}


function power(){
 const dc=j.model==='edm-010';
 stage.innerHTML=`<div class="triage"><article class="box">
 ${head('مسار الفحص','DIAGNOSTICS',tag(symptoms[j.issue]))}
 ${sony(j)?`<label class="inline">حالة مؤشر PS<select id="light">${opts(lightStates,j.light)}</select></label>`:''}
 <div id="advice" role="status"></div>
 <div class="row">${ps5(j)?link('https://www.playstation.com/ar-sa/support/hardware/ps5-power-issues/','دليل الطاقة')+refLink('psguide','دليل الصورة'):''}${sony(j)?link('https://www.playstation.com/ar-sa/support/hardware/ps5-ps4-power-indicator-lights/','معاني المؤشرات')+refLink('pscode','رموز الخطأ'):''}<a class="external" href="#hdmi">نقاط HDMI ←</a></div>
 <div class="caution">لا تفتح مزوّد الطاقة ولا تعمل على جهد الشبكة. أوقف الاستخدام عند وجود بلل أو شرر أو تلف في سلك الكهرباء. اتبع تعليمات الشركة قبل أي فك.</div>
 </article>
 <article class="box"><div class="split"><h3>نتائج الفحص اليدوي</h3><span dir="ltr" id="progress"></span></div>
 ${checksFor(j).map(([id,title,hint])=>`<div class="testline"><label for="ck-${id}">${title}<small>${hint}</small></label><select id="ck-${id}" data-check="${id}">${opts(grades,j.checks[id]||0)}</select></div>`).join('')}
 </article></div>
 ${dc?`<article class="box">
 ${head('سجل خطوط الطاقة','EDM-010 / DC',refLink('power','مرجع فني من مورّد قطع'))}
 <p>القيم أدناه أسماء ومؤشرات تقريبية للخطوط من مرجع مجتمعي. راجع تفاصيل اللوحة قبل التفسير. هذا القسم لتسجيل قياسات DC أجراها فني مؤهل على الجانب منخفض الجهد، ولا يحدّد نقاط التوصيل.</p>
 <div class="railStrip" dir="ltr">${rails.map(([r,t],i)=>`<button data-rail="${i}"><b>${r}</b><small dir="rtl">${t}</small></button>`).join('')}</div>
 <label class="verify"><input id="dcOK" type="checkbox" ${j.dcConfirm?'checked':''}>طابقت إصدار اللوحة وحالة التشغيل مع مرجعي لعرض الفروق</label>
 <div class="tableWrap"><table class="railTable"><thead><tr><th>الخط</th><th>حالة التسجيل</th><th>اسمي V</th><th>قبل V</th><th>فرق V</th><th>بعد V</th><th>فرق V</th></tr></thead><tbody>
 ${rails.map(([r,t,ref],i)=>`<tr><td class="mono" dir="ltr">${r}</td><td>${t}</td><td>${ref}</td>${[0,1].map(k=>`<td><input id="dc${i}${k}" data-dc="${i}" data-n="${k}" maxlength="8" inputmode="decimal" dir="ltr" aria-label="${r} ${t} ${k?'بعد':'قبل'}" value="${esc(j.volts[i][k])}" placeholder="—"></td><td dir="ltr" class="mono" id="d${i}${k}"></td>`).join('')}</tr>`).join('')}
 </tbody></table></div>
 <small>الفرق يساوي القراءة ناقص القيمة الاسمية. يختلف جهد خط 1.1 فولت باختلاف مرحلة التشغيل. غياب قراءة يختلف عن قياس صفر فولت.</small><p id="dcSummary"></p>
 </article>`:`<article class="box"><h3>الطاقة في هذا الموديل</h3><p>قراءات الطاقة الاسمية المدمجة مخصّصة للوحة EDM-010. وثّق قياسات الموديل الحالي في ملاحظات التقرير بالرجوع إلى دليله.</p><a class="external" href="#library">مكتبة المراجع ←</a></article>`}`;
 function update(){
  $('advice').textContent=advice(j);
  $('progress').textContent=Object.values(j.checks).filter(v=>v>0).length+' / 8';
  all('[data-check]').forEach(el=>el.dataset.grade=el.value);
  if(!dc)return;
  let bad=0,count=0,zero=[];
  j.volts.forEach((row,i)=>row.forEach((v,k)=>{
   const x=parseValue(v,60,false);
   if(Number.isNaN(x))bad++;
   if(Number.isFinite(x))count++;
   if(x===0&&rails[i][2]>0&&j.dcConfirm)zero.push(rails[i][0]+' '+(k?'بعد':'قبل'));
   $('dc'+i+k).className=Number.isNaN(x)?'bad':'';
   $('d'+i+k).textContent=j.dcConfirm?delta(v,rails[i][2],true):'—';
  }));
  $('dcSummary').textContent=bad?'راجع القيم. أدخل رقمًا موجبًا أو صفرًا بالفولت.':count+' قراءة مسجلة'+(zero.length?' · راجع ظروف قياس الصفر على '+zero.join('، '):'');
 }
 if(sony(j))$('light').onchange=e=>{j.light=e.target.value;write();update()};
 all('[data-check]').forEach(el=>el.onchange=()=>{j.checks[el.dataset.check]=+el.value;write();update()});
 if(dc){
  $('dcOK').onchange=e=>{j.dcConfirm=e.target.checked;write();update()};
  all('[data-rail]').forEach(el=>el.onclick=()=>$('dc'+el.dataset.rail+'0').focus());
  all('[data-dc]').forEach(el=>el.oninput=()=>{j.volts[el.dataset.dc][el.dataset.n]=el.value.trim();write();update()});
 }
 update();
}
let searchText='',section='',kind='';
function directory(){
 const cats=Object.fromEntries(library.map((s,i)=>[i,s.title]));
 stage.innerHTML=`<article class="box catalog">${head('مكتبة مراجع الصيانة','FIELD GUIDE / 36',tag('بحث محلي · الروابط تتطلب الإنترنت'))}
 <div class="row tools"><label>بحث بالموديل أو العطل<input type="search" placeholder="EDM-010، يد، شاشة سوداء" id="search" value="${esc(searchText)}"></label>
 <label>القسم<select id="sect"><option value="">كل الأقسام</option>${opts(cats,section)}</select></label>
 <label>نوع المرجع<select id="kind">${opts({'':'كل الأنواع',...Object.fromEntries(pool.map(a=>[a.group,a.group]))},kind)}</select></label>
 <button class="btn" id="clearSearch">إظهار الكل</button><b id="totalRefs"></b></div>
 <div id="directory"></div></article>`;
 const extras={DSedge:'انحراف drift',diode:'ملتيميتر دايود diode',psguide:'مافيش صورة no signal',xother:'مافيش صورة',ngswt:'ما يشحنش',power:'ما يشتغلش'};
 function results(){
  const terms=searchText.split(/\s+/).map(normalize);
  const items=pool.filter(a=>{
   const hay=normalize([a.model,a.group,a.src,a.name,a.help,a.tags,extras[a.key],a.tags.includes('Xbox')?'اكس بوكس':''].join(' '));
   return (section===''||section===String(a.section))&&(!kind||a.group===kind)&&terms.every(t=>hay.includes(t));
  });
  $('totalRefs').textContent=items.length+' / 36';
  $('directory').innerHTML=items.map(a=>`<a href="${esc(a.url)}" rel="noopener noreferrer" target="_blank"><div class="split">${tag(a.group)}<bdi class="mono">${esc(a.model)}</bdi></div><h3>${esc(a.name)}</h3><p>${esc(a.help)}</p><span class="external" dir="ltr">↗ ${esc(a.src)}</span></a>`).join('')||'<p>جرّب رقم الموديل أو اختر كل الأقسام.</p>';
 }
 $('search').oninput=e=>{searchText=e.target.value;results()};
 $('sect').onchange=e=>{section=e.target.value;results()};
 $('kind').onchange=e=>{kind=e.target.value;results()};
 $('clearSearch').onclick=()=>{searchText=section=kind='';directory()};
 results();
}
const date=t=>new Date(t).toLocaleString('ar-LY-u-nu-latn',{dateStyle:'short',timeStyle:'short'});
function history(){
 let jobs=[];
 try{jobs=Object.keys(localStorage).filter(k=>k.startsWith(slot)).map(k=>getJob(k.slice(slot.length))).filter(Boolean).sort((a,b)=>b.updated-a.updated)}catch{failure('فتح السجل المحلي غير متاح.')}
 stage.innerHTML=`<article class="box">${head('سجل فحوص الورشة','LOCAL HISTORY',tag(jobs.length+' فحص'))}
 <p>يُحفظ كل فحص تلقائيًا عند التعديل داخل هذا المتصفح فقط. تجنّب بيانات العملاء في السجل، خاصة على جهاز مشترك. صدّر التقرير قبل حذف بيانات المتصفح. توثيق طلب المحل في السجل الخاص يتم باستيراد JSON يدويًا.</p>
 <input id="searchJobs" type="search" aria-label="تصفية الفحوص" placeholder="ابحث بالرقم أو الموديل أو الإصلاح">
 <div id="jobList"></div></article>`;
 function list(){
  const terms=$('searchJobs').value.split(/\s+/).map(normalize);
  $('jobList').innerHTML=jobs.filter(a=>terms.every(t=>normalize([a.id,a.ticket,modelName(a),a.notes,a.fix,symptoms[a.issue]].join(' ')).includes(t))).map(a=>`<article class="caseRow">
  <div><div class="row"><bdi>${esc(modelName(a))}</bdi>${tag(a.ticket||a.id)}${a.id===j.id?tag('الحالي','near'):''}</div>
  <small>${date(a.updated)} · ${esc(symptoms[a.issue])} · ${totals(a,'before').measured} قبل / ${totals(a,'after').measured} بعد</small><p>${esc(a.fix||a.notes)}</p></div>
  <div class="row"><button class="btn" data-open="${esc(a.id)}">فتح الفحص</button><button class="lite" data-delete="${esc(a.id)}">حذف</button></div></article>`).join('')||'<p>لا توجد فحوص مطابقة. افتح فحصًا وسجّل أول نتيجة.</p>';
 }
 $('searchJobs').oninput=list;
 $('jobList').onclick=async e=>{
  const el=e.target.closest('button');if(!el)return;
  const id=el.dataset.open||el.dataset.delete;
  if(el.dataset.open){const v=getJob(id);if(v)switchJob(v,'report');else history();return}
  if(!confirm('هل تريد حذف هذا الفحص وصوره المحلية؟ لا يمكن التراجع عن الحذف.'))return;
  try{
   await removePhotos(id);localStorage.removeItem(slot+id);
   if(id===j.id){dirty=false;switchJob(makeJob(serial()),'history')}else history();
  }catch{flash('تعذر حذف الفحص بالكامل.')}
 };
 list();
}
function report(){
 const current=++renderNo;
 const htmlRows=(rows)=>rows.map(([name,value])=>`<div class="entry"><b>${esc(name)}</b><span dir="auto">${esc(value)}</span></div>`).join('');
 const ok=validJob(j),r=ok?serviceReport(j):null;
 stage.innerHTML=`<article class="box">
 ${head('تقرير فحص اللوحة','GY / '+j.id,`<div class="row"><button class="btn green" id="jsonOut">تصدير JSON للمحل ↓</button><button class="btn" id="print">طباعة / PDF</button></div>`)}
 <p>${esc(modelName(j))} · ${esc(symptoms[j.issue])} · ${esc(j.ticket||j.id)}</p>
 <div class="fields"><label>ملاحظات الفني<textarea id="notes" maxlength="420" placeholder="اكتب نتيجة الفحص دون بيانات شخصية">${esc(j.notes)}</textarea></label>
 <label>الإجراء ونتيجة إعادة الاختبار<textarea id="fix" maxlength="230" placeholder="دوّن ما تم إصلاحه والنتيجة الفعلية">${esc(j.fix)}</textarea></label></div>
 <p>يقدر فني المحل يستورد ملف JSON من داخل طلب الصيانة في لوحة المحل الخاصة. لا تُرسل البيانات تلقائيًا. الصور تظهر في الطباعة فقط.</p>
 ${!ok?'<div class="caution">صحّح القراءات غير الصالحة في HDMI أو الطاقة قبل التصدير.</div>':''}</article>
 <article class="box" id="paper">
 <div class="split"><h2 dir="ltr">GAMEYARD / REPAIR LAB</h2><bdi class="mono">${esc(j.id)}</bdi></div>
 <p>${esc(modelName(j))} · ${esc(symptoms[j.issue])} · <span id="time">${date(j.updated)}</span></p>
 <p id="printNotes"></p><p id="printFix"></p>
 <div class="fields"><div><h3>فحوص الفني</h3>${htmlRows(checksFor(j).map(([key,name])=>[name,grades[j.checks[key]||0]]))}</div>
 <div><h3>القياسات والمقارنة</h3>${r?htmlRows(r.metrics.filter(([k])=>k!=='الإجراء')):'توجد قراءة غير صالحة.'}</div></div>
 <div class="fields" id="prints"></div>
 <p>النتائج تخص ما سجّله الفني يدويًا. راجع الفروق مع لوحة سليمة مطابقة. قيم المرجع المجتمعي مأخوذة من Console Diode Readings بترخيص CC BY-SA 4.0.</p>
 </article>`;
 function update(){ $('printNotes').textContent=j.notes?'ملاحظات الفني • '+j.notes:'';$('printFix').textContent=j.fix?'نتيجة الإجراء • '+j.fix:'';$('time').textContent=date(j.updated)}
 for(const key of ['notes','fix'])$(key).oninput=e=>{j[key]=e.target.value;write();update()};
 update();
 $('jsonOut').disabled=$('print').disabled=!ok;
 $('jsonOut').onclick=()=>{
  if(!j.notes.trim()&&!j.fix.trim()&&!j.before.some(Boolean)&&!j.after.some(Boolean)&&!j.volts.flat().some(Boolean)&&!Object.values(j.checks).some(Boolean)&&!j.marked.length&&!j.markers.length&&j.light==='na')return flash('سجّل نتيجة أو ملاحظة قبل تصدير الفحص.');
  download('Service.json',JSON.stringify(serviceReport(j),null,2),'application/json');
 };
 $('print').onclick=async()=>{await Promise.all(all('#prints img').map(i=>i.decode().catch(()=>{})));window.print()};
 if(Object.keys(j.photoNames).length){
  $('print').disabled=true;
  Promise.all(['before','after'].map(k=>loadPhoto(j.id,k))).then(imgs=>{
   if(renderNo!==current)return;
   $('prints').innerHTML=imgs.map((img,i)=>img?`<div class="printPic"><b>${i?'بعد':'قبل'}</b><div class="imgPlane" dir="ltr"><img src="${img}" alt="صورة الفحص">${j.markers.map((m,n)=>m.side===(i?'after':'before')?`<span class="spot" style="left:${m.x}%;top:${m.y}%">${n+1}</span>`:'').join('')}</div></div>`:'').join('');
  }).catch(()=>flash('تعذر تحميل صور التقرير.')).finally(()=>{if(renderNo===current)$('print').disabled=!ok});
 }
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',change);
window.addEventListener('pagehide',stopCapture);
setup();render();


function signalMap(){
 // Contact groups, viewed as a signal diagram. Lines show group membership, not PCB net routing.
 const lanes=[
  ['TMDS · D2',[1,3]],['TMDS · D1',[4,6]],['TMDS · D0',[7,9]],['TMDS · Clock',[10,12]],
  ['Shield / GND',[2,5,8,11,17]],['CEC',[13]],['Utility / HEAC',[14]],['DDC',[15,16]],['HDMI power',[18]],['Hot plug detect',[19]]
 ];
 return `<details class="signals"><summary>مخطط إشارات منفذ HDMI</summary><p>اختر نقطة لإظهار وظيفتها وقيمتها. الخطوط تجمع النقاط حسب الإشارة، ولا تمثل المسارات النحاسية داخل اللوحة.</p>
 <div class="lanegrid" dir="ltr">${lanes.map(([line,ids])=>`<div class="lane"><span>${line}</span><i></i><div>${ids.map(n=>`<button data-pick="${n}" title="${pins[n-1]}">${n} · ${pins[n-1]}</button>`).join('')}</div></div>`).join('')}</div></details>`;
}


async function prepareOffline(){
 const badge=$('availability');
 if(!('serviceWorker' in navigator)||!window.isSecureContext){badge.textContent='العمل دون إنترنت غير متاح في هذا المتصفح';return}
 const status=registration=>{
  if(registration.active?.state==='activated'){
   badge.textContent=navigator.onLine?'ملفات المختبر جاهزة دون إنترنت':'تعمل على النسخة المحفوظة';
   badge.classList.add('ready');
  }else if(registration.installing||registration.waiting||registration.active){
   badge.textContent='جارٍ حفظ ملفات المختبر…';
  }else badge.textContent='تعذّر حفظ الملفات للاستخدام دون إنترنت';
 };
 try{
  const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const refresh=()=>status(registration);
  const listen=()=>registration.installing?.addEventListener('statechange',refresh);
  registration.addEventListener('updatefound',listen);
  navigator.serviceWorker.addEventListener('controllerchange',refresh);
  window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
  listen();refresh();
 }catch{badge.textContent='التخزين دون إنترنت غير متاح حاليًا'}
}
prepareOffline();

