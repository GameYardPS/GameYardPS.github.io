let dbPromise,stream,epoch=0;
function database(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('GameYard.Workshop.Images',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('photos');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 return dbPromise;
}
async function transact(action){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['photos'],'readwrite');
  const req=action(tx.objectStore('photos'));
  tx.oncomplete=()=>resolve(req?.result);tx.onabort=tx.onerror=()=>reject(tx.error);
 });
}
export async function loadPhoto(id,side){
 const d=await transact(store=>store.get(id+'-'+side));
 return typeof d==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(d)?d:'';
}
export async function removePhotos(id){
 if(!window.indexedDB)return;
 return transact(store=>{store.delete(id+'-before');store.delete(id+'-after')});
}
export function stopCapture(){
 epoch++;
 if(stream)for(const track of stream.getTracks())track.stop();
 stream=null;
}
function frame(image){
 const w=image.videoWidth||image.width,h=image.videoHeight||image.height;
 if(!w||!h)throw Error();
 const factor=Math.min(1,1800/Math.max(w,h)),c=document.createElement('canvas');
 c.width=Math.round(w*factor);c.height=Math.round(h*factor);
 c.getContext('2d').drawImage(image,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.90);
}
export function openCapture({j,write,flash,stage,esc}){
 const $=id=>document.getElementById(id);
 const names={before:'قبل الإصلاح',after:'بعد الإصلاح'};
 stage.innerHTML=`<div class="captureGrid">
 <article class="box">
 <div class="eyebrow" dir="ltr">USB MICROSCOPE</div><h2>تصوير اللوحة</h2>
 <p>اختر صورة محفوظة أو افتح كاميرا متوافقة. يحتفظ البرنامج بصورة لكل مرحلة داخل هذا المتصفح. لا تُصوّر بيانات شخصية أو أرقامًا تسلسلية. ينتهي البث عند مغادرة القسم.</p>
 <div class="row"><select id="phase" aria-label="مرحلة التصوير"><option value="before">قبل الإصلاح</option><option value="after">بعد الإصلاح</option></select>
 <button class="btn green" id="browse">تحميل صورة</button>
 <input id="localImage" type="file" accept="image/png,image/jpeg,image/webp" hidden>
 <button class="btn" id="startVid">تشغيل الكاميرا</button></div>
 <div id="viewer" hidden><video id="live" autoplay muted playsinline></video>
 <div class="row"><select id="cameras" aria-label="مصدر الصورة"></select><button class="btn green" id="snap">التقاط وحفظ</button><button class="btn" id="endVid">إيقاف</button></div></div>
 <p id="captureMsg" role="status"></p>
 </article>
 <article class="box"><h3>تحديد مواقع القطع</h3><p>انقر على صورة محفوظة وضع وصفًا للقطعة أو موضع التلف. تظهر العلامات في التقرير المطبوع.</p><div id="notesList"></div></article>
 </div>
 <div class="fields" id="pictures"></div>`;
 const phase=$('phase'),viewer=$('viewer'),video=$('live'),message=$('captureMsg'),cameras=$('cameras'),pictures=$('pictures'),notes=$('notesList');
 const job=j;
 let shot=0,saving=false;
 async function paint(){
  const revision=++shot;
  const imgs=await Promise.all(Object.keys(names).map(k=>job.photoNames[k]?loadPhoto(job.id,k):null));
  if(!pictures.isConnected||shot!==revision)return;
  pictures.innerHTML=Object.entries(names).map(([side,label],i)=>`<article class="box">
  <div class="split"><h3>${label}</h3>${imgs[i]?`<div class="row"><button data-remove="${side}" class="lite">حذف</button><a download="GY-${job.id}-${side}.jpg" href="${imgs[i]}" class="external">حفظ الصورة ↓</a></div>`:''}</div>
  ${imgs[i]?`<div class="scrollPic"><div class="imgPlane" dir="ltr" id="img${side}"><img src="${imgs[i]}" data-img="${side}" alt="${label}">
  ${job.markers.map((m,k)=>m.side===side?`<span class="spot" title="${esc(m.text)}" style="left:${m.x}%;top:${m.y}%">${k+1}</span>`:'').join('')}</div></div><label class="inline">تكبير<input aria-label="تكبير ${label}" type="range" min="1" max="5" value="1" step=".25" data-zoom="${side}"></label>`:
  `<button class="placeholder" data-add="${side}">＋ إضافة صورة ${label}</button>`}
  </article>`).join('');
  notes.innerHTML=job.markers.map((m,n)=>`<div class="split"><b>${n+1} · ${names[m.side]}</b><span>${esc(m.text)}</span><button class="lite" data-unmark="${n}">حذف</button></div>`).join('')||'<small>لم تُسجّل علامات بعد.</small>';
 }
 function failed(){message.textContent='تعذر حفظ الصورة أو فتحها. تحقق من الصيغة ومساحة التخزين في المتصفح.'}
 async function storeImg(data,side){
  if(saving||!pictures.isConnected)return;
  if(job.photoNames[side]&&!confirm('استبدال الصورة والعلامات لهذه المرحلة؟'))return;
  saving=true;
  try{
   await transact(store=>data?store.put(data,job.id+'-'+side):store.delete(job.id+'-'+side));
   if(!pictures.isConnected){flash('أعد فتح الفحص وتحقق من الصورة.');return}
   if(data)job.photoNames[side]=true;else delete job.photoNames[side];
   job.markers=job.markers.filter(m=>m.side!==side);if(write())message.textContent=data?'حُفظت الصورة محليًا.':'حُذفت الصورة.';
   await paint();
  }catch{failed()}finally{saving=false}
 }
 $('browse').onclick=()=>$('localImage').click();
 $('localImage').onchange=async e=>{
  const f=e.target.files[0],side=phase.value;e.target.value='';
  if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>24*1024*1024){message.textContent='اختر صورة JPG أو PNG أو WebP حتى 24 ميغابايت.';return}
  try{const img=await createImageBitmap(f);const data=frame(img);img.close();await storeImg(data,side)}catch{failed()}
 };
 async function start(deviceId){
  stopCapture();const version=epoch;viewer.hidden=true;message.textContent='بانتظار إذن الكاميرا…';
  try{
   const s=await navigator.mediaDevices.getUserMedia({video:deviceId?{deviceId:{exact:deviceId}}:{width:{ideal:1920},height:{ideal:1080}},audio:false});
   if(epoch!==version||!viewer.isConnected){s.getTracks().forEach(t=>t.stop());return}
   stream=s;video.srcObject=s;viewer.hidden=false;message.textContent='الكاميرا تعمل محليًا.';
   const sources=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput');
   if(version!==epoch)return;
   cameras.innerHTML=sources.map((x,i)=>`<option value="${esc(x.deviceId)}">${esc(x.label||'كاميرا '+(i+1))}</option>`).join('');
   cameras.value=s.getVideoTracks()[0].getSettings().deviceId||'';
  }catch{if(version===epoch){stopCapture();viewer.hidden=true;message.textContent='تعذر تشغيل الكاميرا. تحقق من اتصالها وإذن المتصفح، أو حمّل صورة محفوظة.'}}
 }
 $('startVid').onclick=()=>start();cameras.onchange=()=>start(cameras.value);
 $('endVid').onclick=()=>{stopCapture();video.srcObject=null;viewer.hidden=true;message.textContent='توقف البث.'};
 $('snap').onclick=()=>{if(!video.videoWidth)return flash('انتظر ظهور البث.');storeImg(frame(video),phase.value)};
 pictures.oninput=e=>{if(e.target.dataset.zoom)$('img'+e.target.dataset.zoom).style.width=100*e.target.value+'%'};
 pictures.onclick=e=>{
  const el=e.target,d=el.dataset;
  if(d.add){phase.value=d.add;$('localImage').click()}
  if(d.remove)storeImg(null,d.remove);
  if(!d.img)return;
  if(job.markers.length>=20)return flash('الحد الأقصى 20 علامة لكل فحص.');
  const {left,top,width,height}=el.getBoundingClientRect(),xy=(v)=>Math.round(v*1000)/10;
  const text=prompt('اسم القطعة أو وصف الملاحظة')?.trim().slice(0,100);
  if(!text)return;
  job.markers.push({side:d.img,x:xy((e.clientX-left)/width),y:xy((e.clientY-top)/height),text});write();paint().catch(failed);
 };
 notes.onclick=e=>{if(e.target.dataset.unmark!==undefined){job.markers.splice(+e.target.dataset.unmark,1);write();paint().catch(failed)}};
 paint().catch(failed);
}

