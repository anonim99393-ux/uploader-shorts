// Grup WA keluarga — Comic Halftone look (inked panels, halftone dots, onomatopoeia)
S={ink:'#111',eye:'#111',
  shape(p,col){X.fillStyle=col;X.fill(p);X.lineWidth=7;X.lineJoin='round';X.strokeStyle='#111';X.stroke(p)},
  line(p,col,w){X.lineCap='round';X.lineJoin='round';X.lineWidth=w;X.strokeStyle=col;X.stroke(p)},
  sub(lines,y,u,v){font(66);const lh=80;const wmax=Math.max(...lines.map(l=>X.measureText(l).width));const bw=wmax+70,bh=lines.length*lh+36,bx=540-bw/2,by=y-58;
    X.save();X.globalAlpha=u;X.fillStyle='#111';X.fill(rr(bx+10,by+12,bw,bh,10));S.shape(rr(bx,by,bw,bh,10),v==='A'?'#bff4ea':'#fff36b');
    X.fillStyle='#111';X.textAlign='center';lines.forEach((l,i)=>X.fillText(l,540,by+lh*i+84));X.restore()},
  badge(ic,lab,i){const c=['#ff5a5a','#4fc3f7','#7ee07e','#ffd23f'][i];X.fillStyle='#111';X.fill(circ(8,10,92));S.shape(circ(0,0,92),c);font(76,400);X.textAlign='center';X.fillStyle='#111';X.fillText(ic,0,26);
    X.fillStyle='#111';X.fill(rr(-102,118,210,54,8));S.shape(rr(-108,110,210,54,8),'#fff');font(34);X.fillStyle='#111';X.fillText(lab,-3,149)}
};
function dots(col,bgc,step=22,r=6){const c=document.createElement('canvas');c.width=c.height=step*2;const g=c.getContext('2d');g.fillStyle=bgc;g.fillRect(0,0,step*2,step*2);g.fillStyle=col;
  [[0,0],[step,step],[step*2,0],[0,step*2],[step*2,step*2]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()});return X.createPattern(c,'repeat')}
const PAT={pink:dots('#ff9ec4','#ffd6e6'),blue:dots('#8fd3ff','#d6f0ff'),yel:dots('#ffd23f','#fff3b0'),purp:dots('#7d5ad6','#2b1d55',22,7),teal:dots('#5fd8c4','#d4f7f0'),red:dots('#ff7a7a','#ffd9d9')};
function panel(t,pat,cap,capCol,a0){const p=rr(50,150,980,1060,6);X.fillStyle='#111';X.fill(rr(62,164,980,1060,6));X.fillStyle=pat;X.fill(p);
  // speed lines
  X.save();X.clip(p);X.globalAlpha=.25;for(let i=0;i<36;i++){const a=i/36*6.283;X.beginPath();X.moveTo(540+Math.cos(a)*300,680+Math.sin(a)*300);X.lineTo(540+Math.cos(a)*900,680+Math.sin(a)*900);X.lineWidth=10;X.strokeStyle='#fff';X.stroke()}X.restore();
  X.lineWidth=10;X.strokeStyle='#111';X.stroke(p);
  if(cap){const u=pop(t,a0,.25);if(u>0){font(60);const w=X.measureText(cap).width+60;X.save();X.translate(50,150);X.scale(u,u);S.shape(rr(0,0,w,96,0),capCol);X.fillStyle='#111';X.fillText(cap,30,70);X.restore()}}}
function boom(t,a0,txt,x,y,sz,col,rot=-.12){const p=pop(t,a0,.25);if(p<=0)return;X.save();X.translate(x,y);X.rotate(rot+Math.sin(t*20)*.02);X.scale(p,p);
  const st=new Path2D();const n=14;for(let i=0;i<n*2;i++){const r=(i%2?.62:1)*sz*1.25*(1+rnd(i)*.15),a=i/(n*2)*6.283;const xx=Math.cos(a)*r*1.5,yy=Math.sin(a)*r*.85;i?st.lineTo(xx,yy):st.moveTo(xx,yy)}st.closePath();S.shape(st,'#fff');
  font(sz);X.textAlign='center';X.lineWidth=sz*.16;X.strokeStyle='#111';X.strokeText(txt,0,sz*.35);X.fillStyle=col;X.fillText(txt,0,sz*.35);X.restore()}
