import {$,esc,icon,btn,title,block,slider,note,row,metric,out,timing} from './common.js';
const patterns=[['أبيض','#fff'],['أسود','#000'],['أحمر','#f00'],['أخضر','#0f0'],['أزرق','#00f'],['رمادي 50%','#808080'],['رمادي داكن','#111'],['ألوان','linear-gradient(90deg,#fff 14%,#ff0 14% 28%,#0ff 28% 42%,#0f0 42% 56%,#f0f 56% 70%,#f00 70% 84%,#00f 84%)'],['تدرّج','linear-gradient(90deg,#000,#fff)'],['تباين','linear-gradient(90deg,#111,#eee)'],['شبكة','repeating-linear-gradient(90deg,#888 0 1px,transparent 1px 33px),repeating-linear-gradient(#888 0 1px,#000 1px 33px)'],['أثر الحركة','linear-gradient(#24272b 33%,#808080 33% 66%,#eee 66%)']];
export function screenLab({observe}){
 let i=0,raf,hide;
 const checks=()=>['بكسلات ثابتة أو معطلة','تسرّب الإضاءة','تجانس الرمادي','الألوان الأساسية','التدرّج والتباين','استقامة الشبكة','وضوح الحركة'];
 function init(){
  $('lab').innerHTML=`<div class="deviceSplit">${block('screen','أنماط العرض',`<p>اختر نمطًا لملء الشاشة. انقر للتالي، واستخدم مفاتيح الاتجاهات للتنقّل وEsc للخروج.</p>
   <div class="patterns">${patterns.map(([n,b],j)=>`<button data-go="pattern${j}"><i style="background:${b}"></i>${n}</button>`).join('')}</div><div class="actions">${btn('begin','expand','ابدأ من الأبيض','accent')+btn('motion','wave','اختبار الحركة')}</div>`)}
   ${block('time','توقيت العرض',`<div class="metrics">${metric('fps','الإطارات المرصودة')+metric('gap','أكبر فاصل')+metric('dpr','نسبة البكسل',devicePixelRatio+'×')}</div>
   ${row('منطقة المتصفح',innerWidth+' × '+innerHeight+' CSS px')+row('مساحة الشاشة المعلنة',screen.width+' × '+screen.height+' CSS px')}
   <div class="actions">${btn('fps','play','قياس 5 ثوانٍ')}</div><p id="fpsStatus">ابقَ في الصفحة أثناء القياس. يعتمد الرقم على رسم المتصفح، وقد يختلف عن معدل تحديث الشاشة.</p>
   ${slider('speed','سرعة اختبار الحركة',480,120,1440,' px/s',120)}
   <p>عند عرض الأسود افحص الحواف في إضاءة خافتة. عند عرض الألوان افحص النقاط التي لا تتبدل.</p>`)}</div>
   ${note('تحتاج عيوب البكسلات وتسرب الإضاءة وأثر الحركة إلى ملاحظة بصرية. لا يُصدر الموقع حكمًا آليًا عليها.')}
   <section id="testPanel" hidden dir="ltr"><div id="surface"></div><div id="panelNav" dir="rtl">${btn('exit','close','خروج')}<span id="patName"></span>${btn('prev',null,'السابق')+btn('next',null,'التالي')}</div></section>`;
  $('surface').onclick=()=>pattern(i+1);
  $('testPanel').onpointermove=reveal;
  document.addEventListener('keydown',keys);document.addEventListener('fullscreenchange',fs);
 }
 function reveal(){
  const n=$('panelNav');if(!n)return;n.classList.remove('off');$('surface').style.cursor='default';clearTimeout(hide);
  hide=setTimeout(()=>{n.classList.add('off');if($('surface'))$('surface').style.cursor='none'},2100);
 }
 function pattern(j){
  i=(j+patterns.length)%patterns.length;
  const s=$('surface');s.style.background=patterns[i][1];s.innerHTML='';out('patName',patterns[i][0]);reveal();
  if(i===9)s.innerHTML=`<div class="contrast">${[0,3,6,10,15,21,30,39,215,225,233,239,244,249,252,255].map(n=>`<i style="background:rgb(${n},${n},${n})"></i>`).join('')}</div>`;
  if(i===11)s.innerHTML=[0,1,2].map((y)=>`<div class="runner" style="top:${(y+.5)*100/3}%;animation-duration:${(innerWidth+108)/Number($('speed').value)}s;color:${y===0?'white':'#101010'}">${icon('pad',84)}<b></b></div>`).join('');
 }
 function enter(j){
  const panel=$('testPanel');panel.hidden=false;document.body.classList.add('cover');pattern(j);
  try{panel.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})}catch{}
 }
 function exit(){
  clearTimeout(hide);const p=$('testPanel');
  if(p){p.hidden=true;$('surface').innerHTML='';if(document.fullscreenElement===p)document.exitFullscreen().catch(()=>{})}
  document.body.classList.remove('cover');
 }
 function fs(){if(!document.fullscreenElement)exit()}
 function keys(e){
  if($('testPanel').hidden)return;
  if(e.key==='Escape')exit();
  if(['ArrowRight','ArrowLeft',' '].includes(e.key)){e.preventDefault();if(!e.repeat)pattern(i+(e.key==='ArrowLeft'?-1:1))}
 }
 function frames(){
  cancelAnimationFrame(raf);const times=[];out('fpsStatus','جارٍ قياس الإطارات…');
  function step(t){
   times.push(t);
   if(t-times[0]<5000){raf=requestAnimationFrame(step);return}
   const r=timing(times);if(!r){out('fpsStatus','لم تصل عينات كافية');return}
   out('gap',r.max.toFixed(1)+' ms');out('fps',r.hz+' fps');out('fpsStatus',times.length+' إطارًا · متوسط الفاصل '+r.mean.toFixed(2)+' ms');
   observe('معدل إطارات المتصفح',r.hz+' fps');observe('أكبر فاصل إطارات',r.max.toFixed(2)+' ms');raf=null;
  }
  raf=requestAnimationFrame(step);
 }
 function pause(){exit();if(raf){cancelAnimationFrame(raf);out('fpsStatus','توقّف القياس. أعد المحاولة مع إبقاء الصفحة مفتوحة.');raf=null}}
 function action(a){
  if(a.startsWith('pattern'))enter(+a.slice(7));
  if(a==='begin')enter(0);if(a==='motion')enter(11);
  if(a==='next'||a==='prev')pattern(i+(a==='next'?1:-1));
  if(a==='exit')exit();if(a==='fps')frames();
 }
 return {init,action,checks,pause,leave(){pause();document.removeEventListener('keydown',keys);document.removeEventListener('fullscreenchange',fs)}};
}
