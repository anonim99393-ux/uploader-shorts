// shared canvas toolkit for Gabut Produktif vertical shorts
const W=1080,H=1920;
const cv=document.createElement('canvas');cv.width=W;cv.height=H;document.body.appendChild(cv);
const X=cv.getContext('2d');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,u)=>a+(b-a)*u;
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const eo=u=>1-Math.pow(1-u,3), eio=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const back=u=>{const c=1.9;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
const pop=(t,a,d=.35)=>t<a?0:back(clamp((t-a)/d));
const rnd=s=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const L=n=>TL.lines.find(l=>l.n===n);
const LS=n=>L(n).start, LE=n=>L(n).start+L(n).dur;
// time of first word in line n that starts with prefix
const WT=(n,pre,k=0)=>{const ws=L(n).words.filter(w=>w[0].toLowerCase().replace(/[^a-z0-9-]/g,'').startsWith(pre.toLowerCase()));return ws.length?ws[Math.min(k,ws.length-1)][1]:LS(n)};
function talking(t,voice){for(const l of TL.lines){if(l.voice!==voice)continue;for(const w of l.words){if(t>=w[1]&&t<w[2])return .45+.55*Math.abs(Math.sin(t*26))}}return 0}
function rr(x,y,w,h,r){const p=new Path2D();p.roundRect(x,y,w,h,r);return p}
function circ(x,y,r){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p}
function ell(x,y,rx,ry){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);return p}
function poly(pts,close=true){const p=new Path2D();p.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))p.lineTo(q[0],q[1]);if(close)p.closePath();return p}
function font(sz,w=900){X.font=`${w} ${sz}px Inter`}
function wrap(text,maxw){const ws=text.split(' ');const out=[];let cur='';for(const w of ws){const c=cur?cur+' '+w:w;if(X.measureText(c).width>maxw&&cur){out.push(cur);cur=w}else cur=c}if(cur)out.push(cur);return out}
// ---------- style hooks (film sets S) ----------
let S={shape(p,col){X.fillStyle=col;X.fill(p);X.lineWidth=6;X.strokeStyle='#111';X.stroke(p)},line(p,col,w){X.lineWidth=w;X.lineCap='round';X.strokeStyle=col;X.stroke(p)},ink:'#111'};
// ---------- Raka ----------
// o: {x,y(feet),s,hood,band,armL,armR (radians, 0=down, + = outward/up),mouth,expr,look,lean,prop:(handR)=>{}}
function raka(o){
  const s=o.s||1;X.save();X.translate(o.x,o.y);X.scale(s*(o.flip?-1:1),s);X.rotate(o.lean||0);
  const hood=o.hood||'#ff7a1a',skin='#f2b98a',pants='#2f3550';
  // legs
  S.shape(rr(-58,-170,48,170,18),pants);S.shape(rr(10,-170,48,170,18),pants);
  S.shape(ell(-38,-6,44,20),'#f4f4f4');S.shape(ell(38,-6,44,20),'#f4f4f4');
  // arms (behind body) -> hand positions
  const sh=[[-92,-370],[92,-370]],hands=[];
  [[o.armL??0.25,-1],[o.armR??0.25,1]].forEach(([a,d],i)=>{
    const len=150,ang=Math.PI/2+d*a*-1; // a=0 straight down
    const hx=sh[i][0]+Math.cos(Math.PI/2-d*a)*len*(d>0?1:1)*(1),hy=sh[i][1]+Math.sin(Math.PI/2-d*a)*len;
    const ex=sh[i][0]+d*Math.sin(a)*len, ey=sh[i][1]+Math.cos(a)*len;
    const p=new Path2D();p.moveTo(sh[i][0],sh[i][1]);p.lineTo(ex,ey);
    S.line(p,S.ink,54);S.line(p,hood,40);
    S.shape(circ(ex,ey,26),skin);hands.push([ex,ey]);
  });
  // body hoodie
  S.shape(poly([[-105,-400],[105,-400],[125,-160],[-125,-160]]),hood);
  S.shape(rr(-70,-270,140,60,20),shade(hood,-.12)); // pocket
  // head
  const hy=-470+(o.bob||0);
  S.shape(rr(-34,-420,68,40,10),skin);
  S.shape(rr(-150,hy-80,300,175,80),shade(hood,-.08)); // hood ring
  S.shape(circ(0,hy,118),skin);
  // hair
  S.shape(poly([[-118,hy-10],[-110,hy-80],[-60,hy-125],[10,hy-132],[80,hy-110],[118,hy-40],[120,hy-5],[70,hy-60],[20,hy-70],[-40,hy-55],[-90,hy-40]]),'#1e1a1a');
  if(o.band){S.shape(rr(-122,hy-62,244,30,12),'#e23a3a')}
  // face
  const e=o.expr||'happy',lk=o.look||0;
  X.fillStyle=S.eye||'#111';
  if(o.blink){X.fillRect(-56+lk,hy+5,26,6);X.fillRect(30+lk,hy+5,26,6)}
  else if(e==='shock'){X.fill(circ(-42+lk,hy+5,18));X.fill(circ(42+lk,hy+5,18));X.fillStyle='#fff';X.fill(circ(-38+lk,hy+0,6));X.fill(circ(46+lk,hy+0,6))}
  else{X.fill(ell(-42+lk,hy+5,11,16));X.fill(ell(42+lk,hy+5,11,16))}
  // brows
  const bp=new Path2D();
  if(e==='sad'||e==='tired'){bp.moveTo(-62,hy-28);bp.lineTo(-24,hy-38);bp.moveTo(62,hy-28);bp.lineTo(24,hy-38)}
  else if(e==='angry'){bp.moveTo(-62,hy-40);bp.lineTo(-24,hy-26);bp.moveTo(62,hy-40);bp.lineTo(24,hy-26)}
  else {bp.moveTo(-60,hy-34);bp.lineTo(-26,hy-38);bp.moveTo(60,hy-34);bp.lineTo(26,hy-38)}
  S.line(bp,'#1e1a1a',9);
  X.fillStyle='rgba(255,110,110,.35)';X.fill(ell(-70,hy+42,20,11));X.fill(ell(70,hy+42,20,11));
  const m=o.mouth||0;
  if(m>0.05){S.shape(ell(0,hy+55,20+8*m,6+22*m),'#6b1f1f')}
  else{const mp=new Path2D();
    if(e==='sad'||e==='tired'){mp.moveTo(-22,hy+62);mp.quadraticCurveTo(0,hy+44,22,hy+62)}
    else if(e==='shock'){mp.ellipse(0,hy+58,12,16,0,0,7)}
    else{mp.moveTo(-26,hy+48);mp.quadraticCurveTo(0,hy+74,26,hy+48)}
    S.line(mp,'#3a1414',8)}
  if(o.sweat){X.fillStyle='#7fd3ff';X.fill(poly([[120,hy-40],[106,hy-6],[134,hy-6]]));X.fill(circ(120,hy-6,14))}
  X.restore();
  return hands.map(([hx,hy])=>[o.x+hx*s*(o.flip?-1:1),o.y+hy*s]);
}
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return`rgb(${f(r)},${f(g)},${f(b)})`}
// ---------- phone ----------
function phone(x,y,s,rot,screen,o={}){X.save();X.translate(x,y);X.rotate(rot||0);X.scale(s,s);
  S.shape(rr(-110,-210,220,420,34),o.body||'#22252e');
  X.save();const sc=rr(-96,-188,192,376,22);X.fillStyle=o.scr||'#0c1220';X.fill(sc);X.clip(sc);screen&&screen();X.restore();
  X.fillStyle='#000';X.fill(rr(-30,-200,60,10,5));X.restore()}
// ---------- subtitles ----------
function subs(t){const s=TL.subs.find(s=>t>=s.a-0.02&&t<s.b);if(!s)return;const u=clamp((t-s.a)/.12);
  font(68);const lines=wrap(s.text.toUpperCase(),860);S.sub(lines,1300+(lines.length>1?-40:0),u,s.v)}
// ---------- end card (CTA + like/komen/share/subscribe) ----------
function endIcons(t,n,y=1060){const l=L(n);if(t<l.start-.1)return;
  const ks=[['like','👍','LIKE'],['komen','💬','KOMEN'],['share','↗','SHARE'],['subscribe','🔔','SUBSCRIBE']];
  ks.forEach(([k,ic,lab],i)=>{const tt=WT(n,k);const p=pop(t,tt-.08,.3);if(p<=0)return;const x=165+i*250;
    X.save();X.translate(x,y);X.scale(p,p);S.badge(ic,lab,i);X.restore()})}
window.DUR=TL.DUR;
window.render=t=>{X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);renderFrame(t)};
document.fonts.load('900 64px Inter').then(()=>{window.READY=true});