function bubble(x,y,w,h,col,tail,txt,sz,name){S.shape(rr(x,y,w,h,24),col);if(tail){const p=poly([[x+(tail>0?w-40:40),y+h-4],[x+(tail>0?w+10:-10),y+h+30],[x+(tail>0?w-80:80),y+h-4]]);X.fillStyle=col;X.fill(p);X.lineWidth=7;X.strokeStyle='#111';X.stroke(p);X.fillStyle=col;X.fillRect(x+(tail>0?w-86:44),y+h-12,48,10)}
  X.fillStyle='#111';X.textAlign='left';let yy=y+sz+14;if(name){font(sz*.75);X.fillStyle='#0a7a5a';X.fillText(name,x+22,yy);yy+=sz*.95;X.fillStyle='#111'}
  font(sz);wrap(txt,w-44).forEach((l,i)=>X.fillText(l,x+22,yy+i*sz*1.15))}
// big comic phone with chat list
function chat(x,y,s,items,head){X.save();X.translate(x,y);X.scale(s,s);S.shape(rr(-200,-330,400,660,44),'#222');const sc=rr(-180,-300,360,600,26);X.fillStyle='#e9dfd2';X.fill(sc);
  X.save();X.clip(sc);X.fillStyle='#0b8a6a';X.fillRect(-180,-300,360,80);font(30);X.fillStyle='#fff';X.textAlign='left';X.fillText(head||'KELUARGA BESAR 🏠',-160,-250);items();X.restore();X.restore()}
function badgeN(x,y,txt,s=1){X.save();X.translate(x,y);X.scale(s,s);font(52);const w=Math.max(90,X.measureText(txt).width+44);S.shape(rr(-w/2,-45,w,90,45),'#ff3b30');X.fillStyle='#fff';X.textAlign='center';X.fillText(txt,0,19);X.restore()}

