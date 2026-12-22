import {$,icon,btn,title,block,select,slider,note,row,metric,out,toast,timing} from './common.js';

export function pointerScale(x,y,cm){return cm>0?Math.round(Math.hypot(x,y)*2.54/cm):null}
export function mouseLab({session,observe}){
 const names=['الأيسر','العجلة','الأيمن','الخلفي','الأمامي'];
 const state=session.settings;
 state.clicks??=[0,0,0,0,0];state.fast??=0;state.wheel??=[0,0];
 let times=[],last={},dpi=null,lastFrame=0,canvas,ctx,surface,evt,lastPos;
 function init(){
  $('lab').innerHTML=`<div class="deviceSplit">${block('mouse','الحركة والنقر',`<p>حرّك الفأرة باستمرار داخل المساحة واضغط الأزرار واستخدم العجلة. اضغط كل زر مرة واحدة في اختبار التكرار.</p>
   <div class="mouseArea" id="mouseZone" dir="ltr"><canvas id="trackpad" width="900" height="390"></canvas><svg viewBox="0 0 160 230" width="117" height="178" aria-label="مخطط أزرار الفأرة">
   <rect x="14" y="5" width="133" height="217" rx="61" fill="#14191f" stroke="#63717d" stroke-width="2"/>
   <g fill="#2e353f" stroke="#6f7883"><path id="m0" d="M77 9Q17 13 18 77v20h59z"/><path id="m2" d="M84 9q59 4 59 68v20H84z"/><rect id="m1" x="69" y="36" width="23" height="43" rx="10"/><rect id="m3" x="6" y="118" width="9" height="27" rx="4"/><rect id="m4" x="6" y="81" width="9" height="27" rx="4"/></g>
   <path d="M70 153h-9v16h17v-8h-7m14-8 8 9v7m0-7 8-9" fill="none" stroke="#b1fa38" stroke-width="3"/></svg><small id="mouseMessage">حرّك الفأرة هنا</small></div>
   <div class="metrics">${metric('rate','معدل الأحداث')+metric('p95','فاصل 95%')+metric('fast','نقرات متقاربة',state.fast)}</div>
   ${slider('threshold','حد النقر المتقارب',140,50,400,' ms',10)}
   <div class="actions">${btn('clearMouse','reset','تصفير القراءات')}</div>`)}
   <div class="stack">${block('mouse','الأزرار والعجلة',names.map((n,i)=>row(n,state.clicks[i],'click'+i)).join('')+row('تمرير لأعلى / لأسفل',state.wheel.join(' / '),'wheel'))}
   ${block('tune','حساسية المؤشر التقريبية',`<p>ضع مسطرة على المكتب. حدّد مسافة قصيرة، واضغط ابدأ، ثم حرّك الفأرة في خط مستقيم بالمسافة نفسها دون بلوغ حافة الشاشة واضغط المسافة أو انقر لإنهاء القياس.</p>
    <div class="choice2"><label class="field">المسافة بالسم<input id="distance" type="number" min="0.5" max="50" step="0.5" value="2.5"></label>${metric('dpi','بكسل لكل بوصة')}</div>
    <div class="actions">${btn('dpi','play','بدء قياس الحساسية','accent')}</div><p id="dpiNote">النتيجة تقدير لحركة المؤشر تتأثر بتسارع النظام والتكبير. لمعرفة DPI المبرمج راجع برنامج الفأرة.</p>`)}</div></div>
    ${note('معدل الأحداث يرصد ما يصل إلى المتصفح أثناء الحركة، ولا يحدّد معدل USB الفعلي. النقرات السريعة المتعمدة تظهر في عدّاد النقرات المتقاربة. قد يحجز النظام الأزرار الجانبية.')}`;
  surface=$('mouseZone');canvas=$('trackpad');ctx=canvas.getContext('2d');
  surface.oncontextmenu=e=>e.preventDefault();surface.onauxclick=e=>e.preventDefault();
  surface.onpointerdown=e=>{
   if(e.pointerType!=='mouse'||e.button<0||e.button>4||dpi)return;
   e.preventDefault();const i=e.button;
   $('m'+i).classList.add('lit');state.clicks[i]++;out('click'+i,state.clicks[i]);
   const delta=e.timeStamp-last[i];
   if(delta>=0&&delta<Number($('threshold').value))state.fast++;
   last[i]=e.timeStamp;out('fast',state.fast);
   out('mouseMessage',names[i]+(delta>0?' · '+Math.round(delta)+' ms':''));
   observe('نقرات '+names[i],state.clicks[i]);observe('نقرات متقاربة تحت '+$('threshold').value+' ms',state.fast);
  };
  surface.onwheel=e=>{if(!e.deltaY)return;e.preventDefault();state.wheel[+(e.deltaY>0)]++;out('wheel',state.wheel.join(' / '));observe('تمرير أعلى / أسفل',state.wheel.join(' / '))};
  evt='onpointerrawupdate'in window?'pointerrawupdate':'pointermove';
  surface.addEventListener(evt,move);surface.onpointerleave=()=>{times=[];lastPos=null};
  window.addEventListener('pointerup',release);window.addEventListener('pointermove',measure);window.addEventListener('keydown',key);
  window.addEventListener('pointerdown',finishOnClick,true);
 }
 function move(e){
  if(e.pointerType!=='mouse'||dpi)return;
  let list=e.getCoalescedEvents?.();if(!list?.length)list=[e];
  for(const p of list){
   if(p.timeStamp-times.at(-1)>120)times=[];
   times.push(p.timeStamp);
  }
  if(e.timeStamp-lastFrame<16)return;lastFrame=e.timeStamp;
  times=times.filter(t=>t>=e.timeStamp-1000).slice(-10000);
  const r=timing(times);
  if(r&&times.length>=10){
   out('rate',r.hz+' Hz');out('p95',r.p95.toFixed(1)+' ms');
   observe('أحداث حركة الفأرة',r.hz+' Hz');observe('فاصل الأحداث عند 95%',r.p95.toFixed(2)+' ms');
  }
  const rect=surface.getBoundingClientRect(),x=(e.clientX-rect.left)*900/rect.width,y=(e.clientY-rect.top)*390/rect.height;
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#0002';ctx.fillRect(0,0,900,390);ctx.globalCompositeOperation='source-over';
  if(lastPos){ctx.beginPath();ctx.moveTo(...lastPos);ctx.lineTo(x,y);ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle='#b1fa38';ctx.stroke()}
  lastPos=[x,y];
 }
 function release(e){$('m'+e.button)?.classList.remove('lit')}
 function measure(e){
  if(!dpi||e.pointerType!=='mouse')return;
  dpi.dx=e.clientX-dpi.x;dpi.dy=e.clientY-dpi.y;
  if(e.clientX<=0||e.clientY<=0||e.clientX>=innerWidth-1||e.clientY>=innerHeight-1)dpi.edge=true;
  out('dpiNote',Math.round(Math.hypot(dpi.dx,dpi.dy))+' px · اضغط المسافة أو انقر لإنهاء القياس. Esc للإلغاء.');
 }
 function finishOnClick(e){
  if(!dpi)return;
  e.preventDefault();e.stopPropagation();finish(false);
  const suppress=ev=>{ev.preventDefault();ev.stopImmediatePropagation()};
  window.addEventListener('click',suppress,{once:true,capture:true});setTimeout(()=>window.removeEventListener('click',suppress,true),550);
 }
 function finish(cancel){
  if(!dpi)return;const v=dpi;dpi=null;
  const val=pointerScale(v.dx,v.dy,v.cm);
  if(cancel||!val||v.edge){out('dpiNote','أُلغي القياس أو بلغ المؤشر الحافة. جرّب مسافة أقصر.');return}
  out('dpi',val+' px/in');out('dpiNote','تقدير لحركة المؤشر في النظام عند مسافة '+v.cm+' سم.');observe('حساسية المؤشر التقريبية',val+' px/in');
 }
 function key(e){if(dpi&&['Space','Escape'].includes(e.code)){e.preventDefault();finish(e.code==='Escape')}}
 function pause(){finish(true);times=[];last={};names.forEach((_,i)=>$('m'+i)?.classList.remove('lit'))}
 function action(a,el,e){
  if(a==='dpi'){
   const cm=+$('distance').value;
   if(cm<.5||cm>50||!e.detail||e.pointerType==='touch'){toast('استخدم فأرة وانقر بعد إدخال مسافة من 0.5 إلى 50 سم');return}
   dpi={x:e.clientX,y:e.clientY,dx:0,dy:0,cm};out('dpiNote','حرّك الفأرة بالمسافة المختارة واضغط المسافة أو انقر للإنهاء');el.blur();
  }
  if(a==='clearMouse'){
   pause();state.clicks.fill(0);state.wheel.fill(0);state.fast=0;session.facts={};
   names.forEach((_,i)=>out('click'+i,'0'));out('wheel','0 / 0');out('fast',0);['rate','p95','dpi'].forEach(k=>out(k,'—'));ctx.clearRect(0,0,900,390);
  }
 }
 return {init,action,checks:()=>['النقر الأيسر والأيمن','العجلة والتمرير','الأزرار الجانبية','غياب النقر المزدوج غير المقصود','تتبّع الحركة'],pause,blur:pause,leave(){window.removeEventListener('pointerup',release);window.removeEventListener('pointermove',measure);window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',finishOnClick,true)}};
}
const devices=['PS5','PS5 Slim','PS5 Pro','PS4','PS4 Pro','Xbox Series X','Xbox Series S','Xbox One','Nintendo Switch','Nintendo Switch Lite','Nintendo Switch OLED','Nintendo Switch 2','جهاز آخر'];
export function consoleTests(model,drive){
 const sw=model.includes('Switch'),lite=model.includes('Lite');
 return [
 ['حالة الهيكل والمنافذ','افحص الصدمات والصدأ وموصلات الطاقة قبل التشغيل.'],
 ['التشغيل وإعادة التشغيل','ابدأ من إيقاف كامل ثم أعد التشغيل.'],
 ...(!lite?[['الصورة والمنفذ HDMI',sw?'جرّب إخراج الصورة من القاعدة على شاشة معروفة.':'جرّب كابلًا وشاشة معلومي السلامة وراقب ثبات الصورة.']]:[]),
 ...(sw?[['الشاشة واللمس','افحص الألوان واللمس عند الحواف.'],['البطارية والشحن','قارن مؤشر البطارية قبل الشحن وبعده وجرّب التشغيل دون كابل.'],['قارئ البطاقات','جرّب بطاقة لعبة سليمة وتحقق من الإقلاع.']]:[]),
 ['الصوت','جرّب الصوت أثناء اللعب وفي القائمة.'],['التحكم والاقتران','اختبر يد التحكم والتوصيل اللاسلكي والعصاتين.'],['منافذ البيانات','جرّب ملحقًا معروفًا متوافقًا مع كل منفذ متاح.'],
 ['الاتصال بالشبكة','شغّل فحص الاتصال الموجود في إعدادات الجهاز.'],
 ...(drive&&!sw?[['قارئ الأقراص','جرّب قراءة لعبة سليمة وإخراج القرص.']]:[]),
 ['التخزين وفتح الألعاب','تحقق من مساحة التخزين ووقت تحميل لعبة مثبتة.'],['استقرار اللعب','شغّل لعبة محليًا وراقب تجمّد الصورة والأصوات غير المعتادة وتنبيهات الحرارة.'],
 ['السكون والاستئناف','جرّب العودة من وضع السكون.'],['الملحقات المسلّمة','طابق عدد الأيدي والكابلات والملحقات مع اتفاق الاستلام.']
 ];
}
export function consoleLab({session,observe,renderChecks,grade,selected,setModel}){
 let cfg=session.settings,task,timer;
 cfg.device??=0;cfg.drive??=true;cfg.step??=0;
 const items=()=>consoleTests(devices[cfg.device],cfg.drive),checks=()=>items().map(r=>r[0]);
 function init(){
  if(!session.model)setModel(devices[cfg.device]);
  const sw=devices[cfg.device].includes('Switch');
  $('lab').innerHTML=`<div class="deviceSplit">${block('console','الجهاز على طاولة الفحص',`${select('variant',devices.map((v,i)=>[i,v]),cfg.device,'الموديل')}
   ${sw||cfg.device===6?'':`<label class="flag"><input type="checkbox" id="drive" ${cfg.drive?'checked':''}>يحتوي على قارئ أقراص</label>`}
   <div class="unitArt" dir="ltr">${icon(sw?'pad':'console',84)}<b>${devices[cfg.device]}</b></div>
   <div class="timer">${title('time','مؤقت اختبار اللعب')}<b dir="ltr" id="clock">00:00</b></div>
   <div class="actions">${btn('timer','play','بدء المؤقت')+btn('timeReset','reset','تصفير')}</div>`)}
   ${block('check','خطوات الفحص',`<div id="step"></div>`)}</div>
   ${note('هذا فحص يدوي بإرشاد الموقع. لا يُقرأ من المتصفح رقم الجهاز أو صحّة التخزين أو درجة حرارة المعالج. عند تغيير موديل الجهاز ابدأ جلسة جديدة لتفادي خلط النتائج.') }`;
  step();
 }
 function step(){
  const choices=items();cfg.step=Math.min(cfg.step,choices.length-1);
  const [n,tip]=choices[cfg.step];
  $('step').innerHTML=`<div class="steps">${choices.map(([k],j)=>`<button class="state${selected(k)} ${cfg.step===j?'chosen':''}" data-go="step${j}" title="${k}">${j+1}</button>`).join('')}</div>
   <div class="stepBox"><small>البند ${cfg.step+1} من ${choices.length}</small><h3>${n}</h3><p>${tip}</p></div>
   <div class="choice2">${['سليم','ملاحظة','خلل','لا ينطبق'].map((label,k)=>btn('grade'+(k+1),['check','info','close',null][k],label,'state'+(k+1))).join('')}</div>
   <div class="between actions">${btn('prior',null,'السابق','ghost')+btn('skip',null,'تخطّي','ghost')}</div>`;
 }
 function stop(){
  clearInterval(timer);if(!task)return;
  const sec=Math.floor((Date.now()-task)/1000);observe('مدة اختبار اللعب',sec+' s');task=null;
  const b=document.querySelector('[data-go=timer]');if(b)b.innerHTML=icon('play')+'بدء المؤقت';
 }
 function action(a,el){
  if(a==='timer'){
   if(task){stop();return}
   task=Date.now();el.innerHTML=icon('stop')+'إنهاء المؤقت';out('clock','00:00');
   timer=setInterval(()=>{const n=Math.floor((Date.now()-task)/1000);out('clock',String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));observe('مدة اختبار اللعب',n+' s')},500);
  }
  if(a==='timeReset'){stop();out('clock','00:00');delete session.facts['مدة اختبار اللعب']}
  if(a.startsWith('step'))cfg.step=+a.slice(4);
  if(a.startsWith('grade')){grade(checks()[cfg.step],+a.slice(5));if(cfg.step===items().length-1)toast('راجع النتائج وأكمل أي بنود متبقية أدناه')}
  if(a==='prior')cfg.step=Math.max(0,cfg.step-1);
  if(a==='skip'||a.startsWith('grade'))cfg.step=Math.min(items().length-1,cfg.step+1);
  step();
 }
 function change(e){
  if(e.id==='variant'){
   if(Object.keys(session.states).length||Object.keys(session.facts).length||task){
    e.value=cfg.device;toast('احفظ نتائج هذا الجهاز وابدأ جلسة جديدة قبل اختيار موديل آخر');return;
   }
   cfg.device=+e.value;setModel(devices[cfg.device]);cfg.drive=![2,6].includes(cfg.device);cfg.step=0;init();renderChecks();
  }
  if(e.id==='drive'){cfg.drive=e.checked;step();renderChecks()}
  if(e.dataset.state!==undefined)step();
 }
 return {init,action,change,checks,leave:stop};
}
