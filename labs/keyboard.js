import {$,icon,btn,block,note,row,metric,out} from './common.js';
const board=[
 'Escape | F1 F2 F3 F4 | F5 F6 F7 F8 | F9 F10 F11 F12 | PrintScreen ScrollLock Pause',
 'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace | Insert Home PageUp | NumLock NumpadDivide NumpadMultiply NumpadSubtract',
 'Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash | Delete End PageDown | Numpad7 Numpad8 Numpad9 NumpadAdd',
 'CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter | ~ ~ ~ | Numpad4 Numpad5 Numpad6 ~',
 'ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight | ~ ArrowUp ~ | Numpad1 Numpad2 Numpad3 NumpadEnter',
 'ControlLeft MetaLeft AltLeft Space AltRight MetaRight ContextMenu ControlRight | ArrowLeft ArrowDown ArrowRight | Numpad0 NumpadDecimal ~'
].map(l=>l.split(' '));
export const keys=board.flat().filter(k=>!['|','~'].includes(k));
const names={Backquote:'~',Escape:'Esc',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',NumpadDivide:'/',NumpadMultiply:'*',NumpadSubtract:'−',NumpadAdd:'+',NumpadDecimal:'.',ControlLeft:'Ctrl',ControlRight:'Ctrl',MetaLeft:'Win',MetaRight:'Win',ContextMenu:'Menu',PrintScreen:'PrtSc',ScrollLock:'ScrLk',NumLock:'Num',CapsLock:'Caps',PageUp:'PgUp',PageDown:'PgDn',Insert:'Ins',Delete:'Del'};
export function keyboardLab({session,observe}){
 const state=session.settings;state.hit??={};state.maximum??=0;
 let test=false,down=new Set(),latched={};
 function init(){
  $('lab').innerHTML=block('keyboard','خريطة المفاتيح',`<div class="between"><p>اضغط بدء ثم جرّب المفاتيح واحدًا واحدًا أو معًا. انقر إيقاف عند الانتهاء.</p>
  ${btn('toggle','play','بدء الفحص','accent')}</div>
  <div class="keysWrap"><div class="keyboard" dir="ltr">${board.map((line,i)=>`<div class="keyRow">${line.map(k=>{
   if(k==='|'||k==='~')return '<i class="'+(k==='~'?'spaceKey':'gapKey')+'"></i>';
   const size=({Tab:1.5,Backslash:1.5,Backspace:2,CapsLock:1.8,Enter:2.2,ShiftLeft:2.3,ShiftRight:2.7,Space:6.25,Numpad0:2})[k]||(i===5&&!k.startsWith('Arrow')&&!k.startsWith('Numpad')?1.25:1);
   return `<span id="k${k}" style="--size:${size}" title="${k}">${names[k]||k.replace(/^(Key|Digit|Numpad)/,'').replace(/(Left|Right)$/,'')}</span>`;
  }).join('')}</div>`).join('')}</div></div>
  <div class="metrics four">${metric('tried','مفاتيح استجابت')+metric('now','مضغوطة حاليًا')+metric('highest','أقصى تزامن')+metric('repeat','ضغطات آخر مفتاح')}</div>
  ${row('آخر مفتاح','—','last')+row('مدة الضغط','—','held')+row('المجموعة الحالية','—','keyset')}
  <div class="actions">${btn('untested','keyboard','المفاتيح المتبقية')+btn('clearBoard','reset','تصفير العدادات')}</div><p id="remaining" dir="ltr"></p>`)+note('تحتاج إلى لوحة فعلية. لا يُسجّل النص، وتُحفظ أعداد المفاتيح فقط في الجلسة. بعض مفاتيح Fn واختصارات النظام لا تصل إلى المتصفح. الخريطة لتوزيع ANSI الكامل.');
  window.addEventListener('keydown',press);window.addEventListener('keyup',release);paint();
 }
 function paint(){
  for(const k of keys){const n=$('k'+k);n.classList.toggle('held',down.has(k));n.classList.toggle('seen',!!state.hit[k]);n.title=k+' × '+(state.hit[k]||0)}
  let count=keys.filter(k=>state.hit[k]).length;
  state.maximum=Math.max(state.maximum,down.size);
  out('tried',count+' / '+keys.length);out('highest',state.maximum);out('now',down.size);out('keyset',[...down].join(' + ')||'—');
  if(count){observe('المفاتيح التي استجابت',count+' / '+keys.length);observe('أقصى عدد مفاتيح متزامنة',state.maximum)}
  if($('remaining').textContent)missing();
 }
 function press(e){
  if(!test||$('dialog').open||e.target.matches('input,select,textarea'))return;
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.cancelable)e.preventDefault();
  if(!e.code||e.code==='Unidentified'||e.repeat||down.has(e.code))return;
  down.add(e.code);latched[e.code]=performance.now();state.hit[e.code]=(state.hit[e.code]||0)+1;
  out('last',e.code);out('repeat',state.hit[e.code]);paint();
 }
 function release(e){
  if(!down.has(e.code))return;
  down.delete(e.code);out('held',e.code+' · '+Math.round(performance.now()-latched[e.code])+' ms');paint();
 }
 function missing(){out('remaining',keys.filter(k=>!state.hit[k]).join(' · ')||'اكتملت الخريطة')}
 function pause(){test=false;down.clear();paint();toggle()}
 function toggle(){const b=document.querySelector('[data-go=toggle]');b.innerHTML=icon(test?'stop':'play')+(test?'إيقاف الفحص':'بدء الفحص');b.classList.toggle('stop',test)}
 function action(a){
  if(a==='toggle'){if(test)pause();else{test=true;toggle();document.activeElement.blur()}}
  if(a==='untested'){if($('remaining').textContent)out('remaining','');else missing()}
  if(a==='clearBoard'){state.hit={};state.maximum=0;session.facts={};pause();['last','held','repeat'].forEach(k=>out(k,'—'))}
 }
 return {init,action,checks:()=>['مفاتيح الحروف','الأرقام والرموز','الأسهم والتنقل','مفاتيح الوظائف','لوحة الأرقام','الضغط المتزامن','عدم تكرار الضغطة'],pause,blur:pause,leave(){window.removeEventListener('keydown',press);window.removeEventListener('keyup',release)}};
}
