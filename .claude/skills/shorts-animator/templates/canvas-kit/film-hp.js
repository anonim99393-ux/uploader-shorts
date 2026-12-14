// HP panas pas mudik — Neon Tubes look
const BG='#0d0724';
function dark(c){return shade(c,-.78)}
S={
  ink:'#05030f', eye:'#05030f',
  shape(p,col){X.fillStyle=col;X.fill(p);X.save();X.lineWidth=5;X.strokeStyle=shade(col,.35);X.shadowColor=col;X.shadowBlur=18;X.stroke(p);X.restore()},
  line(p,col,w){X.lineCap='round';X.lineWidth=w;X.strokeStyle=col;X.stroke(p)},
  sub(lines,y,u,v){font(68);const lh=82;const wmax=Math.max(...lines.map(l=>X.measureText(l).width));
    const bw=wmax+70,bh=lines.length*lh+34,bx=540-bw/2,by=y-58;
    X.save();X.globalAlpha=u;X.fillStyle='rgba(8,4,24,.88)';X.fill(rr(bx,by,bw,bh,28));
    X.lineWidth=6;X.strokeStyle='#ff3fb4';X.shadowColor='#ff3fb4';X.shadowBlur=24;X.stroke(rr(bx,by,bw,bh,28));
    X.shadowBlur=14;X.shadowColor='#ffffff';X.fillStyle='#fff';X.textAlign='center';
    lines.forEach((l,i)=>X.fillText(l,540,by+lh*i+82));X.restore()},
  badge(ic,lab,i){const c=['#38e1ff','#ffd23f','#7dff6a','#ff3fb4'][i];X.save();X.shadowColor=c;X.shadowBlur=30;X.lineWidth=7;X.strokeStyle=c;
    X.fillStyle='rgba(10,5,30,.9)';X.fill(circ(0,0,92));X.stroke(circ(0,0,92));X.shadowBlur=0;X.textAlign='center';font(78,400);X.fillStyle='#fff';X.fillText(ic,0,26);
    font(34);X.fillStyle=c;X.shadowColor=c;X.shadowBlur=16;X.fillText(lab,0,140);X.restore()}
};
function neonText(txt,x,y,sz,col,al='left',a=1){if(a<=0)return;font(sz);X.save();X.globalAlpha*=a;X.textAlign=al;X.shadowColor=col;X.shadowBlur=34;
  X.lineWidth=sz*.09;X.strokeStyle=col;X.strokeText(txt,x,y);X.shadowBlur=10;X.fillStyle='#fff';X.fillText(txt,x,y);X.restore()}
function neonPath(p,col,w=8,a=1){X.save();X.globalAlpha*=a;X.lineCap='round';X.lineJoin='round';X.shadowColor=col;X.shadowBlur=28;X.lineWidth=w;X.strokeStyle=col;X.stroke(p);X.shadowBlur=0;X.lineWidth=w*.35;X.strokeStyle='#fff';X.stroke(p);X.restore()}
function flicker(t,a){const k=t-a;if(k<0)return 0;if(k>.5)return 1;return rnd(Math.floor(t*30))>.35?1:.15}

