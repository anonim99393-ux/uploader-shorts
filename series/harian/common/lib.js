// h24 shared Canvas2D helpers. Each film sets SUBSTYLE and defines draw(t).
// a negative radius (overshooting ease) must not stop the render
for(const n of['arc','ellipse']){const P=CanvasRenderingContext2D.prototype,f=P[n];P[n]=function(x,y,a,...r){if(n==='ellipse')r[0]=Math.max(0,r[0]);return f.call(this,x,y,Math.max(0,a),...r)}}
const W=1080,H=1920,PI=Math.PI,TAU=PI*2;
const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh';document.body.appendChild(cv);
let g=cv.getContext('2d');const main=g;
const mk=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=k=>{k=cl(k);return k*k*(3-2*k)},eo=k=>1-Math.pow(1-cl(k),3),ei=k=>Math.pow(cl(k),3);
const back=(k,c=1.9)=>{k=cl(k);return k<=0?0:1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)},seg=(t,a,b)=>cl((t-a)/(b-a)),now=(t,a,b)=>t>=a&&t<b,win=(t,a,b,f=.3)=>cl((t-a)/f)*cl((b-t)/f);
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)},noise=x=>{const i=Math.floor(x),f=x-i;return lerp(hash(i),hash(i+1),f*f*(3-2*f))},hit=(t,a,k=6)=>t<a?0:Math.exp(-(t-a)*k);
const D=window.DATA,DUR=D.dur,Ls=i=>D.lines[i]?D.lines[i].s:DUR,Le=i=>D.lines[i].e;window.DUR=DUR;
const li=t=>{let k=0;for(const l of D.lines)if(t>=l.s-.12)k=l.i;return k};               // current line index
const spk=t=>{for(const l of D.lines)if(t>=l.s&&t<l.e)return l.spk;return null};
const lip=(t,who)=>{for(const l of D.lines)if(t>=l.s&&t<l.e){if(who&&l.spk!==who)return 0;const a=D.lips[l.i],k=Math.floor((t-l.s)*30);return a[k]||0}return 0};
const at=(i,s)=>{const l=D.lines[i];for(const c of l.chunks)if(c.t.toLowerCase().includes(s.toLowerCase())){const j=c.t.toLowerCase().indexOf(s.toLowerCase());return c.s+(c.e-c.s)*j/c.t.length}console.error('at?',i,s);return l.s};  // time a word is said
const blink=(t,s=0)=>((t*.31+hash(s))%1)<.035?.08:1;
// drawing
function sty(f,s,lw){if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||6;g.stroke()}}
g.lineJoin=g.lineCap='round';
const RR=(x,y,w,h,r,f,s,lw)=>{g.beginPath();g.roundRect(x,y,w,h,r);sty(f,s,lw)},CC=(x,y,r,f,s,lw)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);sty(f,s,lw)},EL=(x,y,a,b,f,s,lw,rot=0)=>{g.beginPath();g.ellipse(x,y,Math.max(0,a),Math.max(0,b),rot,0,TAU);sty(f,s,lw)};
const SV=(d,f,s,lw)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=lw||6;g.stroke(p)}};
const PG=(p,f,s,lw,close=true)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath();sty(f,s,lw)};
const LN=(x1,y1,x2,y2,s,lw)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=s;g.lineWidth=lw||6;g.stroke()};
const CV=(p,s,lw)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length-1;i++){const m=[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];g.quadraticCurveTo(...p[i],...(i===p.length-2?p[i+1]:m))}if(p.length===2)g.lineTo(...p[1]);g.strokeStyle=s;g.lineWidth=lw||6;g.stroke()};
const G=(x,y,s,r,fn)=>{g.save();g.translate(x,y);g.rotate(r||0);if(Array.isArray(s))g.scale(s[0],s[1]);else g.scale(s,s);fn();g.restore()};
const LG=(x0,y0,x1,y1,...st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>Array.isArray(c)?q.addColorStop(c[0],c[1]):q.addColorStop(i/(st.length-1),c));return q};
const RG=(x,y,r0,r1,...st)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);st.forEach((c,i)=>Array.isArray(c)?q.addColorStop(c[0],c[1]):q.addColorStop(i/(st.length-1),c));return q};
const AL=(a,fn)=>{const o=g.globalAlpha;g.globalAlpha=o*cl(a);fn();g.globalAlpha=o};
let FONT='Lilita';
function TX(s,x,y,size,c,o={}){g.save();g.translate(x,y);g.rotate(o.rot||0);const k=o.k??1;g.scale(k,k);g.font=`${o.w||''} ${size}px ${o.f||FONT}`;if(o.ls)g.letterSpacing=o.ls+'px';if(o.max){const w=g.measureText(s).width;if(w>o.max)g.font=`${o.w||''} ${size*o.max/w}px ${o.f||FONT}`}
  g.textAlign=o.al||'center';g.textBaseline='middle';g.lineJoin='round';if(o.sh){g.fillStyle=o.sh;if(o.st){g.strokeStyle=o.sh;g.lineWidth=o.lw||size*.2;g.strokeText(s,o.dx??6,o.dy??8)}g.fillText(s,o.dx??6,o.dy??8)}if(o.st){g.strokeStyle=o.st;g.lineWidth=o.lw||size*.2;g.strokeText(s,0,0)}g.fillStyle=c;g.fillText(s,0,0);g.restore()}
