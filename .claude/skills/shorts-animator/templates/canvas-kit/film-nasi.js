// Nasi sisa — Paper Cut-out look (layered paper, drop shadows, stop-motion on twos)
const INK='#3b2514';
S={ink:'#c25a12',eye:'#2a1a10',
  shape(p,col){X.save();X.shadowColor='rgba(70,35,10,.38)';X.shadowOffsetX=7;X.shadowOffsetY=9;X.shadowBlur=3;X.fillStyle=col;X.fill(p);X.restore();
    X.save();X.clip(p);X.globalAlpha=.10;X.fillStyle=GR;X.fill(p);X.restore()},
  line(p,col,w){X.save();X.lineCap='round';X.lineJoin='round';X.lineWidth=w;X.strokeStyle=col;X.stroke(p);X.restore()},
  sub(lines,y,u){font(66);const lh=80;const wmax=Math.max(...lines.map(l=>X.measureText(l).width));const bw=wmax+80,bh=lines.length*lh+40,bx=540-bw/2,by=y-58;
    X.save();X.globalAlpha=u;X.translate(540,by+bh/2);X.rotate(-.012);X.translate(-540,-(by+bh/2));
    const p=new Path2D();p.moveTo(bx,by);for(let i=0;i<=20;i++)p.lineTo(bx+bw*i/20,by+(rnd(i)*10-5));for(let i=0;i<=20;i++)p.lineTo(bx+bw-bw*i/20,by+bh+(rnd(i+40)*10-5));p.closePath();
    S.shape(p,'#fffaf0');X.fillStyle=INK;X.textAlign='center';lines.forEach((l,i)=>X.fillText(l,540,by+lh*i+86));X.restore()},
  badge(ic,lab,i){const c=['#f2a33a','#7cc4a0','#6aa3e0','#e2574c'][i];S.shape(circ(0,0,92),c);S.shape(circ(0,0,72),'#fffaf0');font(74,400);X.textAlign='center';X.fillStyle=INK;X.fillText(ic,0,26);
    S.shape(rr(-100,112,200,52,12),'#fffaf0');font(34);X.fillStyle=INK;X.fillText(lab,0,150)}
};
// paper grain pattern
const gc=document.createElement('canvas');gc.width=gc.height=256;{const g=gc.getContext('2d');const id=g.createImageData(256,256);for(let i=0;i<id.data.length;i+=4){const v=rnd(i*.37)*255;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255}g.putImageData(id,0,0)}
const GR=X.createPattern(gc,'repeat');
function ptxt(txt,x,y,sz,col,al='left',a=1,bgc){if(a<=0)return;font(sz);X.save();X.globalAlpha*=a;X.textAlign=al;
  if(bgc){const w=X.measureText(txt).width+50;const bx=al==='center'?x-w/2:x-25;S.shape(rr(bx,y-sz*.92,w,sz*1.2,10),bgc)}
  X.fillStyle=col;X.fillText(txt,x,y);X.restore()}
function title(t,a,b,l1,l2,col){const u=seg(t,a,a+.25)*(1-seg(t,b-.2,b));if(u<=0)return;const dy=(1-eo(u))*-40;
  X.save();X.translate(0,dy);ptxt(l1,80,250,54,'#fffaf0','left',u,'#c25a12');let z=96;font(z);while(X.measureText(l2).width>900){z-=4;font(z)}ptxt(l2,80,380,z,INK,'left',u,'#fff3d6');X.restore()}