function bg(t){const g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,'#08041c');g.addColorStop(.6,'#1d0a44');g.addColorStop(1,'#0a0420');X.fillStyle=g;X.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){const x=rnd(i)*W,y=rnd(i+9)*700,a=.3+.7*Math.abs(Math.sin(t*1.3+i));X.fillStyle=`rgba(255,255,255,${a*.6})`;X.fillRect(x,y,3,3)}
  // skyline
  const sk=new Path2D();let x=0;sk.moveTo(0,1160);let i=0;while(x<W){const h=40+rnd(i*3.1)*150,w=60+rnd(i*7.7)*90;sk.lineTo(x,1160-h);sk.lineTo(x+w,1160-h);sk.lineTo(x+w,1160);x+=w;i++}
  X.fillStyle='#0b0522';X.fill(sk);neonPath(sk,'#7a3cff',4,.55);
  // road
  X.fillStyle='#07031a';X.fillRect(0,1160,W,H-1160);
  neonPath(poly([[0,1160],[W,1160]],false),'#ff3fb4',5,.8);
  for(let k=0;k<8;k++){const u=((k/8)+t*.35)%1,yy=1160+Math.pow(u,2)*760,ww=4+u*26,hh=8+u*70;X.save();X.globalAlpha=.85;X.fillStyle='#ffd23f';X.shadowColor='#ffd23f';X.shadowBlur=20;X.fillRect(540-ww/2,yy,ww,hh);X.restore()}
  neonPath(poly([[470,1160],[0,1700]],false),'#38e1ff',6,.6);neonPath(poly([[610,1160],[W,1700]],false),'#38e1ff',6,.6);
}
// phone screen contents
function mapScreen(t,heat){X.fillStyle='#10223a';X.fillRect(-100,-200,200,400);X.strokeStyle='#2c5a8a';X.lineWidth=10;
  for(let i=-3;i<4;i++){X.beginPath();X.moveTo(-100,i*60+((t*30)%60));X.lineTo(100,i*60+30+((t*30)%60));X.stroke()}
  X.strokeStyle='#38e1ff';X.lineWidth=12;X.beginPath();X.moveTo(0,190);X.lineTo(0,40);X.lineTo(50,-60);X.lineTo(20,-190);X.stroke();
  X.fillStyle='#ff3fb4';X.beginPath();X.moveTo(0,40);X.lineTo(-18,80);X.lineTo(18,80);X.fill();
  if(heat>0){X.fillStyle=`rgba(255,60,30,${.55*heat})`;X.fillRect(-100,-200,200,400)}}
function thermo(x,y,v,t){X.save();X.translate(x,y);S.shape(rr(-26,-190,52,220,26),'#1a0f33');S.shape(circ(0,40,44),'#1a0f33');
  const c=v>.6?'#ff3b30':v>.3?'#ffb020':'#38e1ff';X.fillStyle=c;X.shadowColor=c;X.shadowBlur=24;X.fill(circ(0,40,30));X.fillRect(-12,20-190*v,24,190*v);X.restore()}
function heatWaves(x,y,t,a){if(a<=0)return;for(let k=0;k<3;k++){const p=new Path2D();const ph=(t*1.6+k/3)%1;for(let i=0;i<=20;i++){const yy=y-i*8-ph*60,xx=x+(k-1)*60+Math.sin(i*.6+t*8)*12;i?p.lineTo(xx,yy):p.moveTo(xx,yy)}neonPath(p,'#ff5a2a',7,a*(1-ph))}}
function flame(x,y,s,t,col='#ff6a1f'){X.save();X.translate(x,y);X.scale(s,s*(1+.08*Math.sin(t*20)));const p=new Path2D();p.moveTo(0,-70);p.bezierCurveTo(40,-30,50,10,30,40);p.bezierCurveTo(15,60,-15,60,-30,40);p.bezierCurveTo(-50,10,-20,-20,0,-70);neonPath(p,col,7);X.restore()}
function cross(x,y,s,a){if(a<=0)return;const p=new Path2D();p.moveTo(x-s,y-s);p.lineTo(x+s,y+s);p.moveTo(x+s,y-s);p.lineTo(x-s,y+s);neonPath(p,'#ff2b4a',18,a)}
function check(x,y,s,a){if(a<=0)return;const p=new Path2D();p.moveTo(x-s,y);p.lineTo(x-s*.3,y+s*.7);p.lineTo(x+s,y-s*.7);neonPath(p,'#7dff6a',18,a)}
function stamp(txt,x,y,sz,col,t,a0,rot=-.12){const p=pop(t,a0,.3);if(p<=0)return;X.save();X.translate(x,y);X.rotate(rot);X.scale(p,p);font(sz);const w=X.measureText(txt).width+60;
  X.fillStyle='rgba(10,4,30,.85)';X.fill(rr(-w/2,-sz*.85,w,sz*1.25,20));neonPath(rr(-w/2,-sz*.85,w,sz*1.25,20),col,8);neonText(txt,0,sz*.15,sz,col,'center');X.restore()}
