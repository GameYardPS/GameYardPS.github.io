const paths={
 pad:'M7 5h10q3.5 0 4.3 4.5l1.2 7q.6 5-3.5 3L15.5 16h-7L5 19.5q-4.1 2-3.5-3l1.2-7Q3.5 5 7 5ZM6 10.5h5m-2.5-2.5v5m7-1h.1m2-3h.1',
 target:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
 tune:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 tools:'M14 5a5.5 5.5 0 0 0-1.5 6L4 19.5a1.8 1.8 0 0 0 2.5 2.5l8.5-8.5A5.5 5.5 0 0 0 22 7l-4 4-4-4 4-4a6 6 0 0 0-4 2Z',
 file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12q2 0 2-2V8ZM14 2v6h6M8 12h8m-8 5h6',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q9 10 0 20-9-10 0-20Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.7 2.5q-1.7 1-1.7 2.5M12 17.4v.1',
 plug:'M9 2v6m6-6v6M5 8h14m-2 0v5a5 5 0 1 1-10 0V8m5 10v4',
 usb:'M12 22V3m-3 3 3-4 3 4M12 17l-6-4v-3m6 4 6-4V7m-1-2h2v2h-2ZM7 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
 play:'M6 4q0-1.5 1.5-.6L21 12 7.5 20.6Q6 21.5 6 20Z',
 stop:'M5 5h14v14H5Z',
 expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 down:'M6 9l6 6 6-6',
 wave:'M2 12h5l3-9 4 18 3-9h5',
 battery:'M4 6h14q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Zm18 4.5v3',
 buttons:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm7 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-7 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-7-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 circle:'M21 12a9 9 0 1 1-9-9m4 .9.3.1m3 2 .2.3m1.2 2 .1.2M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM14 10l3-3',
 rumble:'M8 5h8v14H8ZM5 8l-2 4 2 4m14-8 2 4-2 4M2 6l-1 2m21-2 1 2M2 18l-1-2m21 2 1-2',
 speed:'M3 18a10 10 0 1 1 18 0H3Zm9-5 5-5M9 15a3 3 0 0 1 6 0',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 close:'M6 6l12 12M18 6 6 18',
 stick:'M8 9a4 4 0 1 1 8 0 4 4 0 1 1-8 0Zm4 4v5m-5-3q-5 1-5 3 0 3 10 3t10-3q0-2-5-3',
 check:'M4 13l5 5L20 6',
 save:'M4 3h13l4 4v14H3V3ZM7 3v6h9V3M7 21v-8h10v8',
 print:'M6 8V3h12v5M6 18H3V8h18v10h-3m-12-4h12v8H6ZM17 11h1',
 download:'M4 16v5h16v-5M12 2v14m-5-5 5 5 5-5',
 light:'M8 17q0-2-2-4a7 7 0 1 1 12 0q-2 2-2 4ZM9 21h6',
 lock:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2ZM7 10V7a5 5 0 0 1 10 0v3m-5 5v2',
 audio:'M4 9v6h4l6 5V4L8 9ZM17 8q4 4 0 8m3-11q6 7 0 14',
 touch:'M3 16V5q0-2 2-2h14q2 0 2 2v9M9 15v-5a2 2 0 0 1 4 0v4l5 1q3 1 1 7H10l-5-5q-1-4 4-2Z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.1',
 history:'M3 11a9 9 0 1 1 2 7M3 4v7h7m2-4v5l3 2',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 link:'M9 8H7a4 4 0 1 0 0 8h2m6-8h2a4 4 0 1 1 0 8h-2m-7-4h8'
};
export const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const btn=(id,ic,s,cls='')=>`<button type="button" class="btn ${cls}" data-act="${id}">${ic?icon(ic):''}${s}</button>`;
export const tool=(id,ic,label)=>`<button type="button" class="tool" title="${label}" aria-label="${label}" data-act="${id}">${icon(ic)}</button>`;
export const select=(id,options,val,label,attr='')=>`<label class="select">${icon('down',16)}<select id="${id}" aria-label="${label}" ${attr}>${options.map(([k,x])=>`<option value="${esc(k)}" ${String(k)===String(val)?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
export const slider=(id,title,val,min=0,max=100,unit='%',step=1)=>`<label class="slider"><span>${title}<output dir="ltr" for="${id}">${val}${unit}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" data-unit="${unit}"></label>`;
export const title=(ic,str)=>`<h2>${icon(ic,22)}${str}</h2>`;
export const pct=(v,d=1)=>Number.isFinite(v)?(100*v).toFixed(d)+'%':'—';
export function draw(canvas,x,y,history=[],zones=null,threshold=0,alt=null){
 if(!canvas)return;
 const token=[x,y,threshold,alt,zones,history.length,history[0],history.at(-1)].join('|');
 if(canvas.lastPlot===token)return;
 canvas.lastPlot=token;
 const ctx=canvas.getContext('2d');
 const green='#b2ff36',r=164;
 ctx.clearRect(0,0,400,400);ctx.save();ctx.translate(200,200);
 const line=(x1,y1,x2,y2,color,width=1.6)=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 const circle=(r,c,w=1.8,fill=false,x=0,y=0)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=c;ctx.fill()}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}};
 const glow=ctx.createRadialGradient(0,0,0,0,0,r);glow.addColorStop(0,'#9eff1911');glow.addColorStop(1,'#adff1502');circle(r,glow,1,true);
 ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
 for(let i=-5;i<6;i++){
  if(!i)continue;const a=i*r/6;line(-r,a,r,a,'#ffffff10',1.2);line(a,-r,a,r,'#ffffff10',1.2);
 }
 ctx.restore();
 for(let i=0;i<80;i++){
  const a=Math.PI*i/40,cs=Math.cos(a),sn=Math.sin(a),major=i%5===0,z=major?192:185;
  line(cs*174,sn*174,cs*z,sn*z,i%20===0?green:major?'#80878c':'#454c54',major?3:2);
 }
 circle(r,'#707882',2);circle(r*.75,'#414851',1.3);circle(r*.5,'#414851',1.3);circle(r*.25,'#414851',1.3);
 line(-r-4,0,r+4,0,'#828993',1.8);line(0,-r-4,0,r+4,'#828993',1.8);
 if(threshold){circle(r*threshold,'#ffc45228',1,true);circle(r*threshold,'#f3bb53',1.8)}
 if(zones)zones.forEach((radius,i)=>{
   if(radius===null)return;
   const a=i*2*Math.PI/zones.length,b=Math.min(1.17,radius)*r;
   ctx.strokeStyle=Math.abs(1-radius)>.1?'#feb454':green;ctx.lineWidth=5;
   ctx.beginPath();ctx.arc(0,0,b,a-Math.PI/zones.length,a+Math.PI/zones.length);ctx.stroke();
 });
 if(history.length>1)for(let i=1;i<history.length;i++)line(history[i-1][0]*r,history[i-1][1]*r,history[i][0]*r,history[i][1]*r,'rgba(182,255,54,'+(i/history.length*.84)+')',4);
 if(alt)circle(10,'#64cffa',3.5,false,r*alt[0],r*alt[1]);
 ctx.shadowColor=green;ctx.shadowBlur=20;circle(11,green,0,true,r*x,r*y);ctx.shadowBlur=0;circle(19,'#b0ff3847',2.6,false,r*x,r*y);
 ctx.restore();
}