function bg(t){X.fillStyle='#f6d9a8';X.fillRect(0,0,W,H);
  // tiles
  X.save();X.globalAlpha=.35;X.strokeStyle='#e8bf80';X.lineWidth=4;for(let y=0;y<1160;y+=120)for(let x=(y/120%2)*60;x<W;x+=120){X.strokeRect(x,y,120,120)}X.restore();
  X.fillStyle=GR;X.globalAlpha=.06;X.fillRect(0,0,W,H);X.globalAlpha=1;
  // counter
  S.shape(rr(-20,1150,W+40,90,10),'#a8643a');S.shape(rr(-20,1230,W+40,700,0),'#7d4527');
  for(let i=0;i<4;i++)S.shape(rr(40+i*265,1300,220,320,16),'#8d5232');
}
function bowl(x,y,s,fill,o={}){X.save();X.translate(x,y);X.scale(s,s);
  if(fill){S.shape(ell(0,-10,150,60),o.rice||'#fffdf6');for(let i=0;i<26;i++){const a=rnd(i)*6.28,r=rnd(i+3)*120;X.fillStyle='rgba(200,190,170,.7)';X.fill(ell(Math.cos(a)*r,-30+Math.sin(a)*r*.35-20,9,5))}
    if(o.cold){X.fillStyle='rgba(160,210,255,.45)';X.fill(ell(0,-20,150,60))}}
  const p=new Path2D();p.moveTo(-170,-10);p.bezierCurveTo(-160,120,160,120,170,-10);p.closePath();S.shape(p,o.col||'#5f9ec9');
  S.shape(rr(-170,-22,340,26,13),shade(o.col||'#5f9ec9',.25));X.restore()}
function wok(x,y,s,inner){X.save();X.translate(x,y);X.scale(s,s);S.shape(rr(150,-20,220,34,16),'#3a2a22');const p=new Path2D();p.moveTo(-200,-20);p.bezierCurveTo(-180,130,180,130,200,-20);p.closePath();S.shape(p,'#3d3d44');X.save();X.clip(p);inner&&inner();X.restore();X.restore()}
function pot(x,y,s,inner){X.save();X.translate(x,y);X.scale(s,s);S.shape(rr(-190,-160,380,230,30),'#d64f3c');S.shape(rr(-215,-172,430,40,18),'#b83c2c');S.shape(rr(-250,-110,50,30,12),'#b83c2c');S.shape(rr(200,-110,50,30,12),'#b83c2c');
  X.save();X.beginPath();X.ellipse(0,-158,180,22,0,0,7);X.clip();inner&&inner();X.restore();X.restore()}
function steam(x,y,t,a=1,n=3){for(let k=0;k<n;k++){const ph=(t*.7+k/n)%1;const p=new Path2D();for(let i=0;i<14;i++){const yy=y-i*12-ph*80,xx=x+(k-(n-1)/2)*55+Math.sin(i*.7+t*4+k)*12;i?p.lineTo(xx,yy):p.moveTo(xx,yy)}X.save();X.globalAlpha=a*(1-ph)*.85;S.line(p,'#fffaf0',14);X.restore()}}
function egg(x,y,s,crack){X.save();X.translate(x,y);X.scale(s,s);if(crack<1){S.shape(ell(0,0,46,60),'#fbefdc')}else{S.shape(ell(0,0,90,64),'#fffdf6');S.shape(circ(8,-4,32),'#ffb21e')}X.restore()}
function chip(t,a,txt,x,y,col){const p=pop(t,a,.3);if(p<=0)return;X.save();X.translate(x,y);X.rotate(rnd(a)*.1-.05);X.scale(p,p);ptxt(txt,0,0,46,INK,'center',1,col);X.restore()}
function stamp(t,a,txt,x,y,sz,col,rot=-.1){const p=pop(t,a,.3);if(p<=0)return;X.save();X.translate(x,y);X.rotate(rot);X.scale(p,p);font(sz);const w=X.measureText(txt).width+70;
  S.shape(rr(-w/2,-sz*.9,w,sz*1.3,14),col);X.fillStyle='#fffaf0';X.textAlign='center';X.fillText(txt,0,sz*.2);X.restore()}
function xmark(x,y,s,a){if(a<=0)return;X.save();X.globalAlpha=a;const p=new Path2D();p.moveTo(x-s,y-s);p.lineTo(x+s,y+s);p.moveTo(x+s,y-s);p.lineTo(x-s,y+s);S.line(p,'#e2574c',26);X.restore()}
function vmark(x,y,s,a){if(a<=0)return;X.save();X.globalAlpha=a;const p=new Path2D();p.moveTo(x-s,y);p.lineTo(x-s*.3,y+s*.7);p.lineTo(x+s,y-s*.7);S.line(p,'#3e9a5e',26);X.restore()}