function title(t,a,b,l1,l2,col){const u=seg(t,a,a+.3)*(1-seg(t,b-.25,b));if(u<=0)return;neonText(l1,70,250,58,'#38e1ff','left',u);let z=100;font(z);while(X.measureText(l2).width>940){z-=4;font(z)}neonText(l2,70,360,z,col,'left',u)}

function renderFrame(t){
  bg(t);
  const ln=TL.lines.find(l=>t>=l.start-.15&&t<l.start+l.dur+.55)||TL.lines.find(l=>t<l.start)||TL.lines[TL.lines.length-1];
  const n=t<LS(2)-.15?1:t<LS(3)-.15?2:t<LS(4)-.15?3:t<LS(5)-.15?4:t<LS(6)-.15?5:t<LS(7)-.15?6:t<LS(8)-.15?7:8;
  const m=talking(t,'P');
  let rk={x:250,y:1230,s:.86,mouth:m,expr:'happy',armL:.2,armR:.2,bob:Math.sin(t*3)*4};
  if(n===1){
    title(t,-1,LS(2)-.15,'MUDIK PAKAI MAPS?','HP PANAS!','#ff3b30');
    const heat=clamp(seg(t,0,2.2)*1.0);const sh=Math.sin(t*50)*6*heat;
    rk.expr=t>WT(1,'stop')?'angry':'shock';rk.sweat=true;rk.armR=1.3;
    raka(rk);
    phone(700+sh,800,1.3,.08,()=>mapScreen(t,heat));
    heatWaves(700,500,t,heat);thermo(950,820,clamp(.2+heat*.8),t);
    stamp('STOP!',640,1080,120,'#ff2b4a',t,WT(1,'stop')-.05);
  }
  if(n===2){
    title(t,LS(2)-.15,LS(3)-.15,'TRIK #1','JANGAN MAIN + NGECAS','#ffd23f');
    rk.armR=1.2;rk.expr=t>WT(2,'itu')?'shock':'happy';raka(rk);
    phone(690,790,1.15,0,()=>{mapScreen(t,seg(t,WT(2,'ngecas'),WT(2,'tiga'))*.8);X.fillStyle='rgba(255,255,255,.25)';X.fillRect(-100,-200,200,400)});
    // cable
    const cb=new Path2D();cb.moveTo(690,1030);cb.bezierCurveTo(690,1120,860,1100,900,1160);neonPath(cb,'#7dff6a',6,seg(t,LS(2),LS(2)+.4));
    const ks=[['ngecas','🔌 CAS'],['maps','🗺 MAPS'],['layar','☀ TERANG']];
    ks.forEach(([k,lab],i)=>{const p=pop(t,WT(2,k));if(p<=0)return;X.save();X.translate(560+i*170,560-0);X.scale(p,p);flame(0,0,.9,t+i);font(40);X.textAlign='center';X.fillStyle='#fff';X.fillText(lab,0,100);X.restore()});
    cross(690,790,150,seg(t,WT(2,'sekaligus')-.1,WT(2,'sekaligus')+.2));
    thermo(960,880,clamp(.2+.27*(t>WT(2,'ngecas'))+.27*(t>WT(2,'maps'))+.27*(t>WT(2,'layar'))),t);
  }
  if(n===3){
    title(t,LS(3)-.15,LS(4)-.15,'TRIK #2','JAUHKAN DARI MATAHARI','#ffb020');
    const sw=eio(seg(t,WT(3,'taruh')-.1,WT(3,'taruh')+.6));
    rk.expr=sw>.5?'happy':'tired';rk.armR=sw>.5?2.4:.3;raka(rk);
    // sun
    const sunA=1-sw*.7;X.save();X.globalAlpha=sunA;X.fillStyle='#ffd23f';X.shadowColor='#ffb020';X.shadowBlur=60;X.fill(circ(900,520,70));X.restore();
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2+t;neonPath(poly([[900+Math.cos(a)*95,520+Math.sin(a)*95],[900+Math.cos(a)*130,520+Math.sin(a)*130]],false),'#ffd23f',7,sunA)}
    // dashboard
    neonPath(poly([[480,1060],[1000,1000]],false),'#7a3cff',10);font(32);X.fillStyle='#b9a6ff';X.fillText('DASBOR',800,1080);
    // AC vent
    X.save();S.shape(rr(520,600,200,90,16),'#162a44');for(let i=0;i<4;i++){X.fillStyle='#38e1ff';X.fillRect(535,615+i*20,170,7)}X.restore();
    font(32);X.fillStyle='#9fefff';X.fillText('AC',600,580);
    for(let k=0;k<3;k++){const ph=(t*1.2+k/3)%1;const p=new Path2D();p.moveTo(620,700+ph*120);p.quadraticCurveTo(650+k*20,740+ph*120,620,780+ph*120);neonPath(p,'#38e1ff',5,sw*(1-ph))}
    const px=lerp(780,620,sw),py=lerp(930,830,sw);
    phone(px,py,.62,lerp(-.6,0,sw),()=>mapScreen(t,1-sw));
    if(sw>.8){neonPath(rr(px-80,py+120,160,26,10),'#38e1ff',6)}
    cross(780,930,90,seg(t,WT(3,'jauhkan'),WT(3,'jauhkan')+.3)*(1-sw));
    check(860,700,60,seg(t,WT(3,'holder'),WT(3,'holder')+.3));
    stamp('BUKAN DI DASBOR',700,1120,54,'#ff2b4a',t,WT(3,'bukan'),-.05);
  }
  if(n===4){
    title(t,LS(4)-.15,LS(5)-.15,'TRIK #3','LEPAS CASE TEBAL','#7dff6a');
    const off=eio(seg(t,WT(4,'lepas'),WT(4,'lepas')+.7));
    rk.armR=1.1;rk.expr='happy';raka(rk);
    // case
    X.save();X.translate(700+off*230,800+off*160);X.rotate(off*.6);X.globalAlpha=1-off*.3;S.shape(rr(-150,-270,300,540,60),'#5a2a8a');X.fillStyle=BG;X.fill(rr(-112,-232,224,464,40));
    font(40);X.textAlign='center';X.fillStyle='#d8b8ff';X.fillText('TEBAL',0,-240+0);X.restore();
    phone(700,800,1.1,0,()=>mapScreen(t,1-off));
    heatWaves(700,500,t,off*(seg(t,WT(4,'panasnya'),WT(4,'panasnya')+.5)));
    const trap=1-off;if(trap>0){for(let i=0;i<5;i++)flame(620+i*40,800+Math.sin(t*6+i)*30,.35,t+i,'#ff5a2a')}
    check(860,560,60,seg(t,WT(4,'keluar'),WT(4,'keluar')+.3));
  }
  if(n===5){
    title(t,LS(5)-.15,LS(6)-.15,'TRIK #4','PETA OFFLINE','#38e1ff');
    rk.armR=1.2;raka(rk);
    const dl=seg(t,WT(5,'unduh'),WT(5,'berangkat')+.2),cl=seg(t,WT(5,'tutup'),WT(5,'dipakai')+.3);
    phone(700,800,1.15,0,()=>{X.fillStyle='#10223a';X.fillRect(-100,-200,200,400);
      if(cl<1&&t<WT(5,'tutup')+0.01){font(26);X.fillStyle='#fff';X.textAlign='center';X.fillText('UNDUH PETA',0,-60);X.fillStyle='#2c3f5a';X.fillRect(-80,-30,160,26);X.fillStyle='#7dff6a';X.fillRect(-80,-30,160*dl,26);X.fillText(dl>=1?'OFFLINE ✓':Math.round(dl*100)+'%',0,40)}
      else{['#ff3fb4','#ffd23f','#7a3cff'].forEach((c,i)=>{const go=seg(cl*3-i,0,1);X.save();X.translate(-go*260,-110+i*110);X.fillStyle=c;X.fillRect(-80,-40,160,90);X.restore()});font(26);X.fillStyle='#fff';X.textAlign='center';if(cl>=1)X.fillText('LEGA ✓',0,20)}});
    // signal bars
    const weak=seg(t,WT(5,'sinyal'),WT(5,'sinyal')+.3);if(weak>0){X.save();X.globalAlpha=weak;for(let i=0;i<4;i++){const c=i<1?'#ff2b4a':'#3a2a5a';X.fillStyle=c;X.shadowColor=c;X.shadowBlur=i<1?20:0;X.fillRect(880+i*28,650-i*35,20,40+i*35)}
      font(30);X.fillStyle='#ff8a9a';X.fillText('SINYAL LEMAH',800,720);X.restore();
      const kk=WT(5,'kerja');if(t>kk){rk.sweat=true;thermo(960,960,.75,t)}}
  }
  if(n===6){
    title(t,LS(6)-.15,LS(7)-.15,'UDAH TERLANJUR PANAS?','MATIKAN + TEDUH','#7dff6a');
    const fr=seg(t,WT(6,'jangan')-.1,WT(6,'jangan')+.3);
    rk.expr=fr>0?'shock':'happy';rk.armR=fr>0?1.0:.5;raka(rk);
    phone(lerp(660,560,fr),lerp(820,820,fr),lerp(1,.75,fr),0,()=>{X.fillStyle='#05050a';X.fillRect(-100,-200,200,400);font(30);X.fillStyle='#555';X.textAlign='center';if(t>WT(6,'matikan'))X.fillText('OFF',0,10);else mapScreen(t,.8)});
    // shade umbrella
    const ua=seg(t,WT(6,'teduh')-.2,WT(6,'teduh')+.2)*(1-fr);if(ua>0){const p=new Path2D();p.moveTo(470,640);p.quadraticCurveTo(660,470,850,640);p.closePath();neonPath(p,'#7dff6a',8,ua);neonPath(poly([[660,560],[660,1150]],false),'#7dff6a',6,ua)}
    // fridge
    if(fr>0){X.save();X.globalAlpha=fr;S.shape(rr(760,520,230,560,26),'#1b3048');neonPath(poly([[760,720],[990,720]],false),'#38e1ff',6);
      for(let i=0;i<9;i++){const y=560+((t*120+i*60)%480);X.fillStyle='#9fefff';X.fill(circ(790+rnd(i)*170,y,7))}X.restore();
      cross(875,800,120,seg(t,WT(6,'kulkas'),WT(6,'kulkas')+.3));stamp('NGEMBUN!',760,1100,72,'#38e1ff',t,WT(6,'ngembun'),.06)}
  }
  if(n===7||n===8){
    const end=n===8;rk.armR=end?.3:2.6+Math.sin(t*8)*.25;rk.x=end?540:260;rk.s=end?.62:.86;rk.y=end?1230:1230;raka(rk);
    if(!end){neonText('MAU TRIK',540,500,76,'#38e1ff','center',flicker(t,LS(7)));neonText('MUDIK LAINNYA?',540,600,76,'#38e1ff','center',flicker(t,LS(7)+.2));
      const fa=flicker(t,WT(7,'follow')-.05);neonText('FOLLOW',440,800,62,'#ffd23f','left',fa);neonText('GABUT',440,900,96,'#ff3fb4','left',fa);neonText('PRODUKTIF',440,1000,84,'#ff3fb4','left',fa)}
    else{neonText('GABUT PRODUKTIF',540,330,92,'#ff3fb4','center',1);neonText('JANGAN LUPA…',540,520,60,'#38e1ff','center',1);endIcons(t,8,640)}
  }
  subs(t);
}
