import {createEdge} from './edge.js';
import {decodeLive} from './edge-codec.js';
import {boards,adjustment,allowsAdjustment} from './temporary.js';
let calibrationToken=0,calibrating=false,restartRequired=false;
import {blank,settings,validSettings,modelNames,names,family,detect,readPad,decode,packet,products,clamp,adjusted,mapped,circle,trace,circularity,rest,effect} from './core.js';
import {icon,esc,btn,tool,select,slider,title,pct,draw} from './ui.js';
import {padSVG} from './pad.js';
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const out=(id,str)=>{let el=$(id);if(el&&el.textContent!==String(str))el.textContent=str};
const value=id=>$(id)?.value;
const get=(key,d)=>{try{return JSON.parse(localStorage.getItem('gameyard.lab.'+key))??d}catch{return d}};
const save=(key,x)=>{try{localStorage.setItem('gameyard.lab.'+key,JSON.stringify(x));return true}catch{toast(t('تعذّر الحفظ في هذا المتصفح','Browser storage unavailable'));return false}};

let en=get('en',false),page='live',model='ps5',source='none',pads=[],padSignature='',raw=blank(),hid=null,hidFrame=null,hidAt=0,hidRate=0,hidCount=0,hidStart=0,hidInfo=null,seq=0,rawRate=0,lastStamp=null;
let demo=blank(),touches=new Map(),held=new Set(),dialog='',toastTimer,led='#acff32',effectsOn=false,rumbleOn=false;
let lastFrame=0,lastRender=0,lastRateAt=0,frameCount=0,seen=[],down=[],peak=[0,0],dur=[],results={},history=[[],[]],sessionDate=Date.now(),pausedData=null,bench=null,config=settings(),ticket='',notes='',selectedReport=null;
const t=(ar,english)=>en?english:ar;
const real=()=>source!=='none'&&source!=='demo',ready=()=>source!=='none';
const isHid=()=>source==='hid'&&hid?.opened;
const current=()=>pads.find(p=>source==='g'+p.index);
const label=()=>source==='demo'?t('وضع التجربة','Demo mode'):source==='none'?t('غير متصلة','Disconnected'):t('متصلة','Connected');
const side=i=>i?t('العصا اليمنى','Right stick'):t('العصا اليسرى','Left stick');
const keys=()=>Array.from({length:ready()?raw.buttons.length:names(model).length},(_,k)=>names(model)[k]||'B'+k);
const getMap=()=>Object.entries(modelNames).map(([k,v])=>[k,v]);
const actualAxes=()=>config.source.map(i=>raw.axes[i]??0);
const canSticks=()=>config.source.every(i=>i<raw.axes.length)&&new Set(config.source).size===4;
const description=()=>isHid()?modelNames[model]+' · '+(raw.bt?'Bluetooth':'USB'):source==='demo'?modelNames[model]+' · Demo':current()?.id||'—';
const savedList=()=>{let v=get('reports',[]);return Array.isArray(v)?v:[]};
const sub=(id,ic,text)=>btn(id,ic,text,'sub');
const link=(href,label)=>`<a class="btn" href="${href}" target="_blank" rel="noopener noreferrer">${icon('link',17)}${label}</a>`;
function toast(s){
  const box=$('toast');if($('modal').open){$('modal').append(box)}else{document.body.append(box)}
  box.textContent=s;box.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),3900);
}
function close(){
  if(edgeLab.busy())return;
  edgeLab.stopping();
  const wasAdjusting=calibrating;
  if(wasAdjusting){calibrationToken++;restartRequired=true;calibrating=false}
  if(dialog==='rumble')stopMotors();
  if(wasAdjusting)stopHardware();
  
  document.body.append($('toast'));$('toast').classList.remove('show');
  $('modal').close();$('modal').innerHTML='';dialog='';bench=null;clearVirtual();
  if(wasAdjusting)toast(t('أُلغيت المعايرة. أطفئ اليد بالكامل ثم أعد توصيلها قبل أي اختبار.','Adjustment cancelled. Fully power off and reconnect the controller before testing.'));
}
function pop(id,name,body){
  close();dialog=id;$('modal').innerHTML=`<div class="modalHead"><h2 id="modalTitle">${name}</h2>${tool('close','close',t('إغلاق','Close'))}</div><div class="modalBody">${body}</div>`;
  $('modal').showModal();
}
$('modal').addEventListener('cancel',ev=>{ev.preventDefault();close()});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')&&e.clientX){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
function resetReadings(){
  seen=[];down=[];dur=[];peak=[0,0];results={};history=[[],[]];sessionDate=Date.now();selectedReport=null;pausedData=null;
  lastStamp=null;frameCount=0;rawRate=0;lastRateAt=performance.now();lastRender=0;
}
function reloadProfile(){
  const v=get('profile.'+model,null);config=validSettings(v)?v:settings();
}
function changeSource(s){
  if(s===source||(s==='hid'&&!hid?.opened))return;
  if(real()&&(edgeLab.diagSummary()||seen.some(Boolean)||Object.keys(results).length||peak.some(Boolean)||ticket||notes))pausedData=snapshot();
  else pausedData=null;
  const previous=pausedData;
  if(isHid()||rumbleOn)stopHardware();
  if(s==='hid'||source==='hid')edgeLab.onDeviceChange();
  close();source=s;resetReadings();
  if(s==='none'){pausedData=previous;model='ps5';document.documentElement.style.removeProperty('--led')}
  else{notes='';ticket=''}
  if(s==='demo'){demo=blank();demo.buttons=names(model).map(()=>0);raw=demo}
  else if(s==='hid'){model=products[hid.productId];raw=hidFrame||blank()}
  else if(current()){model=detect(current().id);raw=readPad(current())}
  else raw=blank();
  reloadProfile();render();
}
function switchModel(m){
  if(!modelNames[m]||isHid())return;
  model=m;resetReadings();reloadProfile();
  if(source==='demo'){demo=blank();demo.buttons=names(model).map(()=>0);raw=demo}
  render();
}
function pollPads(){
  let list=[];try{list=Array.from(navigator.getGamepads?.()||[]).filter(a=>a?.connected)}catch{}
  const sig=list.map(a=>a.index+'|'+a.id+'|'+a.buttons.length).join('||');
  if(sig!==padSignature){
    if(current()&&!list.find(p=>p.index===current().index&&p.id===current().id))changeSource('none');
    pads=list;padSignature=sig;
    if(pads.length&&source==='none')changeSource('g'+pads[0].index);
    else if(page==='live'&&real())render();
  }else pads=list;
}
function render(){
  document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';
  document.title=t('GameYard | مختبر أيدي التحكم','GameYard | Controller Lab');
  const pages=[['live','pad',t('الفحص المباشر','Live test')],['cal','target',t('المعايرة','Calibration')],['custom','tune',t('التخصيص','Customize')],['studio','tools',t('أدوات PS5','PS5 tools')],['edge','stick',t('ملفات Edge','Edge profiles')],['reports','file',t('التقارير','Reports')]];
  $('top').innerHTML=`<div class="wrap header">
  <button class="brand" dir="ltr" data-act="live" aria-label="GameYard"><img width="43" height="43" src="./gameyard.jpg" alt=""><strong>GAME<span>YARD</span></strong></button>
  <nav aria-label="${t('الأدوات','Tools')}">${pages.map(([id,ic,name])=>`<button data-act="${id}" ${id===(page==='diagnostics'?'studio':page)?'aria-current="page"':''}>${icon(ic,19)}<span class="full">${name}</span><span class="compact">${({live:t('الفحص','Test'),cal:t('المعايرة','Calibrate'),custom:t('التخصيص','Edit'),studio:'PS5',edge:'Edge',reports:t('التقارير','Reports')})[id]}</span></button>`).join('')}</nav>
  <div class="utilities">${tool('help','help',t('دليل الاستخدام','User guide'))}<i></i><button data-act="lang" class="lang" dir="ltr">${icon('globe',18)}${t('EN','عربي')}</button></div></div>`;
  const [head,explain]={
    live:[t('فحص يد التحكم','Controller test'),source==='demo'?t('اسحب العصاتين أو اضغط الأزرار في الرسم. جرّب أيضًا WASD ومفاتيح الاتجاهات.','Drag the sticks or press the buttons on the diagram. Try WASD and the arrow keys.'):real()?description():t('وصّل اليد عبر USB أو Bluetooth واضغط أي زر لبدء الفحص.','Connect over USB or Bluetooth and press any button to begin.')],
    cal:[t('معايرة العصاتين','Stick calibration'),t('قارن الإشارة الأصلية بالقراءة بعد ضبط المركز والمدى والحساسية.','Compare the original input with the adjusted center, range and sensitivity.')],
    custom:[t('تخصيص يد التحكم','Customize controller'),t('جرّب توزيع الأزرار واستجابة الزنادين واحفظ إعداداتك في هذا المتصفح.','Try button assignments and trigger response. Save your preferences in this browser.')],
    studio:[t('أدوات PlayStation','PlayStation tools'),t('اتصال WebHID لأيدي PS5 وPS4، بما فيها DualSense Edge.','Direct WebHID access for DualSense, Edge and DualShock 4.')],
    edge:[t('ملفات DualSense Edge','DualSense Edge profiles'),t('اختر خانة لضبط الاستجابة والأزرار وتجربة التغييرات.','Select a slot to adjust response, assign buttons and preview changes.')],
    diagnostics:[t('الفحص المتقدم','Advanced diagnostics'),t('حالة اليد وسجل الاستخدام على DualSense وDualSense Edge.','Live status and usage history for DualSense and DualSense Edge.')],
    reports:[t('تقارير الفحص','Test reports'),t('احفظ نتائج الصيانة محليًا أو اطبع نسخة للزبون.','Save service results on this device or print a copy for the customer.')]
  }[page];
  const status=`<span class="status ${real()?'active':ready()?'sim':''}"><i></i>${label()}</span>`;
  let primary=['studio','edge','diagnostics'].includes(page)?(hid?btn('release','plug',t('قطع اتصال WebHID','Disconnect WebHID')):btn('pair','usb',t('اتصال WebHID','Connect WebHID'),'lime')):btn('connect','plug',real()?t('إدارة الاتصال','Manage devices'):t('توصيل يد التحكم','Connect controller'),'lime');
  let extra=source==='demo'?btn('demo','stop',t('إنهاء التجربة','End demo')):!ready()&&page!=='studio'&&page!=='reports'?btn('demo','play',t('وضع التجربة','Demo mode')):real()&&page==='live'?btn('reset','reset',t('تصفير','Reset')):'';
  if(page==='edge'||page==='diagnostics'){
   if(hid&&!isHid())primary=btn('useHid','plug',t('استخدام يد WebHID','Use WebHID device'),'lime');
   extra=page==='edge'?btn('edge-read','file',t('قراءة الملفات','Read profiles'),isHid()?'lime':''):btn('edge','stick',t('ملفات Edge','Edge profiles'));
  }
  if(page==='reports'){primary=btn('print','print',t('طباعة / PDF','Print / PDF'),'lime');extra=btn('export','download','JSON')}
  const chooser=real()&&pads.length+Number(!!hid)>1?select('device',deviceOptions(),source,t('الأيدي المتصلة','Controllers')):'';
  let body=({live:livePage,cal:calPage,custom:customPage,studio:studioPage,edge:edgeLab.html,diagnostics:edgeLab.diagnostics,reports:reportsPage})[page]();
  $('main').innerHTML=`<div class="wrap"><div class="intro"><div class="introText"><div class="headline"><h1>${head}</h1>${status}</div><p id="description" dir="auto">${esc(explain)}</p></div>
  <div class="actions">${primary}${extra}</div></div>${chooser?'<div class="devices">'+chooser+'</div>':''}${body}</div>`;
  $('foot').innerHTML=`<div class="wrap bottom"><span>${icon('lock',15)}${t('تُعالَج بيانات اليد على جهازك فقط','Controller data stays on this device')}</span><div><button data-act="help">${t('دليل الاستخدام','Guide')}</button><button data-act="links">${t('مشاريع GitHub','GitHub projects')}</button><a dir="ltr" href="../labs/#labs" class="green">GameYard Labs</a></div></div>`;
  const nav=document.querySelector('nav'),tab=nav.querySelector('[aria-current]');
  if(tab&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=tab.getBoundingClientRect().left+tab.offsetWidth/2-window.innerWidth/2;
  lastRender=0;history=[[],[]];paint(performance.now(),true);
}
function deviceOptions(){
  return [...pads.map(a=>['g'+a.index,'#'+(a.index+1)+' · '+a.id]),...(hid?[['hid','WebHID · '+modelNames[products[hid.productId]]]]:[])];
}
function axisCard(i){
 const k=names(model),letter=i?'R':'L';
 return `<section class="card gauge g${i}">
   <div class="gaugeHead"><h2>${side(i)}</h2><kbd id="click${i}">${k[10+i]}</kbd></div>
   <canvas id="g${i}" width="400" height="400" data-stick="${i}" aria-label="${side(i)}"></canvas>
   <div class="coords" dir="ltr"><span>X <b id="a${2*i}">0.000</b></span><i></i><span>Y <b id="a${2*i+1}">0.000</b></span></div>
   <div class="trigger" dir="ltr"><div><strong>${k[6+i]}</strong><b id="trig${i}">0%</b></div><div class="track"><div id="fill${i}"></div></div></div>
 </section>`;
}
function livePage(){
 const list=[
 ['drift','target',t('اختبار الانحراف','Drift test'),t('قياس ثبات العصاتين','Measure drift at rest')],
 ['round','circle',t('اختبار الدائرة','Circularity test'),t('فحص دقة الدوران','Check the outer range')],
 ['rumble','rumble',t('اختبار الاهتزاز','Vibration test'),t('تشغيل المحرّكين','Test both motors')],
 ['triggers','speed',t('اختبار الزنادين','Trigger test'),t('قياس مدى الضغط','Measure trigger travel')]
 ];
 const sys={ps5:'PS5',edge:'PS5',ps4:'PS4',xbox:'Xbox',switch:'Switch',other:'USB / BT'}[model],name=modelNames[model];
 return `<div class="bench" id="bench">${axisCard(0)}
 <section class="card stage">
 <div class="stageHead" dir="ltr"><div class="model">${icon('pad',21)}
 ${isHid()?esc(name):select('model',getMap(),model,t('رسم يد التحكم','Diagram model'))}
 ${name!==sys?'<em>'+sys+'</em>':''}</div>
 ${tool('expand','expand',t('تكبير العرض','Expand view'))}</div>
 <div class="drawing">${padSVG(model)}</div>
 <div class="telemetry">
 <span title="${t('الأزرار التي اختبرتها','Buttons tested')}">${icon('buttons',17)}<span>${t('الأزرار','Buttons')}</span><b dir="ltr" id="total">0 / ${keys().length}</b></span>
 <span title="${t('تحديثات يرصدها المتصفح وليست سرعة منفذ USB','Updates observed in this browser, not USB polling rate')}">${icon('wave',18)}<span>${t('التحديث','Updates')}</span><b dir="ltr" id="hz">— Hz</b></span>
 <span>${icon('battery',20)}<span>${t('البطارية','Battery')}</span><b dir="ltr" id="power">—</b></span>
 </div>
 </section>${axisCard(1)}</div>
 ${current()?.mapping!==undefined&&current().mapping!=='standard'?notice(t('توزيع هذه اليد غير قياسي. راجع أرقام المدخلات الخام واضبط ترتيب المحاور من التخصيص.','Non-standard mapping. Check the raw channels and assign axes in Customize.')):''}
 <div class="sectionTitle"><h2>${t('اختبارات سريعة','Quick tests')}</h2>${sub('reset','reset',t('تصفير القراءات','Reset readings'))}</div>
 <div class="quick">${list.map(([id,ic,label,hint])=>`<button data-act="${id}" class="card shortcut"><span class="tile">${icon(ic,26)}</span><span><strong>${label}</strong><small id="${id}Result">${hint}</small></span>${icon('play',15)}</button>`).join('')}</div>
 <div class="sectionTitle"><h2>${t('فحص الأزرار','Button test')}</h2><div class="legend"><i></i>${t('تم اختباره','Tested')}<i></i>${t('مضغوط','Pressed')}</div></div>
 <section class="card box"><div class="keygrid" dir="ltr">${keys().map((x,i)=>`<button class="key" data-key="${i}" title="${t('عدد الضغطات وآخر مدة ضغط','Presses and last hold time')}"><small>B${i}</small><strong>${esc(x)}</strong><span id="count${i}">0</span><small id="hold${i}">— ms</small></button>`).join('')}</div>
 <details><summary>${t('جميع المحاور والأزرار بالقيم الخام','All raw axes and buttons')}</summary><div id="rawGrid" dir="ltr"></div></details></section>`;
}
const notice=str=>`<div class="notice">${icon('info',19)}<span>${str}</span></div>`;
const saveTools=()=>`<div class="row saveBar">${btn('save','save',t('حفظ الإعدادات','Save settings'),'lime')+btn('default','reset',t('القيم الافتراضية','Defaults'))+btn('download','download',t('تصدير الإعدادات','Export settings'))}<label class="btn file">${icon('file',18)}${t('استيراد','Import')}<input type="file" id="upload" accept="application/json,.json"></label></div>`;
const previewNotice=()=>notice(t('إعدادات تبويب التخصيص للمعاينة داخل الموقع فقط. لتغيير قراءة اليد مؤقتًا، استخدم خيار المعايرة على اليد عبر USB.','Customize settings only affect this preview. The separate USB calibration option can temporarily adjust the controller itself.'));
function calPage(){
  return previewNotice()+`<div class="cols calcols">${[0,1].map((i)=>`<section class="card box">${title('stick',side(i))}
    <div class="calgraph"><canvas width="400" height="400" id="cal${i}" data-stick="${i}"></canvas><div class="pairs">
    <span class="blue">${t('قبل','Before')}</span><b dir="ltr" id="pre${i}"></b><span class="green">${t('بعد','After')}</span><b dir="ltr" id="post${i}"></b><small>${t('المركز المحفوظ','Center offset')}</small><b dir="ltr">${xy(config.offset,i)}</b></div></div>
    ${slider('dead'+i,t('المنطقة الميتة','Dead zone'),config.dead[i],0,40)}
    ${slider('gain'+i,t('الحساسية','Sensitivity'),config.gain[i],50,180)}
    ${slider('curve'+i,t('منحنى الاستجابة','Response curve'),config.curve[i],50,200)}
    <div class="row">${[2*i,2*i+1].map(j=>`<label><input id="flip${j}" type="checkbox" ${config.flip[j]?'checked':''}> ${t('عكس','Invert')} ${j%2?'Y':'X'}</label>`).join('')}</div></section>`).join('')}</div>
    <section class="card box space">${title('target',t('التقاط المركز والمدى','Capture center and range'))}
    <p>${t('ابدأ بالمركز واترك العصاتين دون لمس. عند قياس المدى مرّر كل عصا حول الحافة ببطء حتى تكتمل الدائرتان.','Release both sticks for the center test. For range, slowly sweep each around its edge to complete both circles.')}</p>
    <div class="row">${btn('center','target',t('ضبط المركز','Set center'))+btn('range','circle',t('ضبط المدى','Set range'))}</div>
    ${saveTools()}</section>
    <section class="card box space">${title('usb',t('المعايرة على اليد نفسها','On-device calibration'))}
    <p>${t('معايرة مؤقتة ليد DualSense العادية عبر USB حتى إيقاف اليد بالكامل. تتطلب إصدارًا ولوحة مدعومين والتحقق من وضع المعايرة المؤقتة.','Temporary adjustment for standard DualSense over USB until the controller powers off. Requires a supported board, firmware and confirmed temporary mode.')}</p>
    <div class="row">${!isHid()?btn(hid?'useHid':'pair','usb',t('اتصال WebHID','Connect WebHID'),'lime'):''}${btn('usb-center','target',t('معايرة المركز مؤقتًا','Temporary center'))+btn('usb-range','circle',t('معايرة المدى مؤقتًا','Temporary range'))}</div>
    <h3>${t('خيارات المعايرة الإضافية','More calibration options')}</h3><p>${t('للأيدي المدعومة من Sony، افتح أداة DualShock Tools الخارجية من كمبيوتر بكابل USB. افصل اتصال WebHID هنا أولًا وجرّب المعايرة المؤقتة قبل أي حفظ دائم. الكتابة الخاطئة قد تضر بإعدادات اليد.','For compatible Sony pads, use DualShock Tools on a computer with a USB data cable. Disconnect WebHID here first. Try temporary calibration before saving. Incorrect writes can damage your settings.')}</p><div class="row">${hid?btn('release','plug',t('قطع الاتصال','Disconnect')):''}${link('https://dualshock-tools.github.io/','DualShock Tools')}</div></section>`;
}
function customPage(){
  const list=keys().map((s,i)=>[i,'B'+i+' · '+s]);
  let axes=Array.from({length:Math.max(4,raw.axes.length)},(_,i)=>[i,'Axis '+i]);
  return previewNotice()+`<div class="cols">
  <section class="card box">${title('tune',t('ترتيب المحاور','Axis assignment'))}<div class="assign" dir="ltr">${['LX','LY','RX','RY'].map((s,i)=>`<div><b>${s}</b>${select('axis'+i,axes,config.source[i],s)}</div>`).join('')}</div>
  <div class="pairs" dir="ltr"><b id="axesPreview"></b></div><p>${t('طابق كل محور مع رقمه في قائمة القيم الخام في الفحص المباشر.','Match each axis to its raw index on the Live test page.')}</p></section>
  <section class="card box">${title('speed',t('استجابة الزنادين','Trigger response'))}
  ${[0,1].map(i=>`<div class="trigger" dir="ltr"><div><strong>${names(model)[6+i]}</strong><b id="trig${i}"></b></div><div class="track"><div id="fill${i}"></div></div></div><div class="twins">${slider('trigStart'+i,t('بداية الضغط','Start'),config.trig[i],0,40)+slider('trigEnd'+i,t('الحد الأعلى','Max'),config.ends[i],50,100)}</div>`).join('')}</section></div>
  <section class="card box space">${title('buttons',t('توزيع الأزرار','Button mapping'))}<p>${t('اختر وظيفة لكل زر. اضغط الزر لمعاينة الوظيفة في الشريط التالي.','Assign a function to each button, then press it to preview the result.')}</p>
  <div class="mapPreview" id="mapPreview" dir="ltr">—</div><div class="assign" dir="ltr">${keys().map((s,i)=>`<div><b data-key="${i}">${esc(s)}</b>${select('map'+i,list,config.map[i]??i,s)}</div>`).join('')}</div>
  ${saveTools()}</section>`;
}


function studioPage(){
 const direct=isHid(),old=direct&&model==='ps4',mode=direct&&hidFrame;
 const opt=[['off',t('دون مقاومة','Off')],['wall',t('مقاومة ثابتة','Resistance')],['click',t('نقرة','Click')]];
 return `${!navigator.hid?notice(t('هذا المتصفح لا يدعم WebHID. افتح الموقع على الكمبيوتر في Chrome أو Edge. تبقى اختبارات المتصفح متاحة بحسب الجهاز.','WebHID unavailable. Use desktop Chrome or Edge. Standard tests still depend on your device.')):!direct?notice(t('وصّل يد Sony بكابل بيانات، واضغط اتصال WebHID ثم اختر اليد. التأثيرات مؤقتة وتحتاج إلى إذن منك.','Attach a Sony controller with a data cable. Click Connect WebHID and select the device. Effects are temporary and require permission.')):''}
 ${hid&&!direct?btn('useHid','plug',t('استخدام يد WebHID','Use WebHID device'),'lime'):''}
 <div class="studioShortcuts">
 <button class="card" data-act="diagnostics">${icon('wave',25)}<span><strong>${t('الفحص المتقدم','Advanced diagnostics')}</strong><small>${t('حالة الشحن والصوت وعدادات الاستخدام','Power, audio and usage counters')}</small></span>${icon('down',17)}</button>
 <button class="card" data-act="edge">${icon('stick',25)}<span><strong>${t('ملفات DualSense Edge','DualSense Edge profiles')}</strong><small>${t('الاستجابة والأزرار الخلفية والحفظ على اليد','Curves, back buttons and onboard profiles')}</small></span>${icon('down',17)}</button>
 </div>
 <div class="cols space">
 <section class="card box">${title('usb',t('معلومات اليد','Controller info'))}
 ${line(t('الموديل','Model'),direct?modelNames[model]:'—')}
 ${line(t('طريقة الاتصال','Transport'),mode?raw.bt?'Bluetooth':'USB':'—')}
 ${line(t('البطارية التقريبية','Estimated battery'),'—','batteryInfo')}
 ${line(t('تقارير الإدخال','Input reports'),'—','hidRate')}
 ${line('VID / PID',direct?'054C / '+hex(hid.productId):'—')}
 ${line(t('اللوحة المتوقعة','Board estimate'),direct?hidInfo?.board||'—':'—','boardInfo')}
 ${line(t('إصدار التحديث','Update version'),direct?hidInfo?.version||'—':'—','updateInfo')}
 ${line(t('تاريخ البناء','Build date'),direct?hidInfo?.build||'—':'—','buildInfo')}
 <div class="row">${btn('rumble','rumble',t('فحص الاهتزاز','Test vibration'))+btn('tone','audio',t('نغمة اختبار','Test tone'))}</div>
 <small>${t('النغمة تستخدم مخرج صوت النظام المحدد. اختر سماعة اليد من إعدادات النظام أولًا.','Tone uses the current system output. Select the controller speaker in system settings first.')}</small></section>
 <section class="card box">${title('light',t('إضاءة اليد','Controller lighting'))}
 <p>${t('اختر لون شريط الإضاءة والسطوع ثم طبّق التغيير.','Choose a light bar color and brightness, then apply.')}</p>
 <div class="lights row"><input type="color" value="${led}" id="led" aria-label="RGB"><span>${['#acff32','#2979ff','#00dfed','#db64ff','#ff5050','#ffb52d','#ffffff'].map(c=>`<button style="--sw:${c}" class="swatch" data-color="${c}" aria-label="${c}"></button>`).join('')}</span></div>
 ${slider('brightness',t('سطوع الشريط','Brightness'),70)}
 ${old?'':`<label class="text">${t('مؤشر اللاعب','Player indicator')}${select('players',[[0,t('إطفاء','Off')],[4,'1'],[10,'2'],[21,'3'],[27,'4'],[31,t('الكل','All')]],4,'LED')}</label>
 <label><input type="checkbox" id="mic"> ${t('ضوء زر الميكروفون فقط','Microphone button LED only')}</label>`}
 <div class="row">${btn('lights','light',t('تطبيق الإضاءة','Apply lights'),'lime')+btn('dark','stop',t('إطفاء','Turn off'))}</div></section>
 <section class="card box">${title('touch',t('لوحة اللمس','Touchpad'))}
 <div id="touchArea"><i hidden></i><i hidden></i></div>
 ${line(t('نقاط اللمس','Contact points'),'—','fingers')}
 </section>
 <section class="card box">${title('wave',t('حساسات الحركة','Motion sensors'))}
 <canvas id="motion" width="600" height="220"></canvas>
 ${line(t('الدوران','Gyroscope'),'—','gyro')+line(t('التسارع','Accelerometer'),'—','accel')}<small>${t('قيم خام للمحاور X وY وZ، والرسم يعرض الدوران.','Raw X, Y, Z counts. Graph shows gyroscope data.')}</small></section>
 </div>
 ${old?'':`<section class="card box space">${title('tune',t('الزنادان التكيفيان · PS5','Adaptive triggers · PS5'))}<p>${t('اختبار مدته خمس ثوانٍ. ابدأ بقوة منخفضة واترك الزنادين قبل التشغيل.','Five-second test. Start at low strength and release the triggers first.')}</p>
 <div class="cols sides">${[0,1].map(i=>`<div><div class="line"><b>${i?'R2':'L2'}</b>${select('fx'+i,opt,'wall',i?'R2':'L2')}</div>${slider('force'+i,t('القوة','Strength'),2,1,8,'')+slider('start'+i,t('بداية التأثير','Effect start'),30,20,70,'%',10)}</div>`).join('')}</div>
 <div class="row">${btn('adapt','play',t('تجربة المقاومة','Test effects'),'lime')+btn('off','stop',t('إيقاف التأثيرات','Stop effects'))}</div></section>`}
 `;
}
const hex=n=>n.toString(16).toUpperCase().padStart(4,'0');
const line=(l,v,id='')=>`<div class="line"><span>${esc(l)}</span><b dir="auto" ${id?'id="'+id+'"':''}>${esc(v)}</b></div>`;
const xy=(a,i)=>[a[2*i],a[2*i+1]].map(x=>Number.isFinite(x)?x.toFixed(3):'—').join('  /  ');
const batteryText=()=>raw.battery===null?'—':(raw.charging?'+ ':'')+raw.battery+'%';
let motionHistory=[],rumbleTimer,effectTimer,pairing=false;
const needHid=()=>{if(isHid()&&hidFrame&&performance.now()-hidAt<1500)return true;
 toast(t('يلزم اتصال WebHID نشط. استخدم كابل بيانات واضغط زرًا في اليد.','An active WebHID connection is required. Try a USB data cable and press a button.'));return false};
async function pair(){
 if(!navigator.hid||!isSecureContext){pop('unsupported','WebHID',notice(t('استخدم Chrome أو Edge على كمبيوتر واتصال HTTPS. لا يدعم Safari على iPhone هذا الاتصال.','Use desktop Chrome or Edge over HTTPS. WebHID is unavailable in Safari on iPhone.'))+btn('connect','pad',t('الفحص العادي','Standard test')));return}
 if(hid){changeSource('hid');close();return}
 if(pairing)return;pairing=true;let device;
 try{
  [device]=await navigator.hid.requestDevice({filters:Object.keys(products).map(n=>({vendorId:0x054c,productId:+n}))});
  if(!device){toast(t('لم يتم اختيار يد.','No controller selected.'));return}
  if(!products[device.productId]||device.vendorId!==0x054c)throw Error('unsupported');
  if(!device.opened)await device.open();
  hid=device;hidFrame=null;hidAt=hidRate=hidCount=seq=0;hidStart=performance.now();hidInfo=null;motionHistory=[];
  device.oninputreport=ev=>{
   if(device!==hid)return;
   const frame=decode(products[device.productId],ev.reportId,ev.data);
   if(!frame)return;
   frame.advanced=decodeLive(products[device.productId],ev.reportId,ev.data);
   hidFrame=frame;hidAt=performance.now();hidCount++;edgeLab.observe(frame,hidAt);
   if(hidAt-hidStart>=800){hidRate=Math.round(1000*hidCount/(hidAt-hidStart));hidCount=0;hidStart=hidAt}
  };
  const isDS4=products[device.productId]==='ps4';
  const wireless=device.collections?.some(c=>c.inputReports?.some(r=>r.reportId===(isDS4?17:49)));
  if(wireless)device.receiveFeatureReport(5).catch(()=>{});
  if(!isDS4)device.receiveFeatureReport(32).then(view=>{
    if(device!==hid||view.byteLength!==64||view.getUint8(0)!==32)return;
    const build=new TextDecoder().decode(new Uint8Array(view.buffer,view.byteOffset+1,11)).replace(/\0/g,'').trim();
    hidInfo={board:boards[view.getUint8(25)],version:hex(view.getUint16(44,true)),build:/^[ A-Za-z0-9]{8,11}$/.test(build)?build:'—'};
    if(isHid()){out('boardInfo',hidInfo.board||'—');out('buildInfo',hidInfo.build);out('updateInfo',hidInfo.version)}
  }).catch(()=>{});
  changeSource('hid');close();toast(t('تم فتح اتصال WebHID. اضغط أي زر.','WebHID open. Press a button.'));
  setTimeout(()=>{if(hid===device&&!hidFrame)toast(t('لا توجد تقارير كاملة. جرّب كابل USB للبيانات وأغلق برامج التحكم الأخرى.','No full reports received. Try USB and close other controller apps.'))},3000);
 }catch(e){
  if(device?.opened&&device!==hid)device.close().catch(()=>{});
  toast(t('تعذّر فتح اليد. تحقق من الإذن وأغلق البرامج الأخرى ثم جرّب USB.','Could not open controller. Check permissions, close other apps and try USB.'));
 }finally{pairing=false}
}
async function release(){
 let device=hid;if(!device)return;
 stopHardware();
 if(source==='hid')changeSource('none');
 hid=null;hidFrame=null;hidInfo=null;device.oninputreport=null;
 try{if(device.opened)await device.close()}catch{}
 padSignature='';pollPads();render();
}
navigator.hid?.addEventListener('disconnect',e=>{if(e.device===hid){release();toast(t('انقطع اتصال اليد','Device disconnected'))}});
async function send(opts){
 const device=hid;
 if(!device?.opened||!hidFrame)throw Error('No HID report');
 const size=device.collections?.flatMap(c=>c.outputReports||[]).find(r=>r.reportId===2)?.items?.reduce((s,v)=>s+v.reportCount*v.reportSize,0)/8;
 const {id,data}=packet(products[device.productId],hidFrame.bt,seq++,opts,size);
 await device.sendReport(id,data);
}
const failed=()=>toast(t('تعذّر إرسال الأمر. تأكد من الاتصال وجرّب USB.','Command failed. Check the connection and try USB.'));
async function lighting(dark=false){
 if(!needHid())return;
 const rgb=[1,3,5].map(j=>dark?0:Math.round(parseInt(value('led').slice(j,j+2),16)*Number(value('brightness'))/100));
 try{
  await send({rgb,mic:!dark&&$('mic')?.checked,players:dark?0:Number(value('players')||0)});
  led=value('led');document.documentElement.style.setProperty('--led','rgb('+rgb.join(',')+')');
  toast(t('أُرسل أمر الإضاءة. تحقق من اليد.','Light command sent. Check the controller.'));
 }catch{failed()}
}
async function adaptive(){
 if(!needHid()||model==='ps4')return;
 const fx=i=>effect(value('fx'+i),Number(value('start'+i))/10,+value('force'+i));
 if(raw.buttons[6]>.04||raw.buttons[7]>.04){toast(t('حرّر الزنادين أولًا','Release both triggers first'));return}
 try{
  effectsOn=true;clearTimeout(effectTimer);effectTimer=setTimeout(stopEffects,5000);
  await send({left:fx(0),right:fx(1)});
  toast(t('أُرسل التأثير لخمس ثوانٍ.','Five-second effect sent.'));
 }catch{stopEffects();failed()}
}
function stopEffects(){
 clearTimeout(effectTimer);
 if(effectsOn&&hid){const off=effect('off');send({left:off,right:off}).catch(failed)}
 effectsOn=false;
}
function stopMotors(){
 clearTimeout(rumbleTimer);
 if(rumbleOn){
  if(isHid())send({motors:[0,0]}).catch(failed);
  else try{current()?.vibrationActuator?.reset()?.catch(()=>{})}catch{}
  rumbleOn=false;
 }
}
function stopHardware(){stopMotors();stopEffects()}
async function rumble(){
 const weak=Number(value('weak'))/100,strong=Number(value('strong'))/100,ms=+value('duration');
 if(!strong&&!weak){toast(t('اختر قوة أكبر من صفر','Set motor strength above zero'));return}
 if(!real())return;
 stopMotors();const pad=current(),act=pad?.vibrationActuator||pad?.hapticActuators?.[0];
 try{
  rumbleOn=true;
  if(isHid()){
   if(!needHid()){rumbleOn=false;return}
   rumbleTimer=setTimeout(stopMotors,ms);
   await send({motors:[Math.round(255*weak),Math.round(255*strong)]});
  }else if(act?.playEffect){
   const status=await act.playEffect('dual-rumble',{startDelay:0,duration:ms,weakMagnitude:weak,strongMagnitude:strong});
   if(status==='preempted')return;rumbleOn=false;
  }else if(act?.pulse){await act.pulse(Math.max(strong,weak),ms);rumbleOn=false}
  else throw Error();
  if(dialog==='rumble')out('feel',t('هل شعرت بالاهتزاز؟ سجّل النتيجة أدناه.','Did you feel vibration? Record the result below.'));
 }catch{
  stopMotors();toast(t('الاهتزاز غير متاح لهذا الاتصال. ليد Sony جرّب WebHID.','No vibration support over this connection. For Sony, try WebHID.'));
 }
}
async function tone(){
 try{
  const ctx=new AudioContext();await ctx.resume();
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(.09,ctx.currentTime+.05);gain.gain.linearRampToValueAtTime(0,ctx.currentTime+.55);
  osc.frequency.value=440;osc.connect(gain).connect(ctx.destination);osc.onended=()=>ctx.close();osc.start();osc.stop(ctx.currentTime+.6);
 }catch{toast(t('الصوت غير متاح','Audio unavailable'))}
}
function studioPaint(){
 if(!isHid()||!hidFrame)return;
 out('batteryInfo',batteryText());out('hidRate',hidRate?hidRate+' Hz':'—');
 out('fingers',raw.touch.length?raw.touch.map(v=>Math.round(v.x*100)+'%, '+Math.round(v.y*100)+'%').join(' · '):'0');
 all('#touchArea i').forEach((el,i)=>{let p=raw.touch[i];el.hidden=!p;if(p){el.style.left=p.x*100+'%';el.style.top=p.y*100+'%'}});
 const m=raw.motion;if(!m)return;
 out('gyro',m.slice(0,3).join(' / '));out('accel',m.slice(3).join(' / '));
 motionHistory.push(m);if(motionHistory.length>150)motionHistory.shift();
 let c=$('motion').getContext('2d');c.clearRect(0,0,600,220);
 c.strokeStyle='#414852';c.beginPath();for(let y=10;y<220;y+=50){c.moveTo(0,y);c.lineTo(600,y)}c.stroke();
 ['#b4fd38','#60bdff','#ffb150'].forEach((color,k)=>{
  c.beginPath();c.strokeStyle=color;c.lineWidth=3;
  motionHistory.forEach((s,i)=>c.lineTo(600-4*(motionHistory.length-1-i),110-clamp(s[k]/5500,-1,1)*99));c.stroke();
 });
}


function needDevice(){if(!ready()){connect();return false}return true}
function startTest(kind){
 if(!needDevice()||(isHid()&&!needHid()))return;
 const isRange=kind==='range',round=isRange||kind==='round',isCenter=kind==='center';
 if(kind==='rumble'){
  pop(kind,t('اختبار الاهتزاز','Vibration test'),source==='demo'?notice(t('الاهتزاز يحتاج إلى يد حقيقية.','Connect a real controller to test the motors.'))+btn('connect','plug',t('توصيل يد','Connect')):`<p>${t('شغّل كل محرك على حدة بتصفير الآخر، ثم جرّبهما معًا.','Set one motor to zero to isolate the other. Then try both.')}</p>
  ${slider('strong',t('المحرّك القوي','Strong motor'),50)+slider('weak',t('المحرّك الخفيف','Weak motor'),40)+slider('duration',t('مدة التشغيل','Duration'),600,100,2000,' ms',100)}
  <div class="row">${btn('buzz','play',t('تشغيل','Start'),'lime')+btn('silence','stop',t('إيقاف','Stop'))}</div>
  <p id="feel">${t('تأكيد النتيجة يدوي. لا يستطيع المتصفح قياس قوة الاهتزاز الفعلية.','Confirm the result by hand. The browser cannot measure actual motor strength.')}</p><div class="row">${btn('felt','check',t('شعرت به','Felt it'))+btn('missed','close',t('لم أشعر به','No vibration'))}</div>`);
  return;
 }
 if(kind==='triggers'){
  if(raw.buttons.length<8){toast(t('لا يتوفر الزران B6 وB7 في هذه اليد.','This device does not expose B6 and B7.'));return}
  pop(kind,t('اختبار الزنادين','Trigger test'),`<p>${t('اضغط كل زناد بالتدريج حتى النهاية ثم اتركه بالكامل.','Slowly squeeze and fully release each trigger.')}</p>
    ${[0,1].map(i=>`<div class="trigger" dir="ltr"><div><strong>${names(model)[6+i]}</strong><b id="tt${i}"></b></div><div class="track"><div id="tb${i}"></div></div></div>
    ${source==='demo'?slider('demoTrigger'+i,t('حرّك للتجربة','Simulate'),0):''}
    ${line(t('النطاق المرصود','Observed range'),'—','minmax'+i)}`).join('')}
    <div class="row">${btn('done','check',t('تسجيل القياس','Record readings'),'lime')+btn(kind,'reset',t('إعادة','Retry'))}</div>`);
  bench={kind,lo:[1,1],hi:[0,0]};return;
 }
 if(!canSticks()){toast(t('يلزم أربعة محاور مختلفة. تحقق من ترتيب المحاور في التخصيص.','Four distinct axes are required. Check Customize.'));return}
 let label=round?isRange?t('ضبط المدى','Capture range'):t('اختبار الدائرة','Circularity test'):isCenter?t('ضبط المركز','Capture center'):t('اختبار الانحراف','Drift test');
 let hint=round?t('حرّك كل عصا ببطء حول الحافة الخارجية. أكمل كل القطاعات حتى تظهر نسبة الخطأ.','Roll each stick slowly around the outer edge. Complete every sector to see radial error.'):t('اترك العصاتين دون لمس. نأخذ عيّنات لمدة 3 ثوانٍ لحساب الانحراف والاهتزاز حول المركز.','Release both sticks. A three-second sample measures the resting offset and noise.');
 pop(kind,label,`<p>${hint}</p>${source==='demo'?notice(t('محاكاة فقط. اسحب من مركز كل دائرة أو حرّك العصاتين بالمفاتيح.','Simulation only. Drag each dial or use keyboard controls.')):''}
 <div class="twins sides">${[0,1].map(i=>`<div>${side(i)}<canvas data-stick="${i}" id="test${i}" width="400" height="400"></canvas><b dir="ltr" id="measure${i}">—</b><small id="detail${i}"></small></div>`).join('')}</div>
 <progress value="0" max="1" id="progress"></progress><p id="testMsg">${round?t('تظهر نتيجة كل عصا عند اكتمال 48 قطاعًا.','Each stick needs all 48 sectors.'):t('اضغط ابدأ ثم اترك اليد ثابتة.','Press start and leave the pad still.')}</p>
 <div class="row">${round?btn('done','check',isRange?t('تطبيق المدى','Apply range'):t('تسجيل القياس','Record readings'),'lime'):btn('run','play',t('ابدأ القياس','Start test'),'lime')}${btn(kind,'reset',t('إعادة','Retry'))}</div>`);
 bench={kind,round,isRange,isCenter,zones:[circle(),circle()],samples:[],lo:[1,1,1,1],hi:[-1,-1,-1,-1],start:0,complete:false};
}
function sample(a,now){
 const b=bench;if(!b||b.complete)return;
 if(isHid()&&(!hidFrame||now-hidAt>500)){toast(t('توقفت بيانات اليد. أعد الاتصال.','Reports stopped. Reconnect the controller.'));out('testMsg',t('توقفت بيانات اليد. تحقق من الاتصال وأعد الاختبار.','Controller reports stopped. Check connection and retry.'));b.complete=true;return}
 if(b.kind==='triggers'){
  for(let i=0;i<2;i++){
   const v=raw.buttons[6+i]||0;b.lo[i]=Math.min(b.lo[i],v);b.hi[i]=Math.max(b.hi[i],v);
   out('tt'+i,pct(v));$('tb'+i).style.width=pct(v);out('minmax'+i,pct(b.lo[i])+' – '+pct(b.hi[i]));
  }return;
 }
 if(b.round){
  a.forEach((n,i)=>{b.hi[i]=Math.max(b.hi[i],n);b.lo[i]=Math.min(b.lo[i],n)});
  let total=0;
  for(let j=0;j<2;j++){
   trace(b.zones[j],a[j*2],a[2*j+1]);
   let r=circularity(b.zones[j]);total+=r.coverage;
   out('measure'+j,pct(r.coverage,0));out('detail'+j,r.error===null?t('تغطية','Coverage'):t('خطأ شعاعي ','Radial error ')+pct(r.error));
  }
  $('progress').value=total/2;
 }else if(b.start){
  b.samples.push(a);$('progress').value=clamp((now-b.start)/3000);
  out('testMsg',t('جارٍ القياس… اترك العصاتين.','Sampling… keep both sticks still.'));
  if(now-b.start>=3000){
   b.complete=true;const measure=[rest(b.samples,0),rest(b.samples,2)];
   if(b.samples.length<35){out('testMsg',t('لم تصل عيّنات كافية. أبقِ الصفحة في الواجهة ثم أعد الاختبار.','Too few samples. Keep this tab active and retry.'));return}
   const moved=measure.some(m=>m.peak>.32||m.noise>.08);
   if(b.isCenter&&(moved||measure.some(m=>m.noise>.02||m.bias>.25))){
     out('testMsg',t('القراءة غير مستقرة أو بعيدة عن المركز. لم تُطبّق تغييرات. افحص العصاتين ثم أعد القياس.','Unstable or large offset. Nothing applied. Inspect the sticks and retry.'));return;
   }
   measure.forEach((m,i)=>{out('measure'+i,pct(m.bias,2));out('detail'+i,t('تذبذب ','Noise ')+pct(m.noise,2))});
   if(b.isCenter){
     config.offset=measure.flatMap(m=>[m.x,m.y]);out('testMsg',t('طُبّق المركز في المعاينة. أغلق النافذة ثم احفظ الإعدادات للاحتفاظ به.','Center applied to the preview. Close and save settings to keep it.'));
   }else{
     results.drift=measure;results.unsteady=moved;
     out('testMsg',moved?t('سجّلنا انحرافًا كبيرًا أو حركة أثناء القياس. كرّر الاختبار دون لمس العصاتين للتأكد.','Large offset or movement recorded. Repeat with both sticks released to confirm.'):t('النتيجة هي بُعد متوسط موضع العصا عن المركز. قارنها بالمنطقة الميتة للعبتك.','This is the mean position’s distance from center. Compare it with your game’s dead zone.'));
     markResults();
   }
   $('modal').querySelector('.row').insertAdjacentHTML('afterbegin',btn('finish','check',t('تم','Done'),'lime'));
  }
 }
 for(let i=0;i<2;i++){
  draw($('test'+i),a[i*2],a[i*2+1],history[i],b.round?b.zones[i]:null);
  if(!b.complete&&!b.round)out('measure'+i,pct(Math.hypot(a[i*2],a[i*2+1]),2));
 }
}
function recordPartial(message){
 const slot=$('modal').querySelector('.modalBody>.row');
 if(!slot||$('confirmPartial'))return;
 slot.insertAdjacentHTML('beforebegin','<div id="confirmPartial">'+notice(message)+btn('partial','save',t('تسجيل النتيجة كما هي','Record as observed'),'lime')+'</div>');
 $('confirmPartial').scrollIntoView({block:'nearest'});
}
function doneTest(){
 let b=bench;if(!b)return;
 if(b.complete)return;
 if(b.kind==='triggers'){
  if(b.lo.some((v,i)=>v>b.hi[i]))return;
  if(b.hi.some((v,i)=>v-b.lo[i]<.05)&&!b.confirmed){
   recordPartial(t('لم نرصد تغيّرًا كافيًا في أحد الزنادين. إذا جرّبت كليهما، احفظ النطاق كما هو.','Little or no travel on one or both triggers. If both were tested, record the observed range.'));return
  }
  results.triggers=b.hi.map((v,i)=>[b.lo[i],v]);
 }else{
  const measures=b.zones.map(circularity);
  if(measures.some(v=>v.error===null)){
   if(b.isRange){toast(t('أكمل محيط الدائرتين قبل ضبط المدى.','Complete both circles before adjusting range.'));return}
   if(!b.confirmed){recordPartial(t('هناك دائرة غير مكتملة. يمكنك تسجيل نسبة التغطية دون تقدير خطأ القطاعات الناقصة.','Incomplete sweep. Record coverage only for the incomplete stick, with no error estimate.'));return}
  }
  if(b.isRange){
   if(b.lo.some(v=>v>-.55)||b.hi.some(v=>v<.55)){toast(t('المدى ضيق جدًا. كرّر الحركة عند الحواف.','Travel too narrow. Sweep the outer edges again.'));return}
   config.min=b.lo;config.max=b.hi;
  }else results.round=measures;
 }
 close();render();toast(b.isRange?t('طُبّق المدى في المعاينة.','Range applied in preview.'):t('أُضيف القياس إلى التقرير الحالي.','Measurement added to current report.'));
}
function markResults(){
 if(results.drift)out('driftResult',results.drift.map(x=>pct(x.bias)).join(' / '));
 if(results.round)out('roundResult',results.round.map(x=>x.error===null?t('غير مكتمل','Incomplete'):pct(x.error)).join(' / '));
 if(results.triggers)out('triggersResult',results.triggers.map(x=>pct(x[1],0)).join(' / '));
 if(results.rumble!==undefined)out('rumbleResult',results.rumble?t('تم تأكيد الاهتزاز','Vibration felt'):t('لم يُشعر به','Not felt'));
}
function snapshot(){
 if(!ready()&&pausedData)return {...pausedData,ticket,notes};
 const n=keys();return {date:sessionDate,updated:Date.now(),demo:source==='demo',model:modelNames[model],device:description(),source:isHid()?'WebHID':source==='demo'?'Demo':'Gamepad API',axes:raw.axes.length,axisOrder:config.source.slice(),buttons:n.map((label,i)=>({label,count:seen[i]||0,holdMs:dur[i]??null})),triggerMax:peak.slice(),tests:JSON.parse(JSON.stringify(results)),battery:raw.battery,firmware:isHid()?hidInfo?.version:null,diagnostics:isHid()?edgeLab.diagSummary():null,ticket,notes};
}
const dateText=ms=>new Date(ms).toLocaleString(en?'en-GB':'ar-LY-u-nu-latn',{dateStyle:'medium',timeStyle:'short'});
function reportData(){return selectedReport||snapshot()}
function reportMarkup(v,hard=false){
 const r=v.tests,n=v.buttons,missing=n.filter(x=>!x.count);
 const data=(x,f)=>x?x.map(f).join('  /  '):'—';
 return `${v.demo?notice(t('محاكاة • لا يمثّل هذا التقرير يدًا فعلية','DEMO • No real device measured')):''}
 ${line(t('الوقت','Date'),dateText(v.updated))}
 ${line(t('الموديل','Diagram'),v.model)}
 ${line(t('اليد','Device'),v.device)}
 ${line(t('الاتصال','Interface'),v.source)}
 ${v.firmware?line(t('إصدار التحديث','Update version'),v.firmware):''}
 ${v.diagnostics?.stability?line(t('معدل التقارير المرصود','Observed report rate'),v.diagnostics.stability.rate+' Hz')+line(t('أكبر فاصل بين التقارير','Largest report interval'),v.diagnostics.stability.maxMs+' ms'):''}
 ${v.diagnostics?.active!=null||v.diagnostics?.full?line(t('وقت التشغيل المسجّل','Recorded active time'),Number.isFinite(v.diagnostics.active)?(v.diagnostics.active/3600).toFixed(2)+' h':'—')+(v.diagnostics.full?line(t('الشحن / الشحن الكامل','Charges / full charges'),[v.diagnostics.charges??'—',v.diagnostics.fullCharges??'—'].join(' / '))+line(t('اتصالات USB / Bluetooth','USB / Bluetooth connections'),[v.diagnostics.usb??'—',v.diagnostics.bt??'—'].join(' / ')):''):''}
 ${v.battery!==null?line(t('البطارية التقريبية','Estimated battery'),v.battery+'%'):''}
 ${line(t('الأزرار المختبرة','Buttons tested'),(n.length-missing.length)+' / '+n.length)}
 ${line(t('لم تُختبر','Not tested'),missing.map(x=>x.label).join('  ')||'—')}
 ${line(t('ترتيب المحاور','Axis order'),v.axisOrder.map(k=>'A'+k).join(' / '))}
 ${line(t('الانحراف L / R','Drift L / R'),data(r.drift,x=>pct(x.bias,2)))}
 ${line(t('التذبذب L / R','Jitter L / R'),data(r.drift,x=>pct(x.noise,2)))}
 ${r.unsteady?notice(t('لوحظ انحراف كبير أو حركة أثناء قياس السكون. يُنصح بإعادة الفحص.','Large offset or movement at rest. Repeat the measurement to confirm.')):''}
 ${line(t('تغطية الدائرة L / R','Coverage L / R'),data(r.round,x=>pct(x.coverage,0)))}
 ${line(t('خطأ الدائرة L / R','Radial error L / R'),data(r.round,x=>pct(x.error,2)))}
 ${line(t('أقصى ضغط L / R','Peak triggers L / R'),v.buttons.length>=8?v.triggerMax.map(x=>pct(x)).join(' / '):'—')}
 ${line(t('مدى الزنادين L / R','Trigger range L / R'),data(r.triggers,x=>x.map(y=>pct(y)).join(' – ')))}
 ${line(t('الاهتزاز (يدوي)','Vibration (manual)'),r.rumble===undefined?'—':r.rumble?t('تم تأكيده','Felt'):t('لم يُشعر به','Not felt'))}
 ${hard||selectedReport?`<h3>${t('مرجع الصيانة','Job reference')}</h3><p>${esc(v.ticket||'—')}</p><h3>${t('ملاحظات الفني','Technician notes')}</h3><p>${esc(v.notes||'—')}</p>`:''}
 <p>${t('الشرطة تعني أن القياس غير متاح. الزر غير المختبر لا يعني أنه معطّل.','A dash means no measurement. An untested button does not imply a fault.')}</p>`;
}
function reportsPage(){
 const records=savedList(),has=ready()||pausedData||selectedReport;
 return `<div class="cols"><section class="card box">${title('file',selectedReport?t('تقرير محفوظ','Saved report'):!ready()&&pausedData?t('آخر فحص','Last session'):t('الفحص الحالي','Current session'))}
 <div id="reportBody">${has?reportMarkup(reportData()):`<p>${t('ابدأ فحص اليد لعرض نتائج هذه الجلسة، أو افتح تقريرًا من السجل.','Start a test to see session results, or open a report from history.')}</p>${btn('live','pad',t('الفحص المباشر','Live test'))}`}</div>
 ${selectedReport?btn('latest','history',t('العودة للفحص الحالي','Current session')):has?`<label class="text">${t('رقم الصيانة','Job reference')}<input id="ticket" maxlength="80" value="${esc(ticket)}" dir="auto"></label>
 <label class="text">${t('ملاحظات الفني','Technician notes')}<textarea id="notes" maxlength="1200" rows="3" dir="auto">${esc(notes)}</textarea></label>
 <div class="row">${btn('record','save',t('حفظ التقرير','Save report'),'lime')+btn('refresh','reset',t('تحديث النتائج','Refresh'))}</div>`:''}</section>
 <section class="card box">${title('history',t('سجل الفحوصات','Test history'))}<p>${t('تُحفظ آخر 20 نسخة على هذا المتصفح. صدّر التقارير المهمة قبل مسح بيانات الموقع.','This browser stores the latest 20 reports. Export important reports before clearing site data.')}</p>
 ${records.length?records.map((v,i)=>`<div class="historyItem"><button data-report="${i}"><strong dir="auto">${esc((v.demo?'DEMO · ':'')+(v.ticket||v.model))}</strong><small>${dateText(v.updated)}</small></button>${tool('remove-'+i,'trash',t('حذف','Delete'))}</div>`).join(''):'<small>'+t('لا توجد تقارير محفوظة بعد.','No saved reports yet.')+'</small>'}</section></div>`;
}
function download(name,data){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2500);
}
function reportAction(act){
 if(!ready()&&!pausedData&&!selectedReport){toast(t('لا توجد جلسة فحص.','No test session.'));return}
 const v=reportData();
 if(act==='record'){
  if(save('reports',[v,...savedList()].slice(0,20))){render();toast(t('حُفظ التقرير في هذا المتصفح.','Saved in this browser.'))}
 }else if(act==='print'){
  $('printView').innerHTML='<h1 dir="ltr">GAMEYARD · TRIPOLI</h1><h2>'+t('تقرير فحص يد التحكم','Controller test report')+'</h2>'+reportMarkup(v,true);
  window.print();
 }else download('GameYard-'+v.updated+'.json',v);
}