function wrapT(s,size,max,f=FONT,w=''){g.save();g.font=`${w} ${size}px ${f}`;const wd=s.split(' '),tot=g.measureText(s).width;let n=Math.ceil(tot/max),best=null;for(;n<5;n++){const rec=(i,k,acc,mx)=>{if(k===1){const l=wd.slice(i).join(' '),m=Math.max(mx,g.measureText(l).width);if(!best||m<best[0])best=[m,[...acc,l]];return}for(let j=i+1;j<=wd.length-k+1;j++){const l=wd.slice(i,j).join(' ');rec(j,k-1,[...acc,l],Math.max(mx,g.measureText(l).width))}};best=null;if(wd.length>=n)rec(0,n,[],0);if(best&&best[0]<=max)break}g.restore();return best?best[1]:[s]}
// subtitles: SUB={size,f,c,st,lw,y,max,lh,box,colors:{spk:color},up}
function subs(t,o){for(const l of D.lines)for(const c of l.chunks)if(t>=c.s-(l.i===0&&c===l.chunks[0]?1:0)&&t<c.e){const s=o.up?c.t.toUpperCase():c.t,L=wrapT(s,o.size,o.max||900,o.f||FONT,o.w),k=t<.3?1:lerp(.9,1,back((t-c.s)/.14)),lh=o.lh||o.size*1.14,y=(o.y||1330)-(L.length-1)*lh/2;
  g.save();g.translate(540,y+(L.length-1)*lh/2);g.scale(k,k);g.translate(-540,-(y+(L.length-1)*lh/2));if(o.box)o.box(L,y,lh,l.spk);L.forEach((q,i)=>TX(q,540,y+i*lh,o.size,(o.colors||{})[l.spk]||o.c,{st:o.two?((o.colors||{})[l.spk]||o.c):o.st,lw:o.two?o.size*.07:o.lw,sh:o.sh,f:o.f,w:o.w,dx:o.dx,dy:o.dy}));g.restore();return}}
// CTA icons, white glyph on given colours. o:{x,y,gap,r,bg:[5],fg,lab,st}
function ICON(i,fg,bg){g.fillStyle=g.strokeStyle=fg;g.beginPath();
  if(i===0){g.roundRect(-46,-8,22,52,6);g.fill();SV('M-16-6L4-48Q22-48 18-26L13-10H38Q52-8 48 8L38 38Q34 44 26 44H-16Z',fg)}
  if(i===1){g.roundRect(-48,-42,96,68,22);g.fill();PG([[-22,20],[-28,50],[6,22]],fg);for(const q of[-24,0,24])CC(q,-8,7,bg)}
  if(i===2)SV('M8-46L52-6 8 34V12Q-30 10-48 40-44-20 8-24Z',fg);
  if(i===3){CC(-12,-22,22,fg);SV('M-52 42Q-52 4-12 4 28 4 28 42Z',fg);g.fillRect(22,-20,34,11);g.fillRect(33.5,-31.5,11,34)}
  if(i===4){SV('M-40 26Q-28 12-28-10-26-40 0-42 26-40 28-10 28 12 40 26Z',fg);CC(0,36,12,fg);CC(0,-46,8,fg)}}
const LAB=['Like','Komen','Share','Follow','Subscribe'];
function CTA(t,t0,o){for(let i=0;i<5;i++){const word=['like','komen','share','follow','subscribe'][i],a=at(o.line??D.lines.length-1,word)-.08,k=back((t-t0-i*.08)/.35),p=hit(t,a,7);if(k<=0)continue;const x=(o.x??540)+(i-2)*(o.gap||198),y=o.y||900;
  G(x,y,k*(1+.28*p),i===4?Math.sin(t*22)*.22*p:0,()=>{(o.tile||((b)=>CC(0,0,o.r||78,b,o.st||'#fff',8)))(o.bg[i],i);G(0,0,(o.r||78)/88,0,()=>ICON(i,o.fg||'#fff',o.bg[i]));TX(o.up?LAB[i].toUpperCase():LAB[i],0,(o.r||78)+46,o.ts||40,o.tc||'#fff',{st:o.ts2,lw:12,f:o.f,w:o.w})})}}
function grain(a,n=6){const s=Math.floor(TT*12);if(!grain.c){grain.c=[];for(let k=0;k<n;k++){const q=mk(270,480),im=q.createImageData(270,480);for(let i=0;i<im.data.length;i+=4){const v=hash(i*.37+k*91.7)*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}q.putImageData(im,0,0);grain.c.push(q.canvas)}}g.save();g.globalAlpha=a;g.globalCompositeOperation='overlay';g.drawImage(grain.c[s%n],0,0,W,H);g.restore()}
const shake=(a,t)=>g.translate((noise(t*24)-.5)*a,(noise(t*27+40)-.5)*a);
let TT=0;window.render=t=>{TT=t;g=main;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';g.lineJoin=g.lineCap='round';draw(t)};
