import {$,esc,icon,btn,title,block,select,slider,note,row,metric,tabset,out,toast,download,options,levels} from './common.js';
import {headset} from './headset.js';
const toneChecks=['القناة اليسرى','القناة اليمنى','اتزان الجهتين','وضوح الجهير','الترددات المرتفعة','غياب الخشخشة','وضوح الميكروفون','ثبات التسجيل'];
const tabs=[['channels','sound','القنوات'],['generator','wave','الترددات'],['microphone','mic','الميكروفون'],['eq','tune','معادل الصوت']];
const bands=[60,250,1000,4000,10000];
const presets=[[0,0,0,0,0],[4,2,0,-1,1],[-3,-1,2,3,0],[-2,0,2,4,2]];
const dB=v=>v<=-99?'−∞':v.toFixed(1);
export function sound({session,observe}){
 const cfg=session.settings;
 let mode=cfg.mode||'channels',volume=cfg.volume??8,ctx,an,gain,src,stream,sourceMic,rec,clip,raf,limit,ticker,generation=0;
 let current='',micSample,eq=[],lastPaint=0,peak=-100,clipCount=0,inputId='',outputId='',dead=false,buffer=null,fileName='',curve=[...presets[0]],recordEnd=0;
 const audio=async()=>{
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A)throw Error('web audio');
  if(!ctx||ctx.state==='closed')ctx=new A();
  if(ctx.state!=='running')await ctx.resume();
  return ctx;
 };
 function ui(){
  const controls=mode==='channels'?`<h2>${icon('sound')}اختبار اتجاه الصوت</h2><p>اسمع النغمة من الجهة المحددة، ثم سجّل النتيجة أسفل الصفحة.</p>
   <div class="pair" dir="ltr">${[['left','L','اليسار'],['right','R','اليمين']].map(([a,k,n])=>`<button class="channel" data-go="${a}"><strong>${k}</strong>${n}${icon('play',16)}</button>`).join('')}</div>
   <div class="choice2">${btn('both','volume','الجهتان')+btn('alternate','play','تبادل تلقائي')}</div>
   ${select('voice',[[440,'متوسط · 440 Hz'],[100,'جهير · 100 Hz'],[1000,'حاد · 1 kHz']],440,'نغمة الاختبار')}
   <div class="phase">${btn('inphase','wave','صوت مركزي')+btn('antiphase','wave','طور معكوس')}</div><small>قارن بين الوضعين. يفترض أن يبدو الصوت المركزي أكثر تركيزًا عند استخدام سماعة ستيريو.</small>`:
  mode==='generator'?`${title('wave','مولّد الترددات')}<p>جرّب ترددًا ثابتًا أو مسحًا تدريجيًا. لا ترفع الصوت بحثًا عن تردد لا تسمعه.</p>
   ${select('shape',[['sine','نغمة نقية'],['sweep','مسح ترددي تصاعدي'],['pink','ضوضاء وردية'],['white','ضوضاء بيضاء']],'sine','نوع الإشارة')}
   <div id="singleTone">${slider('tone','التردد',440,20,20000,' Hz')}<div class="picks" dir="ltr">${[40,80,250,440,1000,4000,8000,12000].map(n=>btn('freq'+n,null,n>=1000?(n/1000)+'k':n)).join('')}</div></div>
   <div id="sweepTone" class="choice2" hidden><label class="field">من Hz<input type="number" min="20" max="19999" id="from" value="40"></label><label class="field">إلى Hz<input type="number" id="to" min="21" max="20000" value="12000"></label></div>
   <div class="choice2">${select('sec',[[3,'3 ثوانٍ'],[5,'5 ثوانٍ'],[10,'10 ثوانٍ'],[20,'20 ثانية']],5,'المدة')+select('where',[['both','الجهتان'],['left','اليسار'],['right','اليمين']],'both','المخرج')}</div>
   ${btn('generate','play','تشغيل الإشارة','accent full')}`:
  mode==='microphone'?`${title('mic','فحص الميكروفون')}<p>اختَر المدخل واضغط بدء الفحص. لا نعيد صوت الميكروفون إلى السماعة أثناء القياس.</p>
   <label class="field">المدخل<select id="inputDevice"><option value="">ميكروفون النظام</option></select></label>
   <label class="flag"><input id="raw" type="checkbox" checked>طلب تعطيل تحسينات الصوت أثناء القياس</label>
   <div class="choice2">${btn('startMic','mic','بدء الفحص','accent')+btn('endMic','stop','إغلاق الميكروفون')}</div>
   <div class="micMeter"><i id="meter"></i></div><div class="between tiny" dir="ltr"><span>−60</span><span>−40</span><span>−20</span><span>0 dBFS</span></div>
   <div class="metrics">${metric('rms','المستوى')+metric('peak','أعلى ذروة')+metric('clip','قمم مشبعة')}</div>
   <div class="choice2">${btn('measureQuiet','wave','ضجيج 3 ثوانٍ')+btn('measureVoice','volume','كلام 3 ثوانٍ')}</div>
   <div id="micReading" aria-live="polite">اترك المكان هادئًا للقياس الأول، ثم تكلّم للثاني.</div>
   <div class="actions">${btn('record','mic','تسجيل 8 ثوانٍ')}<span id="recTime"></span></div><div id="replay"></div>
   <small>التسجيل محلي ومؤقت. تُقاس الإشارة رقميًا وليست شدة الصوت عند الأذن. يتوقف الميكروفون تلقائيًا بعد دقيقتين.</small>`:
  `${title('tune','معادل بخمسة نطاقات')}<p>استمع إلى مقطع من جهازك واضبط التوازن. المعادل يعمل داخل هذه الصفحة فقط.</p>
    <label class="btn file full">${icon('file')}اختيار مقطع محلي<input type="file" id="music" accept="audio/*"></label><small id="track">${esc(fileName||'حتى 15 ميغابايت')}</small>
    ${select('preset',[[0,'متوازن'],[1,'تعزيز الجهير'],[2,'الصوت البشري'],[3,'تفاصيل الألعاب'],[4,'مخصص']],4,'الإعداد')}
    <div class="bandList">${bands.map((n,i)=>slider('band'+i,n>=1000?n/1000+' kHz':n+' Hz',curve[i],-8,8,' dB')).join('')}</div>
    <div class="actions">${btn('listen','play','استماع','accent')+btn('flat','reset','تصفير')+btn('saveEQ','download','حفظ EQ')}</div>`;
  $('lab').innerHTML=`<section class="soundGrid">
   <section class="box soundStage">
    <div class="between"><div class="chip" id="live"><i></i><span id="playing">صامت</span></div><small dir="ltr" class="mono" id="sample">STEREO · L / R</small></div>
    <div class="diagram" dir="ltr">${headset()}</div>
    <div class="scope"><div class="between"><span id="scopeName">إشارة الخرج</span><b id="toneNow" dir="ltr">—</b></div><canvas id="scope" width="960" height="116"></canvas></div>
    <div class="mix">${slider('vol','مستوى صوت الاختبار',volume,0,30)}${btn('stop','stop','إيقاف','stop')}</div>
    <div class="sink" id="sinkWrap" hidden><label>مخرج الصوت<select id="sink"><option value="">مخرج النظام</option></select></label></div>
   </section>
   <section class="box soundTray">${tabset(tabs,mode)}<div class="pane">${controls}</div></section></section>
   ${note('اخفض مستوى صوت الجهاز قبل البدء واختر السماعة من إعدادات النظام. يبدأ الاختبار بصوت منخفض ويتوقف تلقائيًا. الفحص مخصص للمعدات فقط.') }`;
  drawIdle();refreshDevices();paintClip();
 }
 async function refreshDevices(){
  const gen=mode;
  let devs=[];try{devs=await navigator.mediaDevices?.enumerateDevices()||[]}catch{}
  if(dead||mode!==gen)return;
  const items=k=>devs.filter(d=>d.kind===k&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications').map((d,i)=>[d.deviceId,d.label||'جهاز '+(i+1)]);
  if($('inputDevice'))$('inputDevice').innerHTML=options([['','ميكروفون النظام'],...items('audioinput')],inputId);
  const outs=items('audiooutput');
  if($('sink')&&window.AudioContext?.prototype?.setSinkId&&(outs.length||navigator.mediaDevices?.selectAudioOutput)){
   $('sinkWrap').hidden=false;
   $('sink').innerHTML=options([['','مخرج النظام'],...outs,...(navigator.mediaDevices.selectAudioOutput?[['request','اختيار مخرج آخر…']]:[])],outputId);
  }
 }
 function drawIdle(){
  const c=$('scope');if(!c)return;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.strokeStyle='#364044';g.lineWidth=1;
  for(let j=0;j<960;j+=40){g.beginPath();g.moveTo(j,0);g.lineTo(j,116);g.stroke()}
  for(let j=10;j<=108;j+=24){g.beginPath();g.moveTo(0,j);g.lineTo(960,j);g.stroke()}
  g.strokeStyle='#93ce45';g.beginPath();g.moveTo(0,58);g.lineTo(960,58);g.stroke();
 }
 function light(k){
  for(let i=0;i<2;i++)$('ear'+i)?.classList.toggle('lit',k==='both'||k===(i?'right':'left'));
  $('micDot')?.setAttribute('fill',k==='mic'?'#b1fa38':'#78828b');
  document.querySelectorAll('.channel').forEach(e=>e.classList.toggle('active',e.dataset.go===k));
 }
 function status(s,k){
  if(dead)return;out('playing',s);$('live')?.classList.toggle('on',!!k);light(k);
  document.querySelector('.headset')?.classList.toggle('run',!!k);
  if(ctx)out('sample',ctx.sampleRate/1000+' kHz · '+(k==='mic'?'IN':'OUT'));
 }
 function releaseMic(){
  if(rec?.state==='recording')try{rec.stop()}catch{}
  rec=null;stream?.getTracks().forEach(tr=>tr.stop());stream=null;sourceMic?.disconnect();sourceMic=null;micSample=null;
 }
 function stop(){
  generation++;clearTimeout(limit);clearInterval(ticker);cancelAnimationFrame(raf);releaseMic();
  if(src){src.onended=null;try{src.stop()}catch{}src.disconnect()}src=null;
  an?.disconnect();an=null;gain?.disconnect();gain=null;eq.forEach(f=>f.disconnect());eq=[];current='';
  if(!dead){status('صامت','');out('toneNow','—');out('scopeName','إشارة الخرج');out('recTime','');if($('meter'))$('meter').style.width='0%';drawIdle()}
 }
 function monitor(){
  const data=new Float32Array(an.fftSize),spec=new Uint8Array(an.frequencyBinCount);
  function frame(t){
   if(!an||!$('scope')||dead)return;
   raf=requestAnimationFrame(frame);if(t-lastPaint<31)return;lastPaint=t;
   an.getFloatTimeDomainData(data);an.getByteFrequencyData(spec);
   const g=$('scope').getContext('2d');drawIdle();
   g.fillStyle='#75c64348';for(let i=0;i<120;i++){
    const amp=spec[Math.floor(Math.exp(i/119*Math.log(spec.length-1)))]/255;
    g.fillRect(i*8,116-amp*100,6,amp*100);
   }
   g.strokeStyle='#b1fa38';g.lineWidth=2.8;g.beginPath();
   for(let x=0;x<960;x++)g.lineTo(x,58-55*Math.max(-1,Math.min(1,(stream?2:1)*data[x])));g.stroke();
   if(!stream)return;
   const l=levels(data);peak=Math.max(l.peak,peak);clipCount+=Number(l.saturated>0);
   out('rms',dB(l.rms));out('peak',dB(peak));out('clip',clipCount);out('toneNow',dB(l.rms)+' dBFS');
   $('meter').style.width=Math.max(0,Math.min(100,100*(60+l.rms)/60))+'%';
   if(micSample){
    const q=micSample;q.p+=10**(l.rms/10);q.n++;
    out('micReading',(q.voice?'تكلّم الآن':'التزم الصمت')+' · '+Math.max(0,(q.end-t)/1000).toFixed(1)+' s');
    if(t>=q.end){
     const level=10*Math.log10(q.p/q.n),s=session.settings;
     if(q.voice)s.voice=level;else s.quiet=level;
     observe(q.voice?'الكلام':'ضجيج الخلفية',dB(level)+' dBFS');
     let txt=(q.voice?'الكلام':'الخلفية')+' '+dB(level)+' dBFS';
     if(s.quiet>-99&&s.voice>-99){let diff=(s.voice-s.quiet).toFixed(1)+' dB';observe('فرق الكلام والخلفية',diff);txt+=' · الفرق '+diff}
     out('micReading',txt);micSample=null;
    }
   }
   if(rec?.state==='recording')out('recTime',Math.max(0,(recordEnd-t)/1000).toFixed(1)+' s');
   observe('ذروة الميكروفون',dB(peak)+' dBFS');observe('نوافذ بها قمم مشبعة',clipCount);
  }
  raf=requestAnimationFrame(frame);
 }
 function noise(c,type){
  const buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),data=buf.getChannelData(0);let a=0,b=0,d=0;
  for(let i=0;i<data.length;i++){
   const w=2*Math.random()-1;
   a=.997*a+.047*w;b=.961*b+.23*w;d=.57*d+.79*w;
   data[i]=type==='pink'?Math.max(-1,Math.min(1,(a+b+d+w*.18)*.24)):w*.55;
  }
  const node=c.createBufferSource();node.buffer=buf;node.loop=true;return node;
 }
 async function play(kind){
  stop();const id=generation;
  try{
   const c=await audio();if(id!==generation||dead)return;
   if(c.destination.maxChannelCount===1&&mode==='channels'){toast('المخرج أحادي القناة. اختر مخرج ستيريو للفحص.');return}
   let len=kind==='alternate'?6:kind==='both'?3:2.5,where=['left','right'].includes(kind)?kind:'both',shape='sine',freq=Number($('voice')?.value||440),endFreq=0;
   if(kind==='generate'){
    len=Number($('sec').value);where=$('where').value;shape=$('shape').value;
    freq=Number($(shape==='sweep'?'from':'tone').value);endFreq=Number($('to').value);
    if(shape==='sweep'&&(!(endFreq>freq)||freq<20||endFreq>Math.min(20000,c.sampleRate/2-1))){toast('استخدم نطاقًا تصاعديًا بين 20 و20000 هرتز ضمن قدرة المخرج');return}
   }
   const when=c.currentTime+.025;
   if(kind==='listen'||kind==='replay'){
    const buf=kind==='listen'?buffer:clip&&await c.decodeAudioData(await clip.arrayBuffer());
    if(id!==generation||dead)return;if(!buf){toast('اختر مقطعًا صوتيًا أولًا');return}
    src=c.createBufferSource();src.buffer=buf;len=Math.min(buf.duration,30);shape='audio';
   }else if(['white','pink'].includes(shape))src=noise(c,shape);
   else {
    if(freq>c.sampleRate/2-1){toast('التردد أعلى من قدرة المخرج');return}
    src=c.createOscillator();src.frequency.setValueAtTime(freq,when);
    if(shape==='sweep')src.frequency.exponentialRampToValueAtTime(endFreq,when+len);
   }
   let tail=src;
   if(kind==='listen')eq=bands.map((f,i)=>{
     const b=c.createBiquadFilter();b.type='peaking';b.frequency.value=f;b.Q.value=1;b.gain.value=curve[i];
     tail.connect(b);tail=b;return b;
   });
   an=c.createAnalyser();an.fftSize=2048;tail.connect(an);tail=an;
   const mix=c.createGain();gain=mix;mix.gain.value=volume/100*(kind==='listen'?.42:1);
   if(shape==='audio')tail.connect(mix);
   else{
    const stereo=c.createChannelMerger(2);
    for(let i=0;i<2;i++){
     const ch=c.createGain();ch.gain.value=where===(i?'left':'right')?0:i&&kind==='antiphase'?-1:1;
     if(kind==='alternate'){
      ch.gain.value=0;
      for(let j=i;j<6;j+=2){
       const t=when+j;ch.gain.setValueAtTime(0,t);ch.gain.linearRampToValueAtTime(1,t+.04);
       ch.gain.setValueAtTime(1,t+.84);ch.gain.linearRampToValueAtTime(0,t+.92);
      }
     }
     tail.connect(ch);ch.connect(stereo,0,i);
    }
    stereo.connect(mix);
   }
   const envelope=c.createGain(),fade=Math.min(.04,len/3);
   envelope.gain.setValueAtTime(0,when);envelope.gain.linearRampToValueAtTime(1,when+fade);
   envelope.gain.setValueAtTime(1,when+len-fade);envelope.gain.linearRampToValueAtTime(0,when+len);
   mix.connect(envelope);envelope.connect(c.destination);current=kind;
   src.onended=()=>{if(id===generation)stop()};src.start(when);src.stop(when+len);
   limit=setTimeout(()=>{if(id===generation)stop()},len*1000+450);
   const tick=()=>{
    let dt=Math.max(0,c.currentTime-when),side=kind==='alternate'?(Math.floor(dt)%2?'right':'left'):where;
    status(kind==='antiphase'?'طور معكوس':shape==='audio'?'تشغيل المقطع':side==='both'?'الجهتان':side==='left'?'القناة اليسرى':'القناة اليمنى',side);
    out('toneNow',shape==='sine'?Math.round(src.frequency.value)+' Hz':shape==='sweep'?Math.round(freq*(endFreq/freq)**Math.min(1,dt/len))+' Hz':Math.max(0,len-dt).toFixed(1)+' s');
   };tick();ticker=setInterval(tick,80);monitor();
   observe('معدل عينات الصوت',c.sampleRate+' Hz');
   if(kind==='generate')observe('آخر إشارة مولّدة',shape==='sweep'?freq+' – '+endFreq+' Hz':shape==='sine'?freq+' Hz':shape==='pink'?'ضوضاء وردية':'ضوضاء بيضاء');
  }catch{stop();toast('تعذر تشغيل الصوت. راجع المخرج أو صيغة المقطع.')}
 }
 async function startMic(){
  stop();const id=generation;let s;
  if(!navigator.mediaDevices?.getUserMedia){toast('الميكروفون يحتاج متصفحًا يدعم التسجيل واتصال HTTPS');return}
  const raw=$('raw').checked;
  try{
   const c=await audio();if(dead||id!==generation)return;
   s=await navigator.mediaDevices.getUserMedia({audio:{...(inputId?{deviceId:{exact:inputId}}:{}),echoCancellation:!raw,noiseSuppression:!raw,autoGainControl:!raw},video:false});

   if(id!==generation||dead||document.hidden){s.getTracks().forEach(t=>t.stop());return}
   stream=s;const tr=s.getAudioTracks()[0];tr.onended=()=>{if(stream===s)stop()};
   const actual=tr.getSettings();inputId=actual.deviceId||inputId;
   peak=-100;clipCount=0;
   sourceMic=c.createMediaStreamSource(s);an=c.createAnalyser();an.fftSize=2048;sourceMic.connect(an);
   status('الميكروفون يعمل','mic');out('scopeName','إشارة الميكروفون');monitor();refreshDevices();
   observe('معالجة الضجيج',actual.noiseSuppression===undefined?'غير معلومة':actual.noiseSuppression?'مفعّلة':'متوقفة');
   limit=setTimeout(()=>{if(stream===s){stop();toast('انتهت مهلة الميكروفون')}},120000);
  }catch(e){
   s?.getTracks().forEach(t=>t.stop());if(id!==generation||dead)return;stop();
   toast(e.name==='NotAllowedError'?'لم يُمنح إذن الميكروفون. اسمح به من إعدادات الموقع.':'تعذّر فتح الميكروفون. راجع المدخل وأغلق البرامج التي تستخدمه.');
  }
 }
 function paintClip(){
  if(!$('replay')||dead)return;
  $('replay').innerHTML=clip?`<div class="actions">${btn('replay','play','استماع')+btn('downloadClip','download','تنزيل')+btn('clearClip','trash','مسح')}</div>`:'';
 }
 function record(){
  if(!stream){toast('ابدأ فحص الميكروفون أولًا');return}
  if(!window.MediaRecorder){toast('المتصفح لا يدعم التسجيل');return}
  if(rec?.state==='recording'){rec.stop();return}
  const chunks=[],local=new MediaRecorder(stream);rec=local;
  local.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  local.onstop=()=>{
   if(dead||!chunks.length)return;clip=new Blob(chunks,{type:local.mimeType});paintClip();out('recTime','تم التسجيل');
   if(rec===local)rec=null;
  };
  local.start();recordEnd=performance.now()+8000;
  setTimeout(()=>{if(local.state==='recording')local.stop()},8000);
 }
 async function action(a){
  if(tabs.some(t=>a===t[0])){stop();mode=cfg.mode=a;ui();return}
  if(['left','right','both','alternate','inphase','antiphase','generate','listen','replay'].includes(a))return play(a);
  if(a==='stop'||a==='endMic')stop();
  if(a==='startMic')return startMic();
  if(a==='measureVoice'||a==='measureQuiet'){
   if(!stream){toast('ابدأ فحص الميكروفون أولًا');return}
   micSample={voice:a==='measureVoice',end:performance.now()+3000,p:0,n:0};
  }
  if(a==='record')record();
  if(a==='clearClip'){stop();clip=null;paintClip()}
  if(a==='downloadClip'&&clip)download('GameYard-Mic.'+(clip.type.includes('mp4')?'m4a':clip.type.includes('ogg')?'ogg':'webm'),clip);
  if(a.startsWith('freq')){$('tone').value=a.slice(4);$('tone').dispatchEvent(new Event('input',{bubbles:true}))}
  if(a==='flat')applyPreset(0);
  if(a==='saveEQ')download('GameYard-EQ.json',{frequencies:bands,gains:curve});
 }
 function applyPreset(n){
  if(!presets[n])return;
  curve=[...presets[n]];$('preset').value=n;
  curve.forEach((v,i)=>{$('band'+i).value=v;out('band'+i+'Out',v+' dB');eq[i]?.gain.setTargetAtTime(v,ctx.currentTime,.03)});
 }
 function input(e){
  if(e.id==='vol'){volume=cfg.volume=+e.value;gain?.gain.setTargetAtTime(volume/100*(current==='listen'?.42:1),ctx.currentTime,.02)}
  else if(e.id==='tone'&&src?.frequency&&$('shape')?.value==='sine'){src.frequency.setTargetAtTime(+e.value,ctx.currentTime,.02);observe('آخر إشارة مولّدة',e.value+' Hz')}
  else if(e.id.startsWith('band')){const i=+e.id.slice(4);curve[i]=+e.value;$('preset').value=4;eq[i]?.gain.setTargetAtTime(+e.value,ctx.currentTime,.03)}
 }
 async function change(e){
  if(e.id==='shape'){stop();$('singleTone').hidden=e.value!=='sine';$('sweepTone').hidden=e.value!=='sweep'}
  if(e.id==='where'||e.id==='sec'||e.id==='voice'||e.id==='raw')stop();
  if(e.id==='inputDevice'){inputId=e.value;stop();delete cfg.voice;delete cfg.quiet}
  if(e.id==='sink'){
   stop();try{
    const device=e.value==='request'?(await navigator.mediaDevices.selectAudioOutput()).deviceId:e.value;
    if(dead)return;await (await audio()).setSinkId(device);outputId=device;
   }catch{toast('تعذّر تبديل المخرج. اختره من نظام التشغيل.')}refreshDevices()
  }
  if(e.id==='preset')applyPreset(+e.value);
  if(e.id==='music'&&e.files[0]){
   const f=e.files[0];stop();buffer=null;fileName='';let id=generation;
   try{
    if(f.size>15*1024*1024)throw Error();
    const c=await audio(),buf=await c.decodeAudioData(await f.arrayBuffer());
    if(id!==generation||dead)return;buffer=buf;fileName=f.name;out('track',f.name+' · '+Math.min(30,Math.round(buffer.duration))+' s');
   }catch{out('track','اختر ملفًا صوتيًا مدعومًا حتى 15 ميغابايت')}
  }
 }
 return {init:ui,checks:()=>toneChecks,action,input,change,pause:stop,leave(){dead=true;stop();clip=null;buffer=null;ctx?.close().catch(()=>{})}};
}