function renderFrame(t){
  const tq=Math.floor(t*12)/12; // stop-motion on twos
  bg(tq);
  const n=t<LS(2)-.15?1:t<LS(3)-.15?2:t<LS(4)-.15?3:t<LS(5)-.15?4:t<LS(6)-.15?5:t<LS(7)-.15?6:t<LS(8)-.15?7:8;
  X.save();X.translate(rnd(Math.floor(t*12))*3-1.5,rnd(Math.floor(t*12)+5)*3-1.5);
  const m=talking(t,'P');
  let rk={x:215,y:1170,s:.82,mouth:m,expr:'happy',armL:.2,armR:.4,bob:Math.sin(tq*3)*4};
  if(n===1){
    title(t,-1,LS(2)-.15,'NASI SISA SEMALAM?','JANGAN DIBUANG!','#fff');
    const st=WT(1,'jangan');const fall=eio(seg(t,-.2,st)); const back=eo(seg(t,st,st+.4));
    // trash bin
    S.shape(rr(760,870,220,290,20),'#6e8b74');S.shape(rr(740,845,260,40,14),'#5a7560');ptxt('🗑',870,1060,90,'#000','center');
    const bx=lerp(lerp(560,830,fall),620,back),by=lerp(lerp(900,800,Math.sin(fall*3.14)),980,back)-(fall>0&&back===0?Math.sin(fall*3.14)*120:0);
    X.save();X.translate(bx,by);X.rotate(lerp(fall*.9,0,back));bowl(0,0,.95,true);X.restore();
    rk.expr=t>st?'angry':'tired';rk.armR=t>st?1.5:.3;raka(rk);
    stamp(t,st,'STOP!',620,760,110,'#e2574c');
    chip(t,WT(1,'tiga'),'3 OLAHAN',560,560,'#fff3d6');chip(t,WT(1,'lima'),'± 5 MENIT ⏱',870,620,'#bfe3c8');
  }
  if(n===2){
    title(t,LS(2)-.15,LS(3)-.15,'OLAHAN #1','NASI GORENG TELUR','#fff');
    rk.armR=1.2;raka(rk);
    const c=t>WT(2,'dingin');bowl(650,1010,1.05,true,{cold:c});
    if(c){for(let i=0;i<3;i++){const x=520+i*130,y=760+Math.sin(tq*3+i)*10;ptxt('❄',x,y,64,'#5f9ec9','center')}}
    chip(t,WT(2,'dingin'),'NASI DINGIN = PAS',650,640,'#d9ecff');
    chip(t,WT(2,'butirannya'),'NGGAK LEMBEK ✓',680,1140,'#bfe3c8');
  }
  if(n===3){
    title(t,LS(3)-.15,LS(4)-.15,'CARANYA','TUMIS • TELUR • ADUK','#fff');
    rk.armR=1.0+Math.sin(t*9)*.3;raka(rk);
    const ta=WT(3,'tumis'),te=WT(3,'masukin'),tn=WT(3,'aduk'),tk=WT(3,'kecap'),tb=WT(3,'beres');
    wok(650,1020,1.05,()=>{
      for(let i=0;i<10;i++){const p=seg(t,ta+i*.04,ta+.3+i*.04);if(p<=0)continue;X.fillStyle='#e9d8b6';X.fill(ell(-120+rnd(i)*240,lerp(-300,20,eo(p))+rnd(i+4)*20,14,9))}
      if(t>te+.3){S.shape(ell(0,10,90,40),'#fffdf6');S.shape(circ(10,8,26),'#ffb21e')}
      if(t>tn){const k=seg(t,tn,tn+.6);S.shape(ell(0,15,170*k+10,55*k+5),t>tk+.2?'#c98a4b':'#f3e7c9');for(let i=0;i<14;i++){X.fillStyle='#ffcf4a';X.fill(circ(-130+rnd(i)*260,5+rnd(i+2)*30,8))}}
    });
    if(t>te-.2&&t<te+.35){egg(650,lerp(700,900,seg(t,te-.2,te+.3)),1,0)}
    if(t>tk&&t<tk+.9){X.save();X.translate(560,770);X.rotate(1.9);S.shape(rr(-30,-90,60,160,18),'#3b2514');X.restore();const p=new Path2D();p.moveTo(520,790);p.lineTo(600,960);S.line(p,'#3b2514',10)}
    steam(650,930,t,seg(t,ta,ta+.4));
    chip(t,ta,'1 TUMIS BAWANG',560,560,'#fff3d6');chip(t,te,'2 TELUR',840,640,'#fff3d6');chip(t,tn,'3 + NASI',560,720,'#fff3d6');chip(t,tk,'4 KECAP',840,780,'#fff3d6');
    stamp(t,tb,'BERES!',640,1160,80,'#3e9a5e',-.06);
  }
  if(n===4){
    title(t,LS(4)-.15,LS(5)-.15,'OLAHAN #2','BUBUR KILAT','#fff');
    rk.armR=1.1+Math.sin(t*7)*.25;raka(rk);
    const tr=WT(4,'rebus'),ta=WT(4,'aduk'),tb=WT(4,'taburi');const k=seg(t,ta,ta+2);
    pot(660,1100,1.0,()=>{X.fillStyle=k>0?shade('#f3ead2',-.05*(1-k)):'#cfe6f5';X.fillRect(-200,-200,400,100);
      if(t<ta){for(let i=0;i<12;i++){X.fillStyle='#fffdf6';X.fill(ell(-150+rnd(i)*300,-158+rnd(i+1)*14-7,10,6))}}
      if(t>tb){for(let i=0;i<18;i++){if(rnd(i+9)>seg(t,tb,tb+.8))continue;X.fillStyle='#b8692a';X.fill(ell(-150+rnd(i)*300,-158+rnd(i+1)*16-8,11,6))}}});
    // spoon
    if(t>ta){const a=t*5;X.save();X.translate(660+Math.cos(a)*90,860+Math.sin(a)*8);X.rotate(.35);S.shape(rr(-12,-230,24,230,10),'#c79a5a');X.restore()}
    steam(660,880,t,1);
    chip(t,tr,'AIR / KALDU',560,600,'#d9ecff');chip(t,ta,'ADUK TERUS',860,680,'#fff3d6');chip(t,tb,'+ BAWANG GORENG',640,760,'#ffe0b0');
  }
  if(n===5){
    title(t,LS(5)-.15,LS(6)-.15,'OLAHAN #3','NASI BAKAR TEFLON','#fff');
    rk.armR=1.0;raka(rk);
    const tk=WT(5,'kepal'),to=WT(5,'olesi'),tp=WT(5,'panggang'),tg=WT(5,'garing');
    // pan
    S.shape(rr(820,1040,230,34,16),'#3a2a22');S.shape(ell(660,1060,220,48),'#34343c');S.shape(ell(660,1050,190,34),'#4a4a54');
    const sq=seg(t,tk,tk+.5);const onp=eio(seg(t,tp-.1,tp+.4));const col=t<to?'#fffdf6':t<tp+.3?'#b98a5a':lerp(0,1,seg(t,tp+.3,tg+.4))>0?'#8a5528':'#b98a5a';
    const rx=lerp(650,660,onp),ry=lerp(820,1000,onp);
    X.save();X.translate(rx,ry);const rw=lerp(150,95,sq),rh=lerp(70,80,sq);S.shape(ell(0,0,rw,rh),col);
    if(t>tg){for(let i=0;i<5;i++){const p=new Path2D();p.moveTo(-60+i*30,-30);p.lineTo(-50+i*30,30);S.line(p,'#5a3214',8)}}X.restore();
    if(t>to&&t<tp){const a=Math.sin(t*12)*40;X.save();X.translate(650+a,760);X.rotate(.3);S.shape(rr(-12,-160,24,150,10),'#c79a5a');S.shape(rr(-24,-20,48,40,10),'#3b2514');X.restore()}
    if(t>tp+.3){for(let i=0;i<5;i++){const ph=(t*2+i/5)%1;X.save();X.globalAlpha=1-ph;ptxt('✦',560+i*50,1000-ph*120,40,'#e2574c','center');X.restore()}steam(660,930,t,.8)}
    chip(t,tk,'KEPAL',520,620,'#fff3d6');chip(t,to,'OLES KECAP',820,620,'#fff3d6');chip(t,tg,'GARING LUAR ✓',660,1170,'#bfe3c8');
  }
  if(n===6){
    title(t,LS(6)-.15,LS(7)-.15,'TAPI INGAT!','AMAN SIMPAN NASI','#fff');
    const tk=WT(6,'kulkas'),tp=WT(6,'panaskan'),tb=WT(6,'kalau'),tbu=WT(6,'buang');
    rk.expr=t>tb?'shock':'happy';rk.armR=1.1;raka(rk);
    if(t<tb){// fridge + calendar
      S.shape(rr(560,560,300,560,26),'#e6eef2');S.shape(rr(560,750,300,8,2),'#b8c6cf');S.shape(rr(820,600,16,110,8),'#9aaab5');S.shape(rr(820,790,16,150,8),'#9aaab5');
      chip(t,tk,'KULKAS',710,660,'#d9ecff');chip(t,WT(6,'maksimal'),'MAKS 1 HARI',710,860,'#ffe0b0');
      const hp=pop(t,tp);if(hp>0){X.save();X.translate(930,880);X.scale(hp,hp);S.shape(rr(-24,-140,48,170,24),'#fffaf0');S.shape(circ(0,40,40),'#fffaf0');X.fillStyle='#e2574c';X.fill(circ(0,40,28));X.fillRect(-11,-120,22,160);X.restore();
        chip(t,tp,'PANASKAN SAMPAI PANAS',650,1180,'#ffd0c8')}
    } else {
      bowl(660,1000,1,true,{rice:'#e9e2b0'});
      for(let k=0;k<3;k++){const ph=(t*.8+k/3)%1;const p=new Path2D();for(let i=0;i<12;i++){const yy=920-i*14-ph*70,xx=600+k*60+Math.sin(i*.8+t*5)*14;i?p.lineTo(xx,yy):p.moveTo(xx,yy)}X.save();X.globalAlpha=1-ph;S.line(p,'#8a9a3a',14);X.restore()}
      chip(t,tb,'BAU ASAM / BERLENDIR',660,640,'#e9f0b0');
      xmark(660,970,120,seg(t,tbu-.1,tbu+.2));stamp(t,tbu,'BUANG!',660,1170,90,'#e2574c',-.05);
    }
  }
  if(n===7||n===8){
    const end=n===8;
    if(!end){rk.armR=2.5+Math.sin(t*8)*.25;raka(rk);bowl(780,1120,.7,true);
      ptxt('MAU RESEP',540,520,76,INK,'center',seg(t,LS(7),LS(7)+.3),'#fff3d6');ptxt('HEMAT LAINNYA?',540,620,76,INK,'center',seg(t,LS(7)+.15,LS(7)+.45),'#fff3d6');
      const fa=pop(t,WT(7,'follow')-.05);if(fa>0){X.save();X.translate(700,840);X.rotate(-.05);X.scale(fa,fa);ptxt('FOLLOW',0,-40,56,'#fffaf0','center',1,'#c25a12');ptxt('GABUT PRODUKTIF',0,60,64,INK,'center',1,'#fff3d6');X.restore()}}
    else{rk.x=540;rk.s=.6;rk.armR=.3;raka(rk);ptxt('GABUT PRODUKTIF',540,330,84,'#fffaf0','center',1,'#c25a12');ptxt('JANGAN LUPA…',540,500,56,INK,'center',1,'#fff3d6');endIcons(t,8,680)}
  }
  X.restore();
  subs(t);
}