function renderFrame(t){
  X.fillStyle='#fffbe8';X.fillRect(0,0,W,H);X.fillStyle=PAT.yel;X.globalAlpha=.35;X.fillRect(0,1230,W,H-1230);X.globalAlpha=1;
  const n=t<LS(2)-.15?1:t<LS(3)-.15?2:t<LS(4)-.15?3:t<LS(5)-.15?4:t<LS(6)-.15?5:t<LS(7)-.15?6:t<LS(8)-.15?7:t<LS(9)-.15?8:9;
  const mP=talking(t,'P'),mA=talking(t,'A');
  let rk={x:250,y:1190,s:.82,mouth:mP,expr:'happy',armL:.2,armR:1.0,bob:Math.sin(t*3)*4};
  const shake=(a,k=8)=>t>a&&t<a+.4?Math.sin(t*70)*k*(1-(t-a)/.4):0;
  if(n===1){
    panel(t,PAT.red,'DESEMBER…','#fff36b',-1);
    rk.expr=t>WT(1,'sembilan')?'shock':'happy';rk.sweat=t>WT(1,'sembilan');raka(rk);
    const k=seg(t,WT(1,'grup'),WT(1,'plus'));const N=Math.min(99,7+Math.floor(Math.pow(k,1.6)*92));const sx=Math.sin(t*60)*6*(k>0?1:0);
    chat(700+sx,700,1.05,()=>{for(let i=0;i<6;i++){const yy=-180+i*90-((t*140)%90);X.fillStyle=i%2?'#fff':'#d9fdd3';X.fill(rr(-160+(i%2?0:60),yy,240,70,14))}},'KELUARGA BESAR 🏠');
    badgeN(900,380,N>=99&&t>WT(1,'plus')?'99+':String(N),1.2+.15*Math.sin(t*20));
    boom(t,0,'TING!',300,330,90,'#ff3b30',-.15);boom(t,WT(1,'mulai'),'TING!',860,1120,70,'#ff3b30',.12);
  }
  if(n===2){
    panel(t,PAT.yel,'PAGI ☀','#ffb020',LS(2)-.1);rk.expr='tired';raka(rk);
    const k=seg(t,WT(2,'stiker'),WT(2,'kali'));const c=Math.floor(k*20);
    chat(700,700,1.05,()=>{for(let i=0;i<c;i++){const col=i%5,row=Math.floor(i/5);const yy=-200+row*120-Math.max(0,(c/5-4))*120;X.save();X.translate(-130+col*65,yy+40);
      for(let p=0;p<5;p++){X.fillStyle=['#ff6fa8','#ffb020','#ff5a5a','#c77dff','#ff9ec4'][(i+p)%5];X.beginPath();X.ellipse(Math.cos(p*1.256)*16,Math.sin(p*1.256)*16,14,10,p*1.256,0,7);X.fill()}X.fillStyle='#ffd23f';X.fill(circ(0,0,10));X.restore()}});
    if(t>WT(2,'dua'))boom(t,WT(2,'dua'),'x20!',880,1060,96,'#ff6fa8',.1);
    boom(t,WT(2,'selamat'),'SELAMAT PAGI 🌸',540,300,56,'#ff6fa8',-.05);
  }
  if(n===3){
    panel(t,PAT.purp,'SIANG','#4fc3f7',LS(3)-.1);rk.expr=t>WT(3,'sial')?'shock':'tired';rk.sweat=t>WT(3,'katanya');rk.x=230;raka(rk);
    const sx=shake(WT(3,'sial'),12);
    X.save();X.translate(sx,0);
    if(t>WT(3,'om'))bubble(380,340,620,180,'#fff',-1,'Pesan dari Om Budi 📩',46,'Om Budi');
    if(t>WT(3,'katanya')){const p=pop(t,WT(3,'katanya'));X.save();X.translate(690,720);X.scale(p,p);bubble(-310,-150,620,300,'#ffe3e3',0,'TERUSKAN KE 10 ORANG ATAU SIAL SETAHUN!!! 😱',52,'Diteruskan berkali-kali');X.restore()}
    X.restore();
    boom(t,WT(3,'sial'),'GLEK!',820,1080,80,'#7d5ad6',.1);
  }
  if(n===4){
    panel(t,PAT.pink,'SORE','#ff9ec4',LS(4)-.1);rk.expr=t>WT(4,'dibaca')?'shock':'sad';raka(rk);
    if(t>WT(4,'tante')){const p=pop(t,WT(4,'tante'));X.save();X.translate(700,560);X.scale(p,p);bubble(-300,-130,600,220,'#fff',-1,'Kapan nikah? 😊',64,'Tante');X.restore()}
    if(t>WT(4,'dibaca')){const p=pop(t,WT(4,'dibaca'));X.save();X.translate(720,860);X.scale(p,p);S.shape(rr(-260,-60,520,120,60),'#fff');font(54);X.fillStyle='#111';X.textAlign='center';X.fillText('👀 DIBACA 100',0,20);X.restore()}
    // blush stripes on Raka
    if(t>WT(4,'nikah')){for(let i=0;i<4;i++){X.fillStyle='rgba(255,60,90,.8)';X.fillRect(170+i*30,790,10,40)}}
    boom(t,WT(4,'seratus')+.3,'NGIK!',360,1120,70,'#ff3b6a',-.1);
  }
  if(n===5){
    panel(t,PAT.blue,'MALAM 🌙','#7d5ad6',LS(5)-.1);rk.expr=t>WT(5,'nggak')?'angry':'tired';raka(rk);
    const k=seg(t,WT(5,'lima'),LE(5));const msgs=['31 aja!','1 Jan dong','2 Jan?','Om nggak bisa','Kok ganti lagi?','Vote ah!','Terserah 😑','31!!','Tanggal 3?','Udah, 1!'];
    chat(700,720,1.05,()=>{const off=k*900;msgs.forEach((m,i)=>{const yy=-180+i*95-off+120;if(yy<-230||yy>320)return;const right=i%3===1;X.fillStyle=right?'#d9fdd3':'#fff';X.fill(rr(right?-20:-165,yy,185,70,14));font(28);X.fillStyle='#111';X.textAlign='left';X.fillText(m,(right?-8:-150),yy+45)})},'KUMPUL TAHUN BARU 🎉');
    badgeN(800,400,String(Math.max(1,Math.floor(k*50)))+' PESAN',1);
    boom(t,WT(5,'sepakat'),'RIBUT!',380,360,80,'#ff3b30',-.1);
  }
  if(n>=6&&n<=9){
    const pats=[PAT.teal,PAT.blue,PAT.yel,PAT.pink],cap=['RAKA 2027 DATANG','SOLUSI','',''][n-6];
    panel(t,pats[n-6],cap,'#5fd8c4',LS(n)-.1);
    const ent=eo(seg(t,LS(6)-.3,LS(6)+.4));
    const r2={x:lerp(1250,820,ent),y:1190,s:.82,hood:'#1fb5a5',band:true,mouth:mA,expr:'happy',armL:.2,armR:.3,flip:true,bob:Math.sin(t*3+1)*4};
    if(n===9){rk.x=330;rk.s=.6;r2.x=750;r2.s=.6;r2.y=1190}
    rk.expr=n===6?'shock':'happy';rk.armR=n===7?1.4:n===8?2.4+Math.sin(t*8)*.2:.6;
    if(n===6){r2.armR=t>WT(6,'cek')?1.5:.3}
    if(n===8){r2.armR=2.5+Math.sin(t*8+1)*.2}
    raka(rk);raka(r2);
    if(n===6){
      if(t>WT(6,'pesan')&&t<WT(6,'cek')){const p=pop(t,WT(6,'pesan'));X.save();X.translate(540,500);X.scale(p,p);bubble(-300,-110,600,200,'#ffe3e3',0,'TERUSKAN KE 10 ORANG…',48,'Diteruskan');X.restore();
        const xk=seg(t,WT(6,'jangan'),WT(6,'jangan')+.25);if(xk>0){X.save();X.globalAlpha=xk;const p2=new Path2D();p2.moveTo(280,400);p2.lineTo(800,620);p2.moveTo(800,400);p2.lineTo(280,620);S.line(p2,'#e8212b',30);X.restore()}}
      if(t>WT(6,'cek')){const p=pop(t,WT(6,'cek'));X.save();X.translate(540,520);X.scale(p,p);S.shape(rr(-310,-120,620,200,20),'#fff');font(64);X.fillStyle='#0a7a5a';X.textAlign='center';X.fillText('🔍 CEK FAKTA',0,-10);font(40);X.fillStyle='#111';X.fillText('dulu, baru bales',0,50);X.restore()}
    }
    if(n===7){chat(560,560,.75,()=>{font(32);X.fillStyle='#111';X.textAlign='center';X.fillText('Bisukan notifikasi',0,-140);
        const on=seg(t,WT(7,'bisukan'),WT(7,'bisukan')+.3);S.shape(rr(-150,-100,300,80,16),on>0?'#d9fdd3':'#fff');X.fillStyle='#111';font(40);X.fillText('8 JAM ✓',0,-45);
        S.shape(rr(-150,0,300,80,16),'#fff');X.fillStyle='#888';font(36);X.fillText('1 minggu',0,55)});
      boom(t,WT(7,'jam'),'HENING…',540,1080,64,'#0a7a5a',-.06);
      if(t>WT(7,'bisukan')){for(let i=0;i<3;i++){const ph=(t*.8+i/3)%1;font(50+i*8);X.save();X.globalAlpha=1-ph;X.fillStyle='#4fc3f7';X.fillText('z',300+i*40,700-ph*120-i*30);X.restore()}}}
    if(n===8){const u=pop(t,LS(8));if(u>0){X.save();X.translate(540,520);X.scale(u,u);bubble(-330,-200,660,160,'#fff',0,'Mau drama sehari-hari lainnya?',52);X.restore()}
      boom(t,WT(8,'follow')-.05,'FOLLOW GABUT PRODUKTIF!',540,790,58,'#ff3b30',-.04)}
    if(n===9){font(84);X.textAlign='center';X.lineWidth=14;X.strokeStyle='#111';X.strokeText('GABUT PRODUKTIF',540,300);X.fillStyle='#ffd23f';X.fillText('GABUT PRODUKTIF',540,300);endIcons(t,9,520)}
  }
  subs(t);
}
