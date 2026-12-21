// shared helpers: timing, easing, subtitles
const W=1080,H=1920;
const {S,D,L,K,DUR,SUB}=window.DATA;window.DUR=DUR;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const eo=x=>1-Math.pow(1-clamp(x),3);
const ramp=(t,a,d=.3)=>clamp((t-a)/d);
const lerp=(a,b,u)=>a+(b-a)*u;
function hash(i,j=0){let h=Math.sin(i*127.1+j*311.7)*43758.5453;return h-Math.floor(h)}
// time of a word inside line i (by character share)
function wt(i,w,off=0,occ=0){let k=-1;for(let n=0;n<=occ;n++)k=L[i].toLowerCase().indexOf(w.toLowerCase(),k+1);if(k<0)throw new Error('word '+w+' in '+i);return S[i]+D[i]*k/L[i].length+off}
function lineAt(t){let i=0;for(let k=0;k<S.length;k++)if(t>=S[k]-.05)i=k;return i}
// subtitle: opts {font,size,fg,bg,stroke,y1,maxw,radius,spk:{R:col,O:col},tab}
function subtitle(X,t,o){const s=SUB.find(q=>t>=q[0]&&t<q[1]);if(!s)return;
 X.save();X.font=`${o.weight||600} ${o.size||60}px ${o.font||'Fredoka'}`;X.textAlign='center';X.textBaseline='middle';
 const words=s[2].split(' ');const lines=[];let cur='';for(const w of words){const tr=cur?cur+' '+w:w;if(X.measureText(tr).width>(o.maxw||900)&&cur){lines.push(cur);cur=w}else cur=tr}lines.push(cur);
 const lh=(o.size||60)*1.22,h=lines.length*lh+34,y1=o.y1||1430,y0=y1-h;const w=Math.max(...lines.map(l=>X.measureText(l).width))+70;
 const x0=W/2-w/2;
 if(o.draw)o.draw(X,x0,y0,w,h,s[3]);else{X.fillStyle=o.bg;X.beginPath();X.roundRect(x0,y0,w,h,o.radius??16);X.fill();if(o.stroke){X.strokeStyle=o.stroke;X.lineWidth=3;X.stroke()}}
 if(o.spk&&o.spk[s[3]]){X.fillStyle=o.spk[s[3]];X.fillRect(x0,y0+10,10,h-20)}
 X.fillStyle=o.fg;lines.forEach((l,i)=>X.fillText(l,W/2,y0+17+lh/2+i*lh));X.restore()}
