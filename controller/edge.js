import {icon,esc,btn,select,slider,title,pct} from './ui.js';
import {symbols,physical,permittedTargets,disabledBits,hasBit,setBit,presetNames,curve,adjustmentOf,response,blankProfile,presetProfile,content,checkProfile,sameSettings,exportProfile,importProfile,edgeChannel,usbOK,stabilityWindow} from './edge-codec.js';

const $=id=>document.getElementById(id);
const combo=i=>'Fn + '+symbols[i],percent=x=>Math.round(x*100/255);
const opt=(values)=>values.map((v,i)=>[i,v]);
const clamp=(x,l,h)=>Math.max(l,Math.min(h,Number(x)||0));
const board='GameYard Edge';
export function createEdge({t,context,show,toast,pop,close,out,line,notice,save,get,download,stopHardware}){
 let snapshots=null,bound=null,section='sticks',selected=1,working=false,uncertain=false,stats=null;
 let measure=null,stability=null;
 let pending=null,detailsOpen=false,epoch=0;
 const initial=i=>blankProfile(i?board+' '+i:'Default');
 const local=symbols.map((_,i)=>initial(i));
 let drafts=local.map(content);
 const edit=()=>drafts[selected];
 const source=()=>snapshots?.[selected];
 const original=()=>source()?.profile||initial(selected);
 const custom=()=>selected!==0;
 const connected=()=>usbOK(context().device,context().frame);
 const usable=()=>bound&&connected()&&bound===context().device&&!uncertain;
 const tabbed=()=>context().page==='edge';
 const act=(action,ic,msg,cls='')=>btn('edge-'+action,ic,msg,cls);
 const titleOf=(i)=>i?drafts[i]?.name||t('بدون اسم','Untitled'):t('الملف الافتراضي','Default profile');
 const labelMap=()=>[t('افتراضي','Default'),t('سريع','Quick'),t('دقيق','Precise'),t('ثابت','Steady'),t('رقمي','Digital'),t('ديناميكي','Dynamic')];
 const list=()=>{const rows=get('edge.saved.v1',[]);return Array.isArray(rows)?rows.filter(r=>r&&Number.isFinite(r.at)&&r.data?.format==='GameYard.Edge'&&typeof r.data.profile?.name==='string').slice(0,40):[]};
 function message(err){
  const messages={
   connection:t('وصّل اليد مباشرة بكابل USB واختر WebHID.','Use a USB data cable and connect via WebHID.'),
   readonly:t('الملف الافتراضي محمي.','The default profile is read-only.'),
   invalid:t('هذا الملف غير صالح أو غير متوافق.','Invalid or incompatible profile.'),
   name:t('اختر اسمًا من 1 إلى 40 حرفًا، دون محارف تحكّم.','Enter a name of up to 40 UTF-16 units, without control characters.'),
   curve:t('تحقّق من ترتيب نقاط المنحنى والمنطقة الميتة.','Check curve coordinates and dead zones.'),
   range:t('يجب أن تتجاوز نهاية الضغط بدايته.','Trigger end must be above start.'),
   triggerMap:t('يمكن تبديل الزنادين فقط.','The triggers can only be swapped with one another.'),
   map:t('أحد تعيينات الأزرار غير مدعوم.','One of the button assignments is unsupported.'),
   navigation:t('يجب إبقاء وظيفتَي × و○ متاحتين.','Both × and ○ must remain available.'),
   power:t('قيمة شدة غير مدعومة.','Unsupported intensity value.'),
   conflict:t('تغيّر الملف على اليد. احفظ مسودتك محليًا وأعد قراءة الملفات.','Profile changed on the controller. Save your draft locally and read again.'),
   backup:t('تعذّر حفظ النسخة الاحتياطية. لم تبدأ الكتابة.','Backup failed. No write started.'),
   uncertain:t('تعذّر تأكيد النتيجة. لا تكرر الكتابة الآن. أعد قراءة الملفات وافحص الخانة قبل أي تعديل.','Could not confirm the result. Read the profiles again and inspect the slot before doing anything else.'),
   timeout:t('انتهت مهلة القراءة. أغلق البرامج الأخرى وأعد توصيل اليد.','Read timed out. Close other apps and reconnect.'),
   unavailable:t('عدادات الاستخدام غير متاحة على هذه اليد أو هذا الإصدار.','Counters unavailable on this device or firmware.'),
   descriptor:t('هذه اليد لا تعلن دعم التقرير المطلوب. لم يُرسل التعديل.','This controller does not expose the required report. No change sent.'),
   crc:t('بيانات الملف غير مكتملة أو فشل فحص سلامتها.','Incomplete profile or checksum mismatch.'),
   unsupported:t('صيغة الملف غير مدعومة. لا يمكن تعديل هذه الخانة.','Unsupported profile format. This slot cannot be edited.')
  };
  return messages[err?.message]||t('تعذّرت قراءة البيانات أو فشل التحقق منها. راجع USB والإصدار.','Unable to read or verify the data. Check USB and firmware.');
 }
 function resetDiagnostics(){stopping();stability=null;stats=null;detailsOpen=false}
 function onDeviceChange(){
  if(!snapshots)drafts.forEach((p,i)=>local[i]=content(p));
  resetDiagnostics();epoch++;snapshots=null;bound=null;pending=null;uncertain=false;
  working=false;drafts=local.map(content);
 }
 function remember(p,backup=false,slot=selected){
  const item={at:Date.now(),backup,slot,data:exportProfile(p)};
  const entries=list();entries.unshift(item);
  if(!save('edge.saved.v1',entries.slice(0,40)))return false;
  return JSON.stringify(list()[0])===JSON.stringify(item);
 }
 function diagSummary(){
  if(!stats)return stability?{stability}:null;
  const {serial,sticks,...rest}=stats;
  return {...rest,stability,sticks:sticks?.map(({serial,...s})=>s)};
 }
 const refresh=()=>{show();paint()};
 function statusPanel(){
  const edge=context().device?.productId===0xdf2;
  const isReal=edge&&context().frame;
  return `<div class="edgeSignals card" dir="ltr">
    <div class="edgeBtns">${[19,20,21,22].map((k,i)=>`<kbd data-ek="${k}">${['Fn L','Fn R','Back L','Back R'][i]}</kbd>`).join('')}</div>
    <div><small>${t('الملف النشط','Active profile')}</small><b id="edgeActive">—</b></div>
    <div><small>L2 / R2 · ${t('محددات الحركة','Stops')}</small><b id="edgeStops">—</b></div>
    <div><small>${t('وحدات العصا','Stick modules')}</small><b id="edgeModules">${isReal?'—':t('بانتظار Edge','Waiting for Edge')}</b></div>
   </div>`;
 }
 function cards(){
  return `<div class="edgeSlots" dir="ltr">${symbols.map((sym,i)=>{
   const read=snapshots?.[i],changed=!sameSettings(drafts[i],read?.profile||initial(i));
   const state=read?.error?t('تعذرت القراءة','Unavailable'):!i?t('للقراءة فقط','Read only'):changed?t('مسودة','Draft'):read?.profile?t('من اليد','On controller'):read?t('خانة فارغة','Empty slot'):t('محلي','Local');
   return `<button data-act="edge-slot-${i}" class="edgeSlot ${selected===i?'chosen':''}" aria-pressed="${selected===i}" id="edgeSlot${i}"><span class="symbol sym${i}">${sym}</span><span class="slotInfo"><strong dir="auto" id="esName${i}">${esc(titleOf(i))}</strong><small>Fn + ${sym} <span dir="auto" id="esState${i}">${state}</span></small></span>${!i?icon('lock',16):''}</button>`;
  }).join('')}</div>`;
 }
 function currentHint(){
  if(!navigator.hid)return t('يمكنك تصميم الملفات هنا. للقراءة والكتابة استخدم Chrome أو Edge على كمبيوتر بكابل USB.','Design profiles here. To read or write, open desktop Chrome or Edge and connect by USB.');
  if(uncertain)return t('أعد قراءة الخانات لمطابقتها مع اليد قبل الكتابة.','Read the slots again to synchronize with the controller before writing.');
  if(!snapshots)return connected()?t('اليد متصلة. اقرأ الملفات لعرض الخانات الفعلية.','Connected. Read profiles to load the actual slots.'):t('هذه مسودات محلية. وصّل DualSense Edge عبر USB لقراءة ملفات اليد.','Local drafts. Connect a DualSense Edge by USB to read device profiles.');
  return t('الخانات من اليد. التغييرات تبقى مسودات حتى تأكيد الكتابة.','Controller slots loaded. Edits remain drafts until you confirm a write.');
 }
 function editor(){
  const p=edit(),entry=source();
  const headings=[['sticks','stick',t('العصاتان','Sticks')],['triggers','speed',t('الزنادان والاهتزاز','Triggers & vibration')],['buttons','buttons',t('الأزرار','Buttons')],['library','file',t('ملفاتي','My files')],['diagnostics','wave',t('فحص متقدم','Diagnostics')]];
  const locked=!!entry?.error;
  const heading=`<div class="edgeTabs">${headings.map(([k,i,x])=>act('tab-'+k,i,x,section===k?'selected':'')).join('')}</div>`;
  if(section==='diagnostics')return heading+diagnostics();
  let tools=custom()&&!locked?`<div class="edgeEditBar">
   <label class="nameInput"><span>${t('اسم الملف','Profile name')}</span><input dir="auto" id="edgeName" maxlength="40" value="${esc(p.name)}"></label>
   <div class="edgeActions">${act('templates','tune',t('قوالب جاهزة','Presets'))}${act('local','save',t('حفظ محلي','Save locally'))}${act('write','usb',t('حفظ على اليد','Write to controller'),'lime')}</div></div>`:'';
  if(!custom())tools=notice(t('ملف المثلث ثابت. اختر □ أو × أو ○ لتعديل ملف مخصص.','The triangle slot is fixed. Choose □, × or ○ to edit a custom profile.'));
  if(locked)tools=notice(message(Error(entry.error)));
  const readOnly=!custom()||locked;
  const pane=section==='library'?library():readOnly?
   `<section class="card box">${title('lock',t('ملف محمي','Read only'))}<p>${locked?t('أعد القراءة قبل التعديل. تظل الملفات المحلية متاحة.','Read the slot again before editing. Local profiles remain available.'):t('اضغط Fn مع △ على اليد للرجوع للإعدادات الافتراضية. يمكنك نسخ الإعدادات إلى خانة مخصصة.','Press Fn and △ on the controller for factory settings. Copy them to a custom slot to start editing.')}</p>${locked?'':act('copy','file',t('نسخ إلى خانة','Copy to slot'))}</section>`:
   section==='sticks'?sticks():section==='triggers'?triggers():buttons();
  return heading+tools+pane;
 }
 function html(){
  return `<section id="edgeLab">
    <div class="edgeNotice">${icon('info',18)}<span>${currentHint()}</span></div>
    ${cards()}${statusPanel()}${editor()}
    <details class="edgeHelp card"><summary>${t('دليل الملفات والتبديل على اليد','Profiles and switching on the controller')}</summary>
    <p>${t('اضغط Fn مع رمز الخانة على اليد لتفعيلها. اختيار الخانة هنا يفتح محرّرها فقط. للمقارنة اختر Fn + △ ثم حرّك العصاتين.','Hold Fn with the slot symbol on the controller to activate it. Choosing a card here only opens its editor. For a baseline, press Fn + △ and move the sticks.')}</p>
    <p>${t('الحفظ المحلي يخزّن نسخة في المتصفح. الحفظ على اليد يستبدل خانة واحدة بعد التأكيد ويُبقي نسخة من إعداداتها السابقة ضمن ملفاتي. أغلق تطبيقات التحكم الأخرى، واستعمل كابل بيانات ولا تفصله أثناء الحفظ.','Local saves stay in this browser. A confirmed device write updates one slot, keeping its previous settings in My files. Close competing controller apps and keep the USB data cable connected.')}</p>
    <p>${t('ميزة الكتابة تجريبية، ولم تُختبر على يد حقيقية هنا. احتفظ بنسخة JSON قبل تعديل ملفات الزبائن.','Hardware writing is experimental and has not been tested here with a physical Edge. Keep a JSON copy of customer profiles before editing.')}</p>
    <a href="https://www.playstation.com/en-us/support/hardware/set-up-edge-pc/" rel="noopener noreferrer" target="_blank">${icon('link',16)} PlayStation Accessories</a></details>
   </section>`;
 }
 function chart(i){
  const p=edit().sticks[i].points, coords=[[0,0]];
  for(let k=0;k<8;k+=2)coords.push([p[k],p[k+1]]);
  coords.push([255,255]);
  const px=x=>28+344*x/255,py=y=>145-133*y/255;
  return `<svg viewBox="0 0 393 169" class="curveplot" role="img" aria-label="${i?'R':'L'} · ${t('استجابة العصا','Stick response')}">
   <rect x="28" y="12" width="${344*p[0]/255}" height="133" fill="#ffc25821"/>
   ${Array.from({length:9},(_,j)=>`<path d="M${28+j*43} 12V145 M28 ${12+j*133/8}H372" stroke="#aabcdb23"/>`).join('')}
   <path d="M28 145L372 12" stroke="#99a1ae" stroke-dasharray="5 5" stroke-width="1.2"/>
   <polyline points="${coords.map(([x,y])=>px(x)+','+py(y)).join(' ')}" stroke="#b1fa38" stroke-width="3" fill="none" stroke-linejoin="round"/>
   ${coords.slice(1,5).map(([x,y])=>`<circle cx="${px(x)}" cy="${py(y)}" r="4" fill="#14181b" stroke="#b1fa38" stroke-width="2"/>`).join('')}
   <g font-family="monospace" font-size="11" fill="#a7b0bd"><text x="2" y="16">100</text><text x="13" y="150">0</text><text x="27" y="161">0</text><text x="193" y="161">50</text><text x="351" y="161">100%</text></g>
   <circle id="esCursor${i}" cx="28" cy="145" r="5" fill="#63d4ff" stroke="#172431" stroke-width="2"/>
   </svg>`;
 }
 function sticks(){
  return `<div class="cols sides edgeGraphs">${[0,1].map(i=>{
   const c=edit().sticks[i],n=i?'R':'L',labels=labelMap();
   return `<section class="card box">
    <div class="line edgeHeading">${title('stick',i?t('العصا اليمنى','Right stick'):t('العصا اليسرى','Left stick'))}
    ${select('esPreset'+i,labels.map((label,index)=>[index,t(label+' · '+presetNames[index],label)]),c.preset,n+' '+t('المنحنى','Curve'))}</div>
    <div id="curve${i}" dir="ltr">${chart(i)}</div>
    <div class="edgeMeters"><span>${t('إدخال','Input')} <b id="esIn${i}">—</b></span><span>${t('معاينة','Preview')} <b class="green" id="esOut${i}">—</b></span></div>
    ${slider('esDead'+i,t('المنطقة الميتة','Dead zone'),percent(c.points[0]),0,50)}
    ${c.preset?slider('esShape'+i,t('ضبط المنحنى','Curve adjustment'),adjustmentOf(c),-5,5,''):`<p class="esSmall">${t('استجابة خطية بعد المنطقة الميتة.','Linear response outside the dead zone.')}</p>`}
   </section>`;
  }).join('')}</div><p class="esSmall">${t('الرسم تقدير للاستجابة. أزرق للإدخال وأخضر لمنحنى الملف. استخدم ملف المثلث أثناء المعاينة لتجنب تطبيق منحنى مرتين.','Approximate response. Blue shows input on the green curve. Use the triangle slot while previewing to avoid applying a curve twice.')}</p>`;
 }
 function toggle(id,msg,on){return `<label class="edgeToggle"><input type="checkbox" id="${id}" ${on?'checked':''}>${msg}</label>`}
 function triggers(){
  const p=edit();
  const strength=opt([t('قوي','Strong'),t('متوسط','Medium'),t('خفيف','Weak'),t('إيقاف','Off')]);
  return `<div class="cols sides">${p.ranges.map(([lo,hi],i)=>`<section class="card box"><div class="line edgeHeading">${title('speed',i?'R2':'L2')}<b id="epTravel${i}" dir="ltr">—</b></div>
    <div class="epRange" dir="ltr"><div id="epBar${i}" style="left:${lo*100/255}%;right:${100-hi*100/255}%"></div><i id="epMark${i}"></i></div>
    ${slider('esLo'+i,t('البداية','Start'),percent(lo),0,99)}
    ${slider('esHi'+i,t('النهاية','End'),percent(hi),1,100)}
    </section>`).join('')}</div>
    <section class="card box space">${title('rumble',t('قوة التأثيرات','Effect intensity'))}<div class="cols">
    ${[t('الاهتزاز','Vibration'),t('مقاومة الزنادين','Trigger effects')].map((label,i)=>`<div class="line"><span>${label}</span>${select('esPower'+i,strength,p.power[i],label)}</div>`).join('')}</div>
    <div class="row">${toggle('esLink',t('توحيد النطاقين باستخدام L2','Use L2 range for both'),p.linked)}${toggle('esSwapT',t('تبديل L2 وR2','Swap L2 and R2'),p.map[9]===12)}</div>
    <p class="esSmall">${t('قد تحدّ مفاتيح تقصير المشوار أو حدود الضغط من تأثير الزناد. افحصهما أيضًا من أدوات PS5.','Trigger stops or a reduced range may limit effects. Use PS5 tools to test them.')}</p>
   </section>`;
 }
 function buttons(){
  const p=edit();
  const row=i=>{
   const canOff=disabledBits[i]!==null;
   const options=permittedTargets.map(k=>[k,physical[k]]);
   if(canOff)options.unshift([-1,t('تعطيل','Disabled')]);
   const code=hasBit(p,disabledBits[i])?-1:p.map[i];
   return `<label class="esAssign ${code!==i?'mod':''}"><b>${physical[i]}</b>${select('esMap'+i,options,code,physical[i]+' '+t('تعيين','Mapping')).replaceAll('<label','<span').replaceAll('</label>','</span>')}</label>`;
  };
  return `<section class="card box">${title('buttons',t('الأزرار الخلفية','Back buttons'))}
    <div class="edgeAssignments rear" dir="ltr">${row(14)+row(15)}</div>
    <div class="line">${title('pad',t('توزيع الأزرار','Button assignments'))}${act('resetMap','reset',t('التوزيع الأصلي','Reset mapping'),'sub')}</div>
    <div class="edgeAssignments" dir="ltr">${[0,1,2,3,4,5,6,7,8,10,11,13].map(row).join('')}</div>
    <div class="row">${toggle('esSwapS',t('تبديل العصاتين','Swap sticks'),hasBit(p,31))}</div>
    <p class="esSmall">${t('اختر وظيفة الزر من القائمة. تبقى × و○ متاحتين، وأزرار Fn ثابتة. تبديل L2 وR2 في تبويب الزنادين.','Keep × and ○ assigned. Fn buttons are fixed. Use the Triggers tab to swap L2 and R2.')}</p>
    <div class="mapPreview" id="esPreview" dir="ltr">—</div></section>`;
 }
 function library(){
  return `<section class="card box">${title('file',t('نسخ الملف ونقله','Transfer and copy'))}
   <p>${t('صدّر الملف المحدد أو استورد ملف JSON من GameYard أو DualSense Tester. يفتح الاستيراد مسودة للمراجعة دون إرسالها لليد.','Export the selected slot or import compatible JSON from GameYard or DualSense Tester. Imports open as drafts without sending anything to the controller.')}</p>
   <div class="row">${custom()&&!source()?.error?act('export','download',t('تصدير JSON','Export JSON'))+`<label class="btn file">${icon('file',18)}${t('استيراد JSON','Import JSON')}<input id="edgeUpload" type="file" accept=".json,application/json"></label>`:''}
   ${!source()?.error?act('copy','file',t('نسخ لخانة أخرى','Copy to slot')):''}
   ${custom()&&!source()?.error?act('revert','reset',t('تراجع عن التعديلات','Discard edits')):''}
   ${custom()&&source()?.profile?act('remove','trash',t('إفراغ الخانة على اليد','Clear device slot'),'danger'):''}</div></section>
   <section class="card box space">${title('history',t('الملفات والنسخ الاحتياطية','Saved profiles and backups'))}
   <p>${t('يحفظ المتصفح آخر 40 نسخة. احتفظ بملف JSON للإعدادات المهمة.','This browser keeps the last 40 entries. Export important settings as JSON.')}</p>
   ${list().map((r,i)=>`<div class="line edgeSaved"><div><strong dir="auto">${esc(r.data.profile.name)}</strong><small>${r.backup?t('نسخة احتياطية','Backup'):t('محلي','Local')} · ${esc(combo(r.slot))} · ${new Date(r.at).toLocaleString(t('ar-LY-u-nu-latn','en-GB'))}</small></div>
    <div class="edgeActions">${act('open-'+i,'file',t('فتح','Load'))+act('file-'+i,'download','JSON')+act('drop-'+i,'trash',t('حذف','Delete'),'sub')}</div></div>`).join('')||'<small>'+t('لا توجد ملفات محفوظة بعد.','No files saved yet.')+'</small>'}</section>`;
 }


 const num=v=>Number.isFinite(v)?v.toLocaleString('en-US'):'—';
 const duration=v=>Number.isFinite(v)?Math.floor(v/3600)+' h '+Math.floor(v%3600/60)+' m '+v%60+' s':'—';
 function stopping(){
  if(!measure)return;
  clearInterval(measure.timer);measure=null;
 }
 function observe(frame,now){
  if(measure)measure.collect.add(now,frame.motion);
 }
 function startStability(){
  const {device,frame}=context();
  if(!frame?.advanced||!device){
   pop('edgeConnect',t('تقارير WebHID مطلوبة','WebHID reports required'),notice(t('وصّل DualSense أو Edge عبر WebHID واضغط أي زر. استخدم كابل بيانات إذا لم تظهر قراءات.','Connect a DualSense or Edge using WebHID and press a button. Use USB if you see no readings.'))+(!device?btn('pair','usb',t('اتصال WebHID','Connect WebHID'),'lime'):btn('release','plug',t('قطع الاتصال','Disconnect'))));return;
  }
  stopHardware();
  pop('edgeMeasure',t('قياس الثبات','Stability test'),`<p>${t('اترك اليد ساكنة على سطح ثابت، وأبقِ هذه النافذة مفتوحة لمدة خمس ثوانٍ.','Keep the controller still on a stable surface and leave this window open for five seconds.')}</p>
   <progress class="edgeProgress" max="5000" id="edTimer" value="0"></progress>
   <div class="row">${btn('close','close',t('إلغاء','Cancel'))}</div>`);
  const start=performance.now(),collect=stabilityWindow(start,frame.bt?'Bluetooth':'USB');
  measure={collect,timer:setInterval(()=>{
   if(!measure)return;
   const delta=performance.now()-start;
   if(document.hidden||context().device!==device||!$('edTimer')){stopping();close();return}
   $('edTimer').value=delta;
   if(delta<5000)return;
   stopping();close();
   try{
    stability=collect.finish();refresh();$('stabilityResults')?.scrollIntoView({block:'nearest'});
   }catch{stability=null;refresh();toast(t('العينة غير مكتملة. تأكد من الاتصال وحاول مجددًا.','Incomplete sample. Check the connection and try again.'))}
  },80)};
 }
 function stabilityPanel(){
  const x=stability;
  return `<section id="stabilityResults" class="card box space">
   <div class="line edgeHeading">${title('speed',t('ثبات الاتصال وحساسات الحركة','Report timing & motion stability'))}
   ${act('stability','play',t('قياس لمدة 5 ثوانٍ','Measure for 5 seconds'))}</div>
   <p>${t('ضع اليد على سطح ثابت. نقيس وصول التقارير إلى المتصفح وتشتّت قراءات المحاور أثناء السكون. تتأثر النتائج بحركة اليد وحمل الكمبيوتر.','Place the controller on a level surface. This records browser delivery intervals and variation of sensor readings at rest. Movement and computer load affect these numbers.')}</p>
   ${x?`<div class="cols"><div>
    ${line(t('نوع الاتصال','Connection'),x.transport)+line(t('عدد التقارير','Reports'),num(x.count))+line(t('معدل الوصول','Arrival rate'),x.rate+' Hz')+line(t('متوسط الفاصل','Mean interval'),x.meanMs+' ms')+line(t('تشتّت الفاصل','Interval deviation'),x.jitterMs+' ms')+line(t('المئين 95 للفاصل','95th percentile'),x.p95Ms+' ms')+line(t('أكبر فاصل','Largest gap'),x.maxMs+' ms')}
    </div><div>
    ${[t('الدوران','Gyroscope'),t('التسارع','Accelerometer')].map((n,i)=>line(n+' · X / Y / Z',x.mean.slice(i*3,i*3+3).join(' / '))+line(t('الانحراف المعياري','Standard deviation')+' · X / Y / Z',x.noise.slice(i*3,i*3+3).join(' / '))).join('')}
    <p class="esSmall">${t('المحاور بوحدات الحساس الخام. معدل الوصول لا يقيس زمن الاستجابة في اللعبة. كرّر القياس للمقارنة بين USB وBluetooth.','Sensor units are raw counts. The arrival rate does not measure game latency. Repeat under USB and Bluetooth to compare.')}</p>
    <div class="row">${btn('reports','file',t('تقرير الصيانة','Service report'))}</div></div></div>`:''}
   </section>`;
 }
 function diagnostics(){
  const info=context().info,c=stats;
  const identity=serial=>serial?detailsOpen?serial:'•••• '+serial.slice(-4):'—';
  return `<div class="edgeDiag">
   <section class="card box">
    <div class="line edgeHeading">${title('wave',t('حالة يد التحكم','Device status'))}
    ${act('stats','usb',t('قراءة عدادات الاستخدام','Read usage counters'),'lime')}</div>
    <p>${t('وصّل اليد بكابل بيانات USB واختر اتصال WebHID لقراءة العدادات. البيانات الحية تظهر تلقائيًا مع التقارير الكاملة.','Connect with WebHID over USB and request counters when needed. Live status appears with full input reports.')}</p>
    <div class="cols">
     <div>${line(t('الشحن','Charging'),'—','edCharge')+line(t('تقدير البطارية','Battery estimate'),'—','edPower')+line(t('سماعة الرأس','Headphones'),'—','edHead')+line(t('سماعة مع ميكروفون','Headset'),'—','edHeadset')+line(t('ميكروفون خارجي','External mic'),'—','edMic')}</div>
     <div>${line(t('كتم الميكروفون','Mic muted'),'—','edMute')+line(t('طاقة USB','USB power'),'—','edUsbPower')+line(t('بيانات USB','USB data'),'—','edUsbData')+line(t('إصدار التحديث','Firmware'),info?.version||'—','edVersion')+line(t('قفل تبديل ملف Edge','Edge profile lock'),'—','edLock')}</div>
    </div>
    <div class="row">${btn('studio','tools',t('فحص الحركة واللمس والتأثيرات','Motion, touch & effects'))+btn('cal','target',t('قياس الانحراف والدائرة','Drift & circularity'))}</div>
   </section>
   ${stabilityPanel()}
   ${c?`<div class="cols space">
    <section class="card box">${title('history',t('سجل الاستخدام','Usage history'))}
     ${line(t('وقت التشغيل المسجّل','Recorded active time'),duration(c.active))}
     ${line(t('وقت الشحن','Charge time'),duration(c.charge))}
     ${line(t('وقت الاهتزاز','Haptics time'),duration(c.haptics))}
     ${line(t('مرات اتصال USB','USB connections'),num(c.usb))}
     ${line(t('مرات اتصال Bluetooth','Bluetooth connections'),num(c.bt))}
     ${line(t('انتهاء مهلة Bluetooth','Bluetooth timeouts'),num(c.timeouts))}
    </section>
    <section class="card box">${title('battery',t('سجل البطارية','Battery history'))}
     ${line(t('مرات الشحن','Charge count'),num(c.charges))+line(t('مرات اكتمال الشحن','Full charges'),num(c.fullCharges))}
     ${line(t('أخطاء جهد الشحن','Voltage errors'),num(c.voltage))+line(t('أخطاء حرارة الشحن','Temperature errors'),num(c.temperature))+line(t('أخطاء إدارة الطاقة','Power management errors'),num(c.pmic))}
     ${line(t('الرقم التسلسلي','Serial number'),identity(c.serial))}
    </section></div>
    ${c.full?`<div class="cols sides space">${c.sticks.map((s,i)=>`<section class="card box">
     ${title('stick',i?t('العصا اليمنى','Right stick'):t('العصا اليسرى','Left stick'))}
     ${line(t('دورات الحركة X / Y','Round trips X / Y'),num(s.x)+' / '+num(s.y))+line(t('المدى المسجّل X / Y','Recorded range X / Y'),num(s.rx)+' / '+num(s.ry))}
     ${'fn' in s?line(i?'R3':'L3',num(s.clicks))+line('Fn',num(s.fn))+line(t('رقم الوحدة','Module serial'),identity(s.serial)):''}
     </section>`).join('')}</div>
     <section class="card box space">${title('buttons',t('عدادات الأزرار','Button counts'))}<div class="edCounts" dir="ltr">${Object.entries(c.buttons).map(([name,n])=>line(name,num(n))).join('')}</div></section>`:notice(t('لم نحصل على سجل كامل لهذا الإصدار. يظهر وقت التشغيل فقط عند توفره.','Only active time may be available for this firmware.'))}
    <div class="row">${act('serial','lock',detailsOpen?t('إخفاء الأرقام','Hide serials'):t('إظهار الأرقام','Reveal serials'))+btn('reports','file',t('تقرير الصيانة','Service report'))}</div>
    <p class="esSmall">${t('الأرقام التسلسلية تظهر هنا فقط عند الطلب. تُضاف القراءات المتاحة إلى تقرير الجلسة دون الأرقام التسلسلية.','Serial numbers stay in this view. Available readings go into the session report without serial numbers.')}</p>`:''}
   ${notice(t('تختلف العدادات حسب الإصدار وقد تُصفّر أو تلتف بعد بلوغ حدها. لا تكفي وحدها لتحديد عمر اليد أو حالة البطارية أو أصالتها. الشرطة تعني أن القيمة غير متاحة.','Counters vary by firmware and may reset or wrap. They cannot establish controller age, battery health or authenticity. A dash indicates unavailable data.'))}</div>`;
 }
 function paint(){
  if(!tabbed()&&context().page!=='diagnostics')return;
  const {raw,frame,info,device}=context(),v=frame?.advanced,edge=v?.stops;
  const yes=t('نعم','Yes'),no=t('لا','No'),bool=x=>x===undefined?'—':x?yes:no;
  if($('edHead')){
   out('edVersion',info?.version||'—');out('edHead',bool(v?.headphones));out('edMic',bool(v?.mic));
   out('edPower',v&&Number.isFinite(frame.battery)?frame.battery+'%':'—');out('edHeadset',bool(v?.headset));
   out('edUsbPower',bool(v?.usbPower));out('edUsbData',bool(v?.usbData));
   out('edMute',bool(v?.muted));out('edLock',bool(v?.locked));
   out('edCharge',({0:t('على البطارية','On battery'),1:t('قيد الشحن','Charging'),2:t('مكتملة','Full'),10:t('خلل في الجهد','Voltage fault'),11:t('خلل في الحرارة','Temperature fault'),15:t('خطأ شحن','Charging error')})[v?.charge]||'—');
  }
  if(!tabbed())return;
  const active=edge&&v.active>=0&&v.active<=3?v.active:-1;
  out('edgeActive',active<0?'—':combo(active));
  const levels=[t('كامل','Full'),t('متوسط','Mid'),t('قصير','Short'),'—'];
  out('edgeStops',edge?v.stops.map(x=>levels[x]).join(' / '):'—');
  const mod=v?.modules;
  out('edgeModules',!edge?t('بانتظار Edge','Waiting for Edge'):mod&1?t('وحدة مفصولة','Disconnected'):mod&2?t('خطأ بالوحدة','Module error'):mod&4?t('قيد المعايرة','Calibrating'):mod?'—':t('لا خطأ مُبلّغ','No error reported'));
  $('edgeModules')?.classList.toggle('esWarn',!!mod);
  for(let i=0;i<4;i++){
   $('edgeSlot'+i)?.classList.toggle('isActive',i===active);
   document.querySelector('[data-ek="'+(19+i)+'"]')?.classList.toggle('isDown',!!(edge&&frame.buttons[19+i]));
  }
  const live=device?frame:raw;
  for(let i=0;i<2;i++){
   if($('esCursor'+i)){
    const ax=hasBit(edit(),31)?1-i:i;
    const x=Math.min(1,Math.hypot(live?.axes[2*ax],live?.axes[2*ax+1]));
    const y=Number.isFinite(x)?response(edit().sticks[i].points,x):NaN;
    out('esIn'+i,pct(x));out('esOut'+i,pct(y));
    const node=$('esCursor'+i);
    node.setAttribute('cx',28+344*(x||0));node.setAttribute('cy',145-133*(y||0));
   }
   if($('epMark'+i)){
    const x=live?.buttons[6+i],[lo,hi]=edit().ranges[i];
    $('epMark'+i).style.left=(x||0)*100+'%';
    out('epTravel'+i,x==null?'—':pct(x,0)+' → '+pct(clamp((255*x-lo)/(hi-lo),0,1),0));
   }
  }
  if($('esPreview')){
   const pressed=[];
   [12,14,13,15,1,0,2,3,5,7,11,4,6,10,21,22].forEach((k,i)=>{
    if(live?.buttons[k]>.1)pressed.push(physical[i]+' → '+(hasBit(edit(),disabledBits[i])?'—':physical[edit().map[i]]));
   });
   out('esPreview',pressed.join('    ·    ')||t('اضغط زرًا لمعاينة التعيين','Press a button to preview mapping'));
  }
 }
 function dirty(){
  const changed=!sameSettings(edit(),original());
  out('esName'+selected,titleOf(selected));
  out('esState'+selected,changed?t('مسودة','Draft'):source()?.profile?t('من اليد','On controller'):source()?t('خانة فارغة','Empty slot'):t('محلي','Local'));
 }
 function renderRanges(){
  edit().ranges.forEach(([lo,hi],i)=>{
   const bar=$('epBar'+i);bar.style.left=(100*lo/255)+'%';bar.style.right=(100-100*hi/255)+'%';
   for(const [key,v] of [['Lo',lo],['Hi',hi]]){
    const el=$('es'+key+i);el.value=percent(v);el.previousElementSibling.querySelector('output').textContent=el.value+'%';
   }
  });
 }
 function input(el){
  if(!tabbed()||working||!custom()||source()?.error)return;
  const p=edit(),id=el.id,n=Number(el.value),i=Number(id.slice(-1));
  if(id==='edgeName'){p.name=el.value;dirty();return}
  if(id==='esLink'){p.linked=el.checked;if(p.linked)p.ranges[1]=[...p.ranges[0]];renderRanges()}
  else if(id==='esSwapT'){p.map[9]=el.checked?12:9;p.map[12]=el.checked?9:12}
  else if(id==='esSwapS')setBit(p,31,el.checked);
  else if(/^esMap\d+$/.test(id)){
   const from=+id.slice(5),bit=disabledBits[from];
   if(bit!==null)setBit(p,bit,n===-1);
   p.map[from]=n===-1?from:n;el.closest('.esAssign').classList.toggle('mod',n!==from);
  }else if(/^esPower[01]$/.test(id))p.power[i]=n;
  else if(/^es(Lo|Hi)[01]$/.test(id)){
   const range=p.ranges[i];
   if(id.startsWith('esLo'))range[0]=Math.round(Math.max(0,Math.min(n,percent(range[1])-1))*255/100);
   else range[1]=Math.round(Math.min(100,Math.max(n,percent(range[0])+1))*255/100);
   if(p.linked)p.ranges[1-i]=[...range];renderRanges();
  }else if(/^es(Preset|Shape|Dead)[01]$/.test(id)){
   const change=id.startsWith('esPreset');
   p.sticks[i]=curve(Number($('esPreset'+i).value),Number($('esDead'+i).value),change?0:Number($('esShape'+i)?.value||0));
   if(change){refresh();$('esPreset'+i).focus({preventScroll:true});return}
   $('curve'+i).innerHTML=chart(i);
  }else return;
  dirty();paint();
 }


 function confirm(title,body,caption,fn,danger=false){
  pending=fn;
  pop('edgeReview',title,body+`<div class="row">${act('confirm',danger?'trash':'check',caption,danger?'danger':'lime')+btn('close','close',t('إلغاء','Cancel'))}</div>`);
 }
 function loadDraft(profile,slot=selected){
  if(!slot||snapshots?.[slot]?.error)throw Error('readonly');
  const changed=content(importProfile(exportProfile(profile),drafts[slot]));
  const use=()=>{
   selected=slot;drafts[slot]=changed;section='sticks';refresh();
   toast(t('فُتحت مسودة محلية. لم تُرسل تغييرات لليد.','Draft opened. No changes sent to the controller.'));
  };
  if(!sameSettings(drafts[slot],snapshots?.[slot]?.profile||initial(slot))){
   confirm(t('استبدال المسودة؟','Replace draft?'),line(t('الخانة','Slot'),combo(slot))+line(t('الحالي','Current'),drafts[slot].name)+line(t('الجديد','New'),changed.name),t('استبدال المسودة','Replace draft'),use);
  }else use();
 }
 async function upload(el){
  if(working||!el.files?.length||!custom()||source()?.error)return;
  const f=el.files[0],n=selected,when=epoch;
  el.value='';
  try{
   if(f.size>65536)throw Error('invalid');
   const doc=JSON.parse(await f.text());
   if(when===epoch&&selected===n&&tabbed()&&!working)loadDraft(importProfile(doc,edit()));
  }catch(err){toast(message(err instanceof SyntaxError?Error('invalid'):err))}
 }
 function requireUsb(edge=true){
  const {device,frame}=context();
  if(!usbOK(device,frame,edge)){
   const body=notice(t('اختر اتصال WebHID، ثم حدّد يد Sony المتصلة بكابل USB للبيانات واضغط أي زر. استخدم Chrome أو Edge على الكمبيوتر.','Use Connect WebHID, select a Sony controller connected via a USB data cable, then press a button. Use desktop Chrome or Edge.'));
   pop('edgeConnect',edge?'DualSense Edge':'DualSense / Edge',body+(!device?btn('pair','usb',t('اتصال WebHID','Connect WebHID'),'lime'):btn('release','plug',t('قطع اتصال WebHID','Disconnect WebHID'))));
   return false;
  }
  return true;
 }
 async function run(kind,params){
  const {device,info}=context(),token=epoch;
  if(working||!requireUsb(kind!=='stats'))return;
  if(kind==='update'&&(!usable()||params.expected!==source()))throw Error('conflict');
  const conn=edgeChannel(device,()=>token===epoch&&context().device===device?context().frame:null);
  const task=kind==='read'?t('قراءة ملفات اليد','Reading profiles'):kind==='update'?t('حفظ وتحقق','Writing and verifying'):t('قراءة العدادات','Reading counters');
  stopHardware();
  pop('edgeBusy',task,`<div id="edgeProgress" role="status">${t('أبقِ اليد متصلة عبر USB حتى انتهاء العملية.','Keep the controller plugged in until this finishes.')}</div><progress class="edgeProgress"></progress>`);
  working=true;
  let msg='';
  try{
   if(kind==='stats'){
    const r=await conn.counters(parseInt(info?.version,16));
    if(token!==epoch)return;
    stats=r;detailsOpen=false;
    msg=t('تمت قراءة العدادات المتاحة.','Available counters loaded.');
   }else if(kind==='read'){
    const rows=[];
    for(let i=0;i<4;i++){
     out('edgeProgress',combo(i)+' · '+(i+1)+' / 4');
     let row;
     try{
      row=await conn.read(i);
      if(row.profile)checkProfile(row.profile);
     }catch(err){
      if(['connection','timeout'].includes(err.message))throw err;
      row={slot:i,error:err.message==='crc'?'crc':'unsupported'};
     }
     if(token!==epoch)return;
     rows.push(row);
    }
    if(rows.slice(1).every(s=>s.error))throw Error('unsupported');
    bound=device;snapshots=rows;uncertain=false;
    drafts=rows.map((s,i)=>s.profile?content(s.profile):initial(i));
    if(rows[selected].error)selected=rows.findIndex(s=>s.slot>0&&!s.error);
    msg=rows.some(s=>s.error)?t('تُركت الخانات غير المعروفة مقفلة.','Unrecognized slots remain locked.'):t('تمت قراءة ملفات اليد.','Profiles loaded from the controller.');
   }else{
    const {expected,next}=params;
    const row=await conn.update(expected,next,x=>remember(x.profile,true,x.slot));
    if(token!==epoch)return;
    snapshots[row.slot]=row;drafts[row.slot]=row.profile?content(row.profile):initial(row.slot);
    msg=next?t('تم الحفظ وتطابقت الإعدادات بعد إعادة القراءة.','Written and verified by reading the slot back.'):t('تأكدنا من إفراغ الخانة. النسخة السابقة في ملفاتي.','Slot cleared and verified. The backup is in My files.');
   }
  }catch(e){
   if(token!==epoch)return;
   if(kind==='stats')stats=null;
   if(kind==='read'||['uncertain','conflict'].includes(e.message))uncertain=!!snapshots;
   msg=message(e);
  }finally{
   if(token===epoch){working=false;close();refresh();if(msg)toast(msg)}
  }
 }
 function reviewWrite(clear){
  if(!custom()||source()?.error)throw Error('readonly');
  if(!requireUsb())return;
  if(!usable()||!source()){
   pop('edgeReadFirst',t('اقرأ الخانات أولًا','Read the slots first'),notice(t('احفظ المسودة محليًا، واقرأ الملفات الحالية، ثم افتح المسودة من «ملفاتي» في الخانة المطلوبة.','Save your draft locally, read the controller profiles, then load the saved draft in the target slot using My files.'))+`<div class="row">${act('local','save',t('حفظ محلي','Save locally'))+act('read','usb',t('قراءة الملفات','Read profiles'))}</div>`);return;
  }
  const expected=source(),next=clear?null:content(checkProfile(edit()));
  if(!clear&&sameSettings(expected.profile,next)){toast(t('الإعدادات مطابقة للملف على اليد.','Already identical to the controller.'));return}
  if(clear&&!expected.profile)throw Error('invalid');
  const title=clear?t('إفراغ هذه الخانة؟','Clear this slot?'):t('تأكيد الكتابة على اليد','Confirm write to controller');
  const body=line(t('الخانة المستهدفة','Target slot'),combo(selected))+line(t('ملف اليد','Current profile'),expected.profile?.name||t('فارغة','Empty'))+
   (clear?'':line(t('الملف الجديد','New profile'),next.name)+line(t('منحنيات L / R','Curves L / R'),next.sticks.map(c=>presetNames[c.preset]).join(' / '))+line('L2 / R2',next.ranges.map(x=>x.map(percent).join('–')+'%').join(' / '))+line(t('الزرّان الخلفيان','Back buttons'),[14,15].map(i=>hasBit(next,disabledBits[i])?'—':physical[next.map[i]]).join(' / ')))+
   notice(t('تغيير دائم لهذه الخانة على اليد. تُحفظ نسخة من الإعدادات السابقة محليًا إن وُجدت. الكتابة تجريبية، احتفظ بنسخة JSON وأبقِ USB متصلًا.','This changes one onboard slot. Existing settings will be backed up in this browser. Writing is experimental. Keep a separate JSON copy and stay connected over USB.'));
  confirm(title,body,clear?t('تأكيد الإفراغ','Confirm removal'):t('تأكيد الحفظ','Confirm write'),()=>run('update',{expected,next}),clear);
 }
 async function action(a){
  if(working)return;
  try{
   if(a==='confirm'){const cb=pending;pending=null;close();if(cb)await cb();return}
   if(a.startsWith('tab-')){
    const next=a.slice(4);
    if(['sticks','triggers','buttons','library','diagnostics'].includes(next)){section=next;refresh()}
    return;
   }
   if(/^slot-[0-3]$/.test(a)){selected=+a.slice(-1);if(section==='diagnostics')section='sticks';refresh();return}
   if(a==='serial'){detailsOpen=!detailsOpen;refresh();return}
   if(a==='stability'){startStability();return}
   if(a==='stats')return await run('stats');
   if(a==='read'){
    if(!requireUsb())return;
    if(drafts.some((s,i)=>i&&!sameSettings(s,snapshots?.[i]?.profile||initial(i)))){
     confirm(t('إعادة تحميل الخانات؟','Reload slots?'),notice(t('ستُستبدل المسودات الحالية بملفات اليد. احفظ أي مسودة تحتاجها محليًا أولًا.','Loading onboard profiles replaces the current drafts. Save any drafts you need locally first.')),t('قراءة الملفات','Read profiles'),()=>run('read'));
    }else await run('read');
    return;
   }
   const [key,value]=a.split('-');
   if(['file','drop','open'].includes(key)){
    const rows=list(),n=+value,r=rows[n];if(!r)return;
    if(key==='file'){download('GameYard-Edge-'+r.at+'.json',r.data);return}
    if(key==='open'){loadDraft(importProfile(r.data,edit()));return}
    confirm(t('حذف النسخة المحلية؟','Delete local copy?'),line(t('الاسم','Name'),r.data.profile.name),t('حذف','Delete'),()=>{
     const updated=list(),pos=updated.findIndex(x=>x.at===r.at);
     if(pos!==-1){updated.splice(pos,1);save('edge.saved.v1',updated);refresh()}
    },true);return;
   }
   if(source()?.error)throw Error('unsupported');
   if(a==='copy'){
    checkProfile(edit());
    pop('edgeCopy',t('نسخ المسودة إلى','Copy draft to'),`<div class="row" dir="ltr">${[1,2,3].filter(i=>i!==selected&&!snapshots?.[i]?.error).map(i=>act('to-'+i,'file',combo(i))).join('')||t('لا توجد خانة متاحة','No available slot')}</div>`);return;
   }
   if(key==='to'){close();loadDraft(edit(),Number(value));return}
   if(!custom())throw Error('readonly');
   if(a==='templates'){
    pop('edgeTemplates',t('قوالب GameYard','GameYard presets'),`<p>${t('اختر نقطة بداية وعدّلها حسب اللعبة. تُفتح كمسودة فقط.','Choose a starting point and fine-tune it for your game. Opens as a draft.')}</p>
    <div class="edgePresets">${[
     ['fps','target',t('تصويب','FPS'),t('دقة أعلى لليمين وضغط زناد أقصر','Precise right stick and short triggers')],
     ['race','speed',t('سباقات','Racing'),t('توجيه ثابت ومدى واسع للزنادين','Steady steering and wide trigger ranges')],
     ['action','wave',t('حركة','Action'),t('استجابة ديناميكية وL3 وR3 بالخلف','Dynamic response and L3 / R3 on the back')],
     ['base','reset',t('أساسي','Standard'),t('استجابة افتراضية والأزرار الخلفية معطلة','Default response and back buttons disabled')]
    ].map(([id,ic,label,desc])=>act('preset-'+id,ic,`<span>${label}<small>${desc}</small></span>`)).join('')}</div>`);return;
   }
   if(key==='preset'){close();loadDraft(presetProfile('GameYard '+value.toUpperCase(),value));return}
   if(a==='revert'){confirm(t('إلغاء التعديلات؟','Discard edits?'),line(t('الخانة','Slot'),combo(selected)),t('تراجع','Discard'),()=>{drafts[selected]=content(original());refresh()});return}
   if(a==='resetMap'){
    const p=edit(),def=blankProfile();p.map=def.map;
    for(const b of disabledBits)if(b!==null&&b!==17&&b!==20)setBit(p,b,hasBit(def,b));setBit(p,31,false);refresh();return;
   }
   if(a==='local'){
    if(!remember(edit()))throw Error('backup');
    close();refresh();toast(t('حُفظت نسخة في «ملفاتي» على هذا المتصفح.','Saved to My files in this browser.'));return;
   }
   if(a==='export'){download('GameYard-Edge-'+selected+'-'+Date.now()+'.json',exportProfile(edit()));return}
   if(a==='write'||a==='remove')reviewWrite(a==='remove');
  }catch(err){toast(message(err))}
 }
 return {html,diagnostics,action,input,upload,paint,observe,stopping,resetDiagnostics,busy:()=>working,onDeviceChange,diagSummary};
}