function connect(){
 pop('connect',t('توصيل يد التحكم','Connect a controller'),`<h3>${t('الفحص العادي','Standard test')}</h3>
 <p>${t('وصّل كابل USB للبيانات أو اقترن باليد من إعدادات Bluetooth في جهازك، ثم اضغط أي زر في اليد وهذه الصفحة مفتوحة. يبدأ الفحص تلقائيًا.','Plug in a USB data cable or pair in your device’s Bluetooth settings. With this page active, press any controller button. Detection is automatic.')}</p>
 ${deviceOptions().length?select('choose',deviceOptions(),source,t('يد التحكم','Controller')):''}<div class="row">${btn('scan','pad',t('فحص الاتصال','Check connection'),'lime')+btn('demo','play',t('وضع التجربة','Demo mode'))}</div>
 <p id="scanState">${!navigator.getGamepads?t('واجهة Gamepad غير مدعومة في هذا المتصفح.','Gamepad API unavailable in this browser.'):pads.length?t('اختر اليد ثم افحص الاتصال.','Select a device to test.'):t('في انتظار ضغط زر…','Waiting for a button press…')}</p>
 <h3>PlayStation · WebHID</h3><p>${t('للإضاءة والحساسات والزنادين التكيفيين، استخدم Chrome أو Edge على الكمبيوتر. اختر Wireless Controller أو DualSense في نافذة الإذن.','For lights, sensors and adaptive triggers use desktop Chrome or Edge. Select Wireless Controller or DualSense in the permission window.')}</p>
 <div class="row">${hid?btn('useHid','plug',t('تفعيل WebHID','Use WebHID'))+btn('release','plug',t('قطع الاتصال','Disconnect')):btn('pair','usb',t('اتصال WebHID','Connect WebHID'))}</div>
 ${!navigator.hid?notice(t('WebHID غير متاح هنا. بإمكانك تجربة الفحص العادي.','No WebHID here. Try the standard test.')):''}`);
}
function help(){
 pop('help',t('دليل الاستخدام','User guide'),`<ol><li>${t('وصّل اليد واضغط زرًا. إذا ظهر أكثر من جهاز اختر اليد من القائمة. اختيار الرسم يغيّر أسماء الأزرار فقط.','Connect and press a button. Choose a device if several appear. Diagram choice only changes the layout and labels.')}</li>
 <li>${t('افحص الأزرار واحدًا واحدًا وراقب العدّاد. الأخضر الممتلئ يعني ضغطة حالية، والإطار الأخضر يعني ضغطة سابقة.','Press each button. A green fill means pressed now, a green outline means tested before.')}</li>
 <li>${t('افحص الانحراف دون لمس ثم لفّ العصاتين حول الحواف. خطأ الدائرة هو متوسط الفرق المطلق بين أقصى نصف قطر في كل قطاع ونصف القطر المثالي.','Test drift at rest, then sweep both rims. Circularity is the mean absolute error of the maximum radius per sector relative to a unit circle.')}</li>
 <li>${t('معدل التحديث يعكس ما يرصده المتصفح. قد يختلف عن تردد USB، ولا يقيس التأخير. تقدير البطارية يحتاج تقارير Sony الكاملة.','Update rate reflects browser observations. It is not a latency or USB polling measurement. Battery estimates require full Sony reports.')}</li>
 <li>${t('في التجربة استخدم WASD والاتجاهات للعصاتين وJ K U I للأزرار وQ E للزنادين. اسحب دوائر القياس باللمس أيضًا.','Demo controls use WASD and the arrows for sticks, J K U I for buttons and Q E for triggers. Drag either dial on a touch screen.')}</li>
 <li>${t('افتح الفحص المتقدم من أدوات PS5 لقراءة العدادات عبر USB. في ملفات Edge، الحفظ على اليد يستبدل خانة واحدة بعد تأكيدك. احتفظ بملف JSON قبل الاستبدال.','Open Advanced diagnostics from PS5 tools to read counters by USB. In Edge profiles, confirmed writes update one onboard slot. Export a JSON backup first.')}</li>
 <li>${t('على الأيدي غير القياسية راجع القيم الخام. قد يحجز النظام بعض الأزرار. لا تؤكد النتائج عطلًا ميكانيكيًا بمفردها.','Use raw readings on non-standard controllers. System-reserved buttons may be hidden. Results alone cannot diagnose a mechanical fault.')}</li></ol>
 ${previewNotice()}<div class="row">${btn('links','link',t('الأدوات والمراجع','Tools and references'))+btn('connect','plug',t('توصيل اليد','Connect'),'lime')}</div>`);
}
function links(){
 pop('links',t('مشاريع GitHub والمراجع','GitHub projects and references'),`<p>${t('تفتح هذه الروابط مشاريع خارجية في نافذة جديدة.','These external references open in a new tab.')}</p>
 <div class="dialogHold">${[
 ['dualshock-tools/dualshock-tools.github.io','DualShock Tools',t('معايرة PlayStation','PlayStation calibration')],
 ['daidr/dualsense-tester','DualSense Tester',t('فحص اليد وملفات Edge','Sensors and Edge profiles')],
 ['steffalon/dualsense-edge-profile-web-application','Edge Web',t('إدارة الملفات','Profile editor')],
 ['neptuwunium/titania','Titania',t('بنية ملفات Edge','Edge profile structure')],
 ['nondebug/dualsense','DualSense Explorer',t('تقارير WebHID','WebHID reports')],
 ['Joycheck/joycheck','JoyCheck',t('فحص عدة منصات','Cross-platform testing')],
 ['hammadxcm/playstation-controller-tester','Deadzone',t('فحص المدخلات','Input diagnostics')],
 ['torvalds/linux/blob/master/drivers/hid/hid-playstation.c','Linux',t('تعريفات PlayStation','PlayStation driver')]
 ].map(([repo,x,d])=>link('https://github.com/'+repo,x+' · '+d)).join('')}
 ${link('https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API','MDN · Gamepad API')+link('https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API','MDN · WebHID')}</div>`);
}
function clearVirtual(){
 touches.clear();held.clear();
 if(source==='demo'){demo.buttons.fill(0);demo.axes.fill(0);readings(performance.now())}
}
const moveKeys=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
const buttonKeys=['KeyJ','KeyK','KeyU','KeyI','KeyZ','KeyC','KeyQ','KeyE'];
function keyEvent(e){
 if(e.key==='Escape'&&$('bench')?.classList.contains('focus')&&!dialog){$('bench').classList.remove('focus');return}
 if(source!=='demo'||e.target.matches('input,select,textarea')||e.metaKey||e.altKey||e.ctrlKey)return;
 if(![...buttonKeys,...moveKeys].includes(e.code))return;
 e.preventDefault();
 if(e.type==='keydown')held.add(e.code);else held.delete(e.code);
 for(let j=0;j<2;j++){
  let x=+held.has(moveKeys[4*j+1])-held.has(moveKeys[4*j]),y=+held.has(moveKeys[4*j+3])-held.has(moveKeys[4*j+2]);
  const mag=Math.max(1,Math.hypot(x,y));demo.axes[2*j]=x/mag;demo.axes[2*j+1]=y/mag;
 }
 buttonKeys.forEach((c,i)=>demo.buttons[i]=+held.has(c));
 readings(performance.now());
}
addEventListener('keydown',keyEvent);addEventListener('keyup',keyEvent);
function pointerMove(e){
 const p=touches.get(e.pointerId);if(!p||p.stick==null)return;
 const x=(e.clientX-p.x)/p.r,y=(e.clientY-p.y)/p.r,r=Math.max(1,Math.hypot(x,y));
 demo.axes[2*p.stick]=x/r;demo.axes[2*p.stick+1]=y/r;
}
document.addEventListener('pointerdown',e=>{
 let el=e.target.closest('[data-stick],[data-key]');if(!el||source!=='demo')return;
 const p={el,key:el.hasAttribute('data-key')?+el.dataset.key:null};
 if(el.hasAttribute('data-stick')){
  const b=el.getBoundingClientRect(),isDial=el.tagName==='CANVAS';
  Object.assign(p,{stick:+el.dataset.stick,x:isDial?b.x+b.width/2:e.clientX,y:isDial?b.y+b.height/2:e.clientY,r:isDial?b.width*.41:b.width*.85});
 }
 if(p.key!=null){demo.buttons[p.key]=1;readings(performance.now())}
 touches.set(e.pointerId,p);el.setPointerCapture?.(e.pointerId);pointerMove(e);
});
function endPointer(e){
 const p=touches.get(e.pointerId);if(!p)return;
 touches.delete(e.pointerId);if(p.stick!=null)demo.axes.splice(2*p.stick,2,0,0);
 if(p.key!=null){demo.buttons[p.key]=0;readings(performance.now())}
}
document.addEventListener('pointermove',pointerMove);
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,endPointer);
function navigate(id){
 if(edgeLab.busy()||!pages.includes(id))return;
 if(page==='studio'&&page!==id)stopHardware();
 close();page=id;selectedReport=null;
 if(location.hash!=='#'+id)window.history.pushState(null,'','#'+id);
 render();window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>navigate(location.hash.slice(1)||'live'));
