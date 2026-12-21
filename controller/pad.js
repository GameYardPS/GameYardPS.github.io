import {names,family} from './core.js';
// Original GameYard front views. Each control is a live SVG target.
const defs=`<defs>
<linearGradient id="shell" x2="0.16" y2="1"><stop stop-color="#b5bcc4"/><stop offset=".035" stop-color="#fcfdff"/><stop offset=".28" stop-color="#edeff3"/><stop offset=".68" stop-color="#d1d6df"/><stop offset=".87" stop-color="#abb1bd"/><stop offset="1" stop-color="#868b96"/></linearGradient>
<linearGradient id="side" x1="0" x2=".96" y2=".4"><stop stop-color="#626874"/><stop offset=".075" stop-color="#aeb4be"/><stop offset=".17" stop-color="#e7eaf1"/><stop offset=".46" stop-color="#f7f8fb"/><stop offset=".75" stop-color="#e4e8ee"/><stop offset=".95" stop-color="#aab0bd"/><stop offset="1" stop-color="#696e76"/></linearGradient>
<linearGradient id="panel" x1=".1" y1="0" x2=".2" y2=".99"><stop stop-color="white"/><stop offset=".18" stop-color="#f7f8fa"/><stop offset=".81" stop-color="#dfe2e7"/><stop offset="1" stop-color="#bfc6cf"/></linearGradient>
<linearGradient id="frame" x2="0" y2="1"><stop stop-color="#08090d"/><stop offset=".16" stop-color="#41454d"/><stop offset=".24" stop-color="#25272d"/><stop offset=".5" stop-color="#17191e"/><stop offset=".76" stop-color="#26282d"/><stop offset=".86" stop-color="#111217"/><stop offset="1" stop-color="#07080a"/></linearGradient>
<linearGradient id="topKey" x2="0" y2="1"><stop stop-color="#14161b"/><stop offset=".15" stop-color="#43474f"/><stop offset=".3" stop-color="#212329"/><stop offset="1" stop-color="#08090b"/></linearGradient>
<radialGradient id="ball" cx=".48" cy=".25" r=".76"><stop stop-color="#484b52"/><stop offset=".46" stop-color="#22242a"/><stop offset=".83" stop-color="#101114"/><stop offset=".93" stop-color="#34363b"/><stop offset="1" stop-color="#0c0d0f"/></radialGradient>
<radialGradient id="thumb" cx=".48" cy=".55" r=".55"><stop stop-color="#34373d"/><stop offset=".6" stop-color="#27292e"/><stop offset=".79" stop-color="#1c1e22"/><stop offset=".82" stop-color="#393d45"/><stop offset=".92" stop-color="#212329"/><stop offset="1" stop-color="#101114"/></radialGradient>
<radialGradient id="key" cx=".48" cy=".35" r=".65"><stop stop-color="#eef1f6"/><stop offset=".82" stop-color="#d8dce1"/><stop offset=".88" stop-color="#f6f8fb"/><stop offset="1" stop-color="#a4a9b1"/></radialGradient>
<linearGradient id="hat" x2="0" y2="1"><stop stop-color="#f5f7fa"/><stop offset=".83" stop-color="#ced2d8"/><stop offset="1" stop-color="#adb1ba"/></linearGradient>
<filter id="soft" x="-60%" y="-60%" width="220%" height="240%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#04070a" flood-opacity=".65"/></filter>
<filter id="shine" x="-50%" y="-50%" width="200%" height="210%"><feGaussianBlur stdDeviation="5"/></filter>
<pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".81" fill="#61656d" opacity=".22"/></pattern>
<pattern id="rubber" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".68" fill="#a0a6af" opacity=".17"/></pattern>
</defs>`;
const both=s=>s+'<g transform="translate(760 0) scale(-1 1)">'+s+'</g>';
const key=(i,inside,attr='')=>`<g class="part" data-key="${i}" ${attr}>${inside}</g>`;
function shoulders(){
  return [0,1].map(i=>`<g transform="${i?'translate(760 0) scale(-1 1)':''}">`+key(i+6,'<path class="press" fill="url(#topKey)" stroke="#585d63" d="M119 59L124 30Q125 17 140 13Q186 0 213 11L225 44Z"/>')+key(i+4,'<path class="press" fill="url(#topKey)" stroke="#666b73" stroke-width="1.5" d="M99 96L105 62Q107 45 122 39Q183 19 222 30L239 59Z"/>')+'</g>').join('');
}
function stick(x,y,i,light=false){
  return `<g transform="translate(${x} ${y})">
    <circle r="71" cy="2" fill="url(#frame)" stroke="${light?'#a8acb4':'#0a0b0e'}" stroke-width="3"/>
    <circle r="64" fill="#0d0f13" stroke="#42464e" stroke-width="2"/>
    <circle r="59" fill="url(#ball)" stroke="#0a0a0d" stroke-width="3"/>
    <g id="thumb${i}" filter="url(#soft)">`+key(i+10,`<circle r="49" cy="4" fill="#050507"/><circle class="press" r="49" fill="url(#thumb)" stroke="#0e0f12" stroke-width="1.5"/><circle r="44.5" stroke="#5c6069" stroke-opacity=".68" stroke-width="4.5" stroke-dasharray="1 2.2" fill="none"/><circle r="39" fill="url(#rubber)"/><path d="M-35 -32Q0 -63 35 -32" fill="none" stroke="#9ba0a8" opacity=".36" stroke-width="1.6"/>`,`data-stick="${i}"`)+`</g></g>`;
}
function dpad(x,y,dark=false){
  return `<g transform="translate(${x} ${y})">`+[12,15,13,14].map((k,i)=>key(k,`<path d="M-22 -55Q-20 -65 -10 -65H10Q20 -65 22 -55L21 -28Q21 -22 16 -18L5 -8Q0 -4 -5 -8L-16 -18Q-21 -22 -21 -28Z" stroke="${dark?'#08090b':'#7b818a'}" stroke-width="2.6" fill="${dark?'url(#frame)':'url(#hat)'}" class="press"/>
  <path d="M-8 -41L0 -51L8 -41Z" fill="${dark?'#a1a4aa':'#737880'}"/>`,`transform="rotate(${i*90})"`)).join('')+'</g>';
}
function face(x,y,m,d=61){
  const sony=family(m),chars=names(m);
  const symbols=['<path d="M-11 -11L11 11 M-11 11L11 -11"/>','<circle r="13.5"/>','<rect x="-12" y="-12" width="24" height="24" rx="1"/>','<path d="M0 -15L15 12H-15Z"/>'];
  return [[0,d],[d,0],[-d,0],[0,-d]].map(([a,b],i)=>key(i,`<circle cy="1.7" r="25.5" fill="${sony?'#7b8089':'#070809'}"/><circle cy="0" r="23.5" class="press" fill="${sony?'url(#key)':'url(#ball)'}" stroke="${sony?'#afb4bb':'#454850'}" stroke-width="1.2"/>
    ${sony?'<g fill="none" stroke="#636974" stroke-width="3.1" stroke-linejoin="round">'+symbols[i]+'</g>':`<text fill="${m==='xbox'?['#a1dc4b','#ff7463','#71b4ff','#ffcd45'][i]:'#f1f2f4'}" font-size="27" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" y="9">${chars[i]}</text>`}`,`transform="translate(${x+a} ${y+b})"`)).join('');
}
function small(i,x,y,angle=0,dark=false){
  return key(i,`<rect x="-10" y="-19" width="20" height="38" rx="10" fill="#2d3038" stroke="#aeb4be"/><rect x="-7" y="-18" width="14" height="33" rx="7" fill="${dark?'#33363f':'url(#panel)'}" class="press"/>
   <path fill="none" stroke="${dark?'#aeb2bd':'#727986'}" stroke-width="2" d="${i===8?'M-7 -26L-11 -32 M0 -27V-35 M7 -26L11 -32':'M-7 -26H7 M-7 -30H7 M-7 -34H7'}"/>`,`transform="translate(${x} ${y}) rotate(${angle})"`);
}
const center=(y=241)=>key(16,`<path fill="#08090c" stroke="#47494f" stroke-width="1.4" class="press" d="M-8 -16Q12 -13 13 -5V2Q11 7 5 4V-5Q5 -9 1 -9V19L-8 16Z M-11 1L-23 6Q-33 11 -20 13L-11 14V10L-17 9L-11 6Z M4 8L12 5Q25 3 28 8Q30 12 5 19V14L18 9Q17 7 4 12Z"/>`,`transform="translate(380 ${y})"`);
function dual(m){
  const old=m==='ps4',edge=m==='edge';
  if(old)return shoulders()+`<path fill="url(#frame)" stroke="#555961" stroke-width="3" d="M205 40Q135 32 84 87C33 182 12 370 29 414C47 464 111 465 141 413L208 318Q230 357 311 324H449Q530 357 552 318L619 413C649 465 713 464 731 414C748 370 727 182 676 87Q625 32 555 40Z"/>`+both('<circle cx="153" cy="152" r="107" stroke="#43474e" stroke-width="3" fill="url(#ball)"/>')+key(17,'<rect x="264" y="45" width="232" height="126" rx="24" fill="#262a32" stroke="#6c7076" stroke-width="3" class="press"/><rect x="270" y="49" width="220" height="120" rx="24" fill="url(#rubber)"/>')+small(8,235,82,10,true)+small(9,525,82,-10,true)+center(264)+dpad(153,150)+face(607,150,m)+stick(262,276,0)+stick(498,276,1);
  const shell='M380 41C321 42 263 39 224 36C164 34 112 47 87 93C57 147 9 338 17 404Q20 447 47 455C86 467 119 423 154 366Q173 333 201 314C228 342 260 349 299 330L461 330C500 349 532 342 559 314Q587 333 606 366C641 423 674 467 713 455Q740 447 743 404C751 338 703 147 673 93C648 47 596 34 536 36C497 39 439 42 380 41Z';
  const grip='M224 37Q134 26 92 86C61 131 10 336 18 402Q22 446 48 454C89 464 132 392 162 340Q188 295 213 279Q223 228 299 207L275 143L249 59Z';
  const panel='M260 41Q380 45 500 41Q516 41 513 58L492 151Q487 173 466 173H294Q273 173 268 151L247 58Q244 41 260 41Z';
  return shoulders()+`<path d="${shell}" fill="url(#shell)" stroke="#9298a4" stroke-width="2.5"/>
    <path fill="url(#frame)" d="M236 46H524Q533 173 607 228C655 254 682 352 695 426Q698 443 709 453C660 475 619 384 582 339Q562 314 545 323Q507 356 458 329H302Q253 356 215 323Q198 314 178 339C141 384 100 475 51 453Q62 443 65 426C78 352 105 254 153 228Q227 173 236 46Z"/>
    ${both(`<path d="${grip}" fill="url(#side)"/><path d="M61 451Q104 441 150 346Q194 253 224 239Q262 220 291 214L266 149L242 50Q272 196 211 229Q168 251 135 332Q87 437 61 451" fill="#acb3bf" opacity=".4"/>
    <path d="M240 45L261 149Q265 169 278 175" stroke="var(--led)" stroke-width="14" filter="url(#shine)" opacity=".88" fill="none"/>
    <path d="M240 45L261 149Q265 169 278 175" stroke="var(--led)" stroke-width="6" fill="none"/><path d="M88 98Q123 34 221 40" stroke="#fff" opacity=".85" fill="none" stroke-width="3"/>`)}
    ${key(17,`<path class="press" d="${panel}" stroke="#787e89" fill="${edge?'url(#frame)':'url(#panel)'}" stroke-width="1.8"/><path d="${panel}" fill="url(#dots)"/>`)}
    ${small(8,218,86,-12)}${small(9,542,86,12)}
    ${Array.from({length:4},(_,i)=>Array.from({length:11-i*2},(_,j)=>`<circle cx="${380+(j-5+i)*8}" cy="${187+i*7}" r="2" fill="#08090a" stroke="#454950" stroke-width=".6"/>`).join('')).join('')}
    ${dpad(155,153,edge)}${face(605,153,m)}${center(242)}
    ${key(18,'<rect class="press" x="358" y="278" width="44" height="10" rx="5" fill="url(#frame)" stroke="#55585f"/><path stroke="#848992" stroke-width="2" d="M376 295v4q4 5 8 0v-4M380 302v3 M373 294l14 12"/><rect x="378" y="292" width="4" height="8" rx="2" fill="#9195a0"/>')}
    ${stick(261,265,0)}${stick(499,265,1)}
    ${edge?key(19,'<path d="M242 329Q265 334 286 327L287 351Q265 361 243 353Z" fill="#494c54" class="press"/>')+key(20,'<path d="M518 329Q495 334 474 327L473 351Q495 361 517 353Z" fill="#494c54" class="press"/>'):''}`;
}
function other(m){
  const light=m==='xbox';return shoulders()+`<path d="M190 43Q380 61 570 43C651 44 674 97 707 213Q771 442 700 450Q657 462 575 328Q555 303 516 307L244 307Q205 303 185 328Q103 462 60 450Q-11 442 53 213C86 97 109 44 190 43Z" fill="${light?'url(#shell)':'url(#frame)'}" stroke="#737885" stroke-width="3"/>
  ${both('<path fill="none" stroke="#878b91" opacity=".5" stroke-width="2" d="M104 78Q-13 419 177 327"/>')}
  ${key(16,'<circle cx="380" cy="112" r="31" fill="url(#ball)" class="press"/><path d="M363 94Q382 103 399 129Q382 106 362 129Q379 103 397 94L380 101Z" stroke="#a4f936" fill="#a4f936" stroke-width="3"/>')}
  ${[8,9].map((i,j)=>key(i,`<circle r="16" class="press" fill="url(#ball)"/><text fill="#fff" font-size="20" text-anchor="middle" y="7">${j?'+':'−'}</text>`,`transform="translate(${320+j*120} 160)"`)).join('')}
  ${stick(153,158,0,light)}${stick(482,249,1,light)}${dpad(278,249,true)}${face(607,147,m,55)}`;
}
export function padSVG(m){
  return `<svg class="controller" viewBox="0 0 760 480" role="img" aria-label="GameYard · ${m}">${defs}${family(m)?dual(m):other(m)}</svg>`;
}

