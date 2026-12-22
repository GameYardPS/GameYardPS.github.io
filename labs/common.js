const paths={
 sound:'M3 15v-3a9 9 0 0 1 18 0v3M5 12h2v8H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM19 12h-2v8h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2Z',
 screen:'M3 4h18q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V5q0-1 1-1Zm9 13v4m-5 0h10',
 mouse:'M5 10a7 7 0 0 1 14 0v5a7 7 0 0 1-14 0Zm7-4v4',
 keyboard:'M2 6h20v12H2zM5 9h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2M5 12h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2M8 15h8',
 pad:'M8 6h8c3 0 4 1 5 5l1 6c0 3-2 4-4 2l-2-3H8l-2 3c-2 2-4 1-4-2l1-6q1-5 5-5Zm-1 3v4m-2-2h4m8-1h.2m-2 2h.2',
 console:'M6 3h12v18H6zM10 21V3m4 4h.5m-.5 6v5',
 labs:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
 file:'M14 2H5v20h14V7zm0 0v6h5M8 12h8m-8 4h5',
 play:'M7 4v16l13-8z',stop:'M6 6h12v12H6z', check:'m4 12 5 5L20 6',close:'M6 6l12 12M18 6 6 18',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-4 6a7 7 0 1 0 14 0m-7 7v4m-4 0h8',
 wave:'M2 12h3l3-8 4 16 4-14 3 6h3',info:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20Zm0-12v6m0-9v.2',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',save:'M3 3h14l4 4v14H3zm5 0v6h8V3M8 21v-7h8v7',
 print:'M6 8V3h12v5m-12 9H2V8h20v9h-4m0 4H6v-8h12zm0-10h1',
 download:'M4 16v5h16v-5M12 3v12m-5-5 5 5 5-5',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 verify:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',time:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2',
 volume:'M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q7 7 0 14',
 tune:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 4v4m10 2v4m-7 2v4',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-7 3v8m4-8v8'
};
export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon=(k,n=20)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]||paths.info}"/></svg>`;
export const btn=(id,k,s,cls='')=>`<button type="button" data-go="${id}" class="btn ${cls}">${k?icon(k,19):''}${s}</button>`;
export const title=(k,s)=>`<h2>${icon(k,22)}${s}</h2>`;
export const block=(k,s,body,cls='')=>`<section class="box ${cls}">${title(k,s)}${body}</section>`;
export const options=(arr,val)=>arr.map(([v,n])=>`<option value="${esc(v)}" ${v==val?'selected':''}>${esc(n)}</option>`).join('');
export const select=(id,arr,val,name)=>`<label class="field"><span>${name}</span><select id="${id}">${options(arr,val)}</select></label>`;
export const slider=(id,name,v,min=0,max=100,unit='%',step=1)=>`<label class="field range"><span>${name}<output id="${id}Out" dir="ltr">${v}${unit}</output></span><input type="range" id="${id}" value="${v}" min="${min}" max="${max}" step="${step}" data-unit="${unit}"></label>`;
export const note=s=>`<div class="note">${icon('info',18)}<span>${s}</span></div>`;
export const row=(k,v,id='')=>`<div class="line"><span>${esc(k)}</span><b dir="auto" id="${esc(id)}">${esc(v)}</b></div>`;
export const metric=(id,s,v='—')=>`<div class="metric"><span>${s}</span><b id="${id}" dir="auto">${esc(v)}</b></div>`;
export const tabset=(arr,id)=>`<div class="tabs">${arr.map(([k,i,s])=>btn(k,i,s,k===id?'chosen':'')).join('')}</div>`;
export function out(id,v){let e=$(id);if(e&&e.textContent!==String(v))e.textContent=v}
let toastTimer;
export function toast(s){
 let el=$('toaster');($('dialog').open?$('dialog'):document.body).append(el);
 el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4200);
}
export function close(){document.body.append($('toaster'));$('toaster').classList.remove('show');$('dialog').close();$('dialog').innerHTML=''}
export function pop(s,body){
 close();$('dialog').innerHTML=`<div class="dialogTop"><h2 id="dTitle">${s}</h2><button data-go="close" class="square" aria-label="إغلاق">${icon('close')}</button></div>${body}`;
 $('dialog').setAttribute('aria-labelledby','dTitle');$('dialog').showModal();
}
export function download(name,data){
 const a=document.createElement('a'),url=URL.createObjectURL(data instanceof Blob?data:new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
export function db(x){return x>0?Math.max(-100,20*Math.log10(x)):-100}
export function levels(samples){
 let peak=0,power=0,saturated=0;
 for(let x of samples){power+=x*x;peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=.995)saturated++}
 return {rms:db(Math.sqrt(power/(samples.length||1))),peak:db(peak),saturated};
}
export function timing(times){
 const gaps=times.slice(1).map((x,i)=>x-times[i]).filter(x=>x>=0&&Number.isFinite(x));
 const elapsed=times.at(-1)-times[0];
 if(gaps.length<5||elapsed<30)return null;
 gaps.sort((a,b)=>a-b);
 return {hz:Math.round(gaps.length*1000/elapsed),p95:gaps[Math.ceil(gaps.length*.95)-1],max:gaps.at(-1),mean:elapsed/gaps.length};
}
export const fmtDate=x=>new Date(x).toLocaleString('ar-LY-u-nu-latn',{dateStyle:'medium',timeStyle:'short'});
export const verdicts=['لم يُفحص','سليم','ملاحظة','خلل','لا ينطبق'];
export const Store='gameyard.labs.v1.';
export const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(Store+k))??d}catch{return d}};
export const save=(k,d)=>{try{localStorage.setItem(Store+k,JSON.stringify(d));return true}catch{toast('تعذّر الحفظ في هذا المتصفح. صدّر نسخة من التقرير.');return false}};
export function summarize(checks){
 const done=checks.filter(x=>[1,2,3].includes(x.state));
 const applicable=checks.filter(x=>x.state!==4);
 return {done:done.length,total:applicable.length,issues:done.filter(x=>x.state===3).length,warnings:done.filter(x=>x.state===2).length};
}
export const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export const decode64=s=>{if(!/^[\w-]+$/.test(s))throw Error();return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))};
export async function verifyCert(token,issuer){
 if(!token||token.length>2400||token.split('.').length!==2)throw Error();
 const [payload,sig]=token.split('.'),bytes=decode64(payload),signature=decode64(sig);
 if(base64url(bytes)!==payload||base64url(signature)!==sig)throw Error();
 const key=await crypto.subtle.importKey('jwk',issuer,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,new TextEncoder().encode('GameYard.1.'+payload)))throw Error();
 const doc=JSON.parse(new TextDecoder().decode(bytes));
 if(doc.v!==1||!doc.id||!doc.model||!doc.day)throw Error();
 return doc;
}