document.addEventListener('click',e=>{
 const color=e.target.closest('[data-color]');if(color){$('led').value=color.dataset.color;return}
 const old=e.target.closest('[data-report]');if(old){selectedReport=savedList()[Number(old.dataset.report)];render();$('reportBody')?.scrollIntoView({block:'nearest'});return}
 const el=e.target.closest('[data-act]');
 if(!el){
  if(e.target.closest('[data-key]')&&source==='none')toast(t('وصّل اليد أو فعّل وضع التجربة للتفاعل مع الرسم.','Connect a pad or use Demo to interact.'));
  return;
 }
 const a=el.dataset.act;
 if(edgeLab.busy())return;
 if(a.startsWith('edge-')){edgeLab.action(a.slice(5));return}
 if(pages.includes(a)){navigate(a);return}
 if(['round','drift','range','center','rumble','triggers'].includes(a)){startTest(a);return}
 if(['export','record','print'].includes(a)){reportAction(a);return}
 if(a.startsWith('remove-')){
  pop('remove',t('حذف التقرير؟','Remove this report?'),`<p>${t('سيُحذف هذا التقرير من سجل المتصفح.','This report will be deleted from browser storage.')}</p>${btn('confirm-'+a.split('-')[1],'trash',t('حذف','Delete'))}`);return
 }
 if(a.startsWith('confirm-')){
  const list=savedList();list.splice(Number(a.split('-')[1]),1);save('reports',list);selectedReport=null;close();render();return
 }
 switch(a){
  case 'lang':close();en=!en;save('en',en);render();break;
  case 'help':help();break;
  case 'links':links();break;
  case 'close':close();break;
  case 'finish':close();render();break;
  case 'connect':connect();break;
  case 'scan':{
   const preferred=value('choose');pollPads();
   if(preferred||pads.length){changeSource(preferred||'g'+pads[0].index);close();navigate('live')}
   else out('scanState',t('لم تُكتشف يد بعد. جرّب كابل بيانات آخر واضغط زرًا، أو افتح Chrome على الكمبيوتر.','No pad detected. Press a button, try a data cable or open desktop Chrome.'));
   break;
  }
  case 'pair':pair();break;
  case 'release':close();release();break;
  case 'useHid':changeSource('hid');close();break;
  case 'demo':{
    if(source==='demo'){changeSource(pads.length?'g'+pads[0].index:'none')}
    else{if(real()){close();toast(t('افصل اليد أولًا لتجربة المحاكاة.','Disconnect the controller first.'));break}changeSource('demo')}
    if(page==='studio')navigate('live');break
  }
  case 'reset':edgeLab.resetDiagnostics();if(ready()){ticket='';notes=''}resetReadings();render();toast(t('تم تصفير قراءات الجلسة','Session readings reset'));break;
  case 'expand':$('bench').classList.toggle('focus');el.setAttribute('aria-label',$('bench').classList.contains('focus')?t('تصغير العرض','Exit expanded view'):t('تكبير العرض','Expand view'));break;
  case 'run':if(bench){bench.start=performance.now();el.disabled=true;el.hidden=true;el.style.display='none'}break;
  case 'done':doneTest();break;
  case 'partial':if(bench){bench.confirmed=true;doneTest()}break;
  case 'buzz':rumble();break;
  case 'silence':stopMotors();break;
  case 'felt':case 'missed':if(real()){results.rumble=a==='felt';close();markResults();toast(t('سُجلت النتيجة','Result recorded'))}break;
  case 'lights':case 'dark':lighting(a==='dark');break;
  case 'adapt':adaptive();break;
  case 'usb-center':case 'usb-range':confirmAdjustment(a.slice(4));break;
  case 'adjust':runAdjustment();break;
  case 'off':stopEffects();stopMotors();break;
  case 'tone':tone();break;
  case 'save':if(save('profile.'+model,config))toast(t('حُفظ ملف هذا الموديل محليًا.','Profile saved for this model.'));break;
  case 'default':config=settings();render();toast(t('عادت المعاينة للوضع الافتراضي. اضغط حفظ للاحتفاظ به.','Preview reset. Save settings to keep defaults.'));break;
  case 'download':download('GameYard-'+model+'-profile.json',{version:1,model,settings:config});break;
  case 'latest':case 'refresh':selectedReport=null;render();break;
 }
});
document.addEventListener('input',e=>{
 const el=e.target,id=el.id,n=Number(el.value);
 if(el.type==='range')el.previousElementSibling.querySelector('output').textContent=el.value+el.dataset.unit;
 if(page==='edge'){edgeLab.input(el);return}
 if(id==='ticket')ticket=el.value;
 if(id==='notes')notes=el.value;
 const m=id.match(/^(flip|dead|gain|curve|axis|map|trigStart|trigEnd|demoTrigger)(\d+)$/);
 if(!m)return;
 const [,kind,k]=m;
 if(kind==='demoTrigger')demo.buttons[6+Number(k)]=n/100;
 else if(kind==='flip')config.flip[k]=el.checked;
 else config[({axis:'source',trigStart:'trig',trigEnd:'ends'})[kind]||kind][k]=n;
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.id==='edgeUpload'){await edgeLab.upload(el);return}
 if(el.id==='model')switchModel(el.value);
 if(el.id==='device')changeSource(el.value);
 if(el.id==='upload'&&el.files[0]){
  try{
   if(el.files[0].size>32768)throw Error();
   const data=JSON.parse(await el.files[0].text());
   if(data.version!==1||model!==data.model||!validSettings(data.settings))throw Error();
   config=data.settings;render();toast(t('استُورد الملف إلى المعاينة.','Imported into preview.'));
  }catch{toast(t('اختر ملف إعدادات GameYard صحيحًا لنفس الموديل.','Choose a valid GameYard profile for this model.'))}
  el.value='';
 }
});
function readings(now){
 if(isHid()&&hidFrame)raw=hidFrame;
 else if(current())raw=readPad(current());
 else if(source==='demo')raw=demo;
 if(!ready())return;
 const stamp=current()?.timestamp;
 if(stamp&&stamp!==lastStamp){lastStamp=stamp;frameCount++}
 if(now-lastRateAt>=1000){
  rawRate=Math.round(frameCount*1000/(now-lastRateAt));frameCount=0;lastRateAt=now;
 }
 for(let i=0;i<raw.buttons.length;i++){
  const on=raw.buttons[i]>((i===6||i===7) ? .04 : .5);
  if(on&&!down[i]){down[i]=now;seen[i]=(seen[i]||0)+1}
  else if(!on&&down[i]){dur[i]=Math.round(now-down[i]);down[i]=0}
 }
 peak=peak.map((v,i)=>Math.max(v,raw.buttons[6+i]||0));
}
function paint(now,force=false){
 document.body.classList.toggle('demo',source==='demo');
 const a=actualAxes(),v=adjusted(raw.axes,config),b=raw.buttons;
 if(bench&&!force)return;
 if(dialog&&!force)return;
 if(page==='edge'||page==='diagnostics'){edgeLab.paint();return}
 if(page==='live'){
  for(let j=0;j<2;j++){
   const x=a[2*j],y=a[2*j+1],h=history[j];
   if(!force&&ready()&&(h.length===0||h.some(p=>p[0]!==x||p[1]!==y))){h.push([x,y]);if(h.length>32)h.shift()}
   draw($('g'+j),x,y,h);
   const thumb=$('thumb'+j),trans='translate('+(x*18)+' '+(y*18)+')';
   if(thumb&&thumb.getAttribute('transform')!==trans)thumb.setAttribute('transform',trans);
   $('click'+j)?.classList.toggle('pressed',!!down[10+j]);
   for(let k=j*2;k<j*2+2;k++)out('a'+k,ready()&&config.source[k]>=raw.axes.length?'—':a[k].toFixed(3));
  }
  out('total',seen.filter(Boolean).length+' / '+(ready()?b.length:names(model).length));
  out('power',batteryText());out('hz',((isHid()?hidRate:rawRate)||'—')+' Hz');
  if(document.querySelector('details[open]')&&$('rawGrid')){
   const values=[...raw.axes,...b],grid=$('rawGrid');
   if(grid.childElementCount!==values.length)grid.innerHTML=values.map((v,i)=>`<span>${i<raw.axes.length?'A'+i:'B'+(i-raw.axes.length)} <b id="raw${i}"></b></span>`).join('');
   values.forEach((v,i)=>out('raw'+i,v.toFixed(3)));
  }
  markResults();
 }else if(page==='cal'){
   for(let j=0;j<2;j++){
    draw($('cal'+j),v[2*j],v[2*j+1],[],null,config.dead[j]/100,a.slice(2*j,2*j+2));
    out('pre'+j,xy(a,j));out('post'+j,xy(v,j));
   }
 }else if(page==='custom'){
  out('axesPreview',a.map(x=>x.toFixed(2)).join('  /  '));
  out('mapPreview',mapped(b,config).map((x,i)=>x>.04?keys()[i]||'B'+i:'').filter(Boolean).join(' + ')||'—');
 }else if(page==='studio')studioPaint();
 if(page==='live'||page==='custom'){
  for(let i=0;i<2;i++){
   const pos=b[6+i]||0,trig=page==='custom'?clamp((100*pos-config.trig[i])/(config.ends[i]-config.trig[i])):pos;
   out('trig'+i,ready()&&b.length<=6+i?'—':pct(trig,0));$('fill'+i).style.width=pct(trig);
  }
  for(const el of all('[data-key]')){
   const k=Number(el.dataset.key);el.classList.toggle('pressed',!!down[k]);el.classList.toggle('tried',!!seen[k]);
   if(el.classList.contains('key')){
     out('count'+k,seen[k]||0);out('hold'+k,(down[k]?Math.max(0,Math.round(now-down[k])):dur[k]??'—')+' ms');
   }
  }
 }
}
// Keep diagnostic acquisition independent from expensive screen refreshes.
setInterval(()=>{
 if(document.hidden||!bench||bench.complete||!ready())return;
 const now=performance.now();
 if(current())pollPads();
 if(!bench||!ready())return;
 readings(now);
 sample(actualAxes(),now);
},20);
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 if(!bench&&(current()||now-lastFrame>220)){pollPads();lastFrame=now}
 if(!ready())return;
 if(isHid()&&hidFrame&&raw.buttons.length!==hidFrame.buttons.length){raw=hidFrame;render()}
 readings(now);
 if(now-lastRender>=14){paint(now);lastRender=now}
}
window.addEventListener('gamepadconnected',pollPads);
window.addEventListener('gamepaddisconnected',pollPads);
window.addEventListener('blur',()=>{clearVirtual();stopHardware()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopHardware();clearVirtual();if(bench||calibrating||dialog==='edgeMeasure')close()}});
window.addEventListener('pagehide',()=>{stopHardware();if(hid?.opened)hid.close().catch(()=>{})});
const pages=['live','studio','custom','cal','reports','edge','diagnostics'];
const edgeLab=createEdge({t,context:()=>({
 device:isHid()?hid:null,frame:isHid()&&performance.now()-hidAt<1500?hidFrame:null,
 raw:ready()?raw:null,info:isHid()?hidInfo:null,page
}),show:render,toast,pop,close,out,line,notice,save,get,download,stopHardware});
if(pages.includes(location.hash.slice(1)))page=location.hash.slice(1);
reloadProfile();resetReadings();render();pollPads();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol==='https:'&&location.hostname==='gameyardps.github.io')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});


