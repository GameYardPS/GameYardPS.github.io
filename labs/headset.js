// Interactive left/right transducer diagram as seen by the wearer.
export function headset(){
 const cup=(i)=>`<g transform="${i?'translate(530 0) scale(-1 1)':''}" id="ear${i}" class="ear">
  <path d="M95 167q-13-56 35-95" stroke="#070b0d" stroke-width="23" fill="none"/>
  <path d="M95 167q-13-56 35-95" stroke="url(#titan)" stroke-width="15" fill="none"/>
  <path d="M95 156q-12-44 32-83" stroke="#91a4ad" opacity=".55" stroke-width="2" fill="none"/>
  <g transform="rotate(-13 119 211)">
   <rect x="85" y="118" width="33" height="49" rx="10" fill="url(#rim)" stroke="#07090a" stroke-width="3"/>
   <path d="M92 135h19m-19 6h19m-19 6h19" stroke="#050608" stroke-width="3"/>
   <rect x="103" y="131" width="76" height="173" rx="37" fill="url(#pad)" stroke="#080b0e" stroke-width="4"/>
   <rect x="148" y="135" width="46" height="166" rx="25" fill="url(#cushion)" stroke="#030508" stroke-width="3"/>
   <path d="M174 146q13 3 13 25v93q0 21-13 25" fill="none" stroke="#92979b" opacity=".32" stroke-width="1.7"/>
   <path d="M162 146v143" stroke="#6b737a" stroke-width="1" stroke-dasharray="3 5" opacity=".6"/>
   <rect x="73" y="143" width="73" height="148" rx="36" fill="url(#titan)" stroke="#0a0e13" stroke-width="4"/>
   <rect x="69" y="152" width="64" height="130" rx="30" fill="url(#rim)" stroke="#636d79" stroke-width="1.3"/>
   <rect x="74" y="157" width="54" height="120" rx="26" fill="url(#mesh)" stroke="currentColor" stroke-width="3" class="light"/>
   <circle cx="101" cy="216" r="20" fill="#11161a" stroke="#3e464c"/>
   <text x="101" y="223" text-anchor="middle" font-size="22" font-family="Alex,sans-serif" font-weight="700" fill="currentColor" transform="${i?'translate(202 0) scale(-1 1)':''}">${i?'R':'L'}</text>
   <path d="M111 285q-29 1-38-19" stroke="#94a5af" stroke-width="1.5" fill="none"/>
  </g>
  ${[0,1,2].map(j=>`<path class="air" d="M${51-j*12} ${203-j*13}q${-10-j*7} ${19+j*13} 1 ${38+j*26}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="3"/>`).join('')}
 </g>`;
 return `<svg viewBox="0 0 530 361" dir="ltr" class="headset" role="img" aria-label="مخطط قناتي السماعة اليسرى واليمنى">
 <defs>
 <linearGradient id="titan"><stop stop-color="#222b33"/><stop offset=".28" stop-color="#697782"/><stop offset=".53" stop-color="#343e46"/><stop offset="1" stop-color="#10151b"/></linearGradient>
 <linearGradient id="cushion"><stop stop-color="#12171e"/><stop offset=".25" stop-color="#343b45"/><stop offset=".65" stop-color="#22282f"/><stop offset="1" stop-color="#090b10"/></linearGradient>
 <linearGradient id="pad"><stop stop-color="#14191c"/><stop offset=".6" stop-color="#343a44"/><stop offset="1" stop-color="#090d13"/></linearGradient>
 <linearGradient id="rim" x2="0" y2="1"><stop stop-color="#56616b"/><stop offset=".28" stop-color="#242b34"/><stop offset=".85" stop-color="#11141a"/><stop offset="1" stop-color="#343943"/></linearGradient>
 <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#252b30"/><circle cx="2" cy="2" r="1.4" fill="#050709"/></pattern>
 <linearGradient id="band" x2="0" y2="1"><stop stop-color="#424e57"/><stop offset=".16" stop-color="#171e25"/><stop offset=".5" stop-color="#303b41"/><stop offset="1" stop-color="#080b0e"/></linearGradient>
 <radialGradient id="shadow"><stop stop-color="#000" stop-opacity=".76"/><stop offset="1" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="266" cy="330" rx="190" ry="21" fill="url(#shadow)"/>
 <path d="M124 157C126 1 404 1 406 157" fill="none" stroke="#080b0f" stroke-width="42"/>
 <path d="M128 152C127 3 403 3 402 152" fill="none" stroke="url(#cushion)" stroke-width="31"/>
 <path d="M107 146C108 -17 422 -17 423 146" fill="none" stroke="#0a0d12" stroke-width="38"/>
 <path d="M107 146C108 -17 422 -17 423 146" fill="none" stroke="url(#band)" stroke-width="33"/>
 <path d="M99 122C119 -28 411 -28 431 122" stroke="#81909a" stroke-width="2" opacity=".59" fill="none"/>
 <path d="M119 114C148 -5 382 -5 411 114" stroke="#b1fa38" stroke-width="2.5" opacity=".8" fill="none"/>
 ${cup(0)}${cup(1)}
 <path d="M118 267C145 317 183 321 243 306" fill="none" stroke="#06090d" stroke-linecap="round" stroke-width="12"/>
 <path d="M118 267C145 317 183 321 243 306" fill="none" stroke="#505a61" stroke-linecap="round" stroke-width="5"/>
 <circle cx="118" cy="267" r="9" fill="#2f373d" stroke="#0c0d0f" stroke-width="4"/>
 <g transform="rotate(-9 245 304)"><rect x="222" y="292" width="54" height="23" rx="11" fill="url(#rim)" stroke="#090f16" stroke-width="3"/><path d="M237 300v7m6-7v7m6-7v7" stroke="#06080c" stroke-width="2.6"/><rect id="micDot" x="261" y="300" width="6" height="6" rx="3" fill="#78828b"/></g>
 <g fill="#b1fa38" opacity=".7">${[8,19,42,24,67,37,15,39,23,13,5].map((n,i)=>`<rect class="wavebar" x="${223+8*i}" y="${201-n/2}" width="4.5" rx="2.25" height="${n}"/>`).join('')}</g>
 </svg>`;
}