let adjustmentMode='';
function confirmAdjustment(mode){
 if(restartRequired){toast(t('أطفئ اليد بالكامل ثم أعد توصيلها وحدّث الصفحة أولًا.','Power off the pad, reconnect it and reload this page first.'));return}
 if(!needHid())return;
 if(!allowsAdjustment(hid,hidInfo,hidFrame)){
  toast(t('هذه المعايرة ليد DualSense العادية بكابل USB، بإصدار ولوحة معروفين فقط.','A standard USB DualSense with recognized firmware and board is required.'));return
 }
 adjustmentMode=mode;
 pop('hardware',t('معايرة مؤقتة على اليد','Temporary on-device adjustment'),`<p dir="ltr">DualSense · USB · ${hidInfo.board} · ${hidInfo.version}</p>
  ${notice(t('ستتغيّر قراءة اليد نفسها حتى إطفائها بالكامل. أغلق برامج التحكم الأخرى. عند الإلغاء أو الخطأ أطفئ اليد بالكامل قبل تكرار الفحص.','Input from the controller itself will change until power-off. Close other controller tools. After a cancellation or error, fully power off before repeating.'))}
  <p id="hwNote">${mode==='range'?t('اترك العصاتين أولًا ثم عند ظهور التعليمات لفّهما ببطء على الحواف لإكمال كل الاتجاهات خلال 25 ثانية.','Release both sticks. When prompted rotate both along the outer rims to cover every direction within 25 seconds.'):t('اترك اليد ثابتة دون لمس الأزرار أو العصاتين حتى انتهاء معايرة المركز.','Set the controller down. Do not touch sticks or buttons during center calibration.')}</p>
  <progress max="1" value="0" id="hwProgress"></progress>
  <div class="row">${btn('adjust','check',t('أوافق على المعايرة المؤقتة','Confirm temporary adjustment'),'lime')+btn('close','close',t('إغلاق','Close'))}</div>`);
}
async function runAdjustment(){
 if(calibrating||restartRequired||dialog!=='hardware'||!needHid())return;
 const token=++calibrationToken,device=hid;
 calibrating=true;stopHardware();
 $('modal').querySelector('[data-act=adjust]').remove();
 const read=()=>token===calibrationToken&&device===hid&&isHid()&&!document.hidden&&performance.now()-hidAt<350?hidFrame:null;
 function progress(step,frac,sectors){
  $('hwProgress').value=frac;
  out('hwNote',step==='sweep'?t('لفّ العصاتين على الحواف الآن. القطاعات المكتملة ','Roll both sticks along the rim now. Completed sectors ')+sectors.join(' / ')+' (32)':t('اترك اليد ثابتة. لا تلمس العصاتين…','Leave the controller still. Keep hands off…'));
 }
 try{
  await adjustment(device,hidInfo,read,adjustmentMode,progress);
  if(token!==calibrationToken)return;
  out('hwNote',t('أكّدت اليد اكتمال المعايرة المؤقتة. أعد فحص الانحراف والدائرة للتحقق من النتيجة.','Controller acknowledged the temporary adjustment. Repeat drift and circularity tests to check the result.'));
  $('hwProgress').value=1;
  delete results.round;delete results.drift;delete results.unsteady;
 }catch(e){
  restartRequired=true;
  if(token===calibrationToken)out('hwNote',t('توقفت المعايرة لعدم اكتمال القياس أو عدم تأكيد اليد. أطفئ اليد بالكامل، ثم أعد توصيلها وحدّث الصفحة.','Incomplete measurement or missing controller confirmation. Fully power off the pad, reconnect it and reload this page.'));
 }finally{if(token===calibrationToken)calibrating=false}
}

