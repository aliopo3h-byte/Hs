'use strict';
function birds(){
 if(easeLess)return;
 c.save();
 const t=clock;
 for(let i=0;i<8;i++){
  const k=i%2?-1:1,idx=Math.ceil(i*.5);
  const x=W*((t*.031+.41+.058*idx+.031*rand(i+19))%1.52-.25);
  const y=horiz*(.58+k*idx*.044+.022*rand(i+19)+sin(t*.55-i)*.021);
  const r=scale*(4.6+4*rand(i+90));
  const beat=sin(t*5.15+i+sin(t*.64));
  c.globalAlpha=.66*(1-.9*light.night);c.fillStyle='#332420';
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.moveTo(-1,-.54*beat);c.quadraticCurveTo(-.41,-.48,0,.06);
  c.quadraticCurveTo(.59,-.46,1,-.54*beat);c.quadraticCurveTo(.53,-.12,0,.29);
  c.quadraticCurveTo(-.52,-.08,-1,-.54*beat);c.fill();c.restore()
 }
 // White herons pass in front of the palms with a slow, hinged wing beat.
 for(let i=0;i<2;i++){
  const u=(t*.038+1.16-i*.064)%1.55;
  const x=W*(u-.28),y=horiz*(.745+.061*i-.094*sin(PI*u)+.009*cos(t*4+i));
  const r=scale*(i?1.16:1.52)*(.95+.35*sin(u*PI));
  const flap=sin(t*4.12+i*1.66);
  c.save();c.globalAlpha=.93*(1-.99*light.night)*(1-storm);c.translate(x,y);c.scale(r,r);
  streak(-6,.28,-17,2.3,'#69432a',.94);oval(0,0,7.8,2.6,'#f8e5c0');
  c.lineCap='round';c.strokeStyle='#fff7da';c.lineWidth=2.2;
  c.beginPath();c.moveTo(5,0);c.bezierCurveTo(15,0,4,-5.2,13,-5.2);c.stroke();
  oval(13,-5.1,2.4,1.49,'#fffbde');streak(15,-5.2,21,-4.9,'#fa9c29',1.36);
  for(let j=0;j<2;j++){
   const extension=(j?.83:1)*flap;
   c.beginPath();c.moveTo(-6,0);
   c.quadraticCurveTo(-10,-9*extension,-17+j*6,-14*extension+2.7);
   c.quadraticCurveTo(-1+j*4,-17*extension-4,5,0);
   c.fillStyle=j?'#fffce8':'#c2bba4';c.fill()
  }
  c.restore()
 }
 c.restore()
}
function paddleWater(bx,by,p,side){
 if(lift>.1)return;
 const t=clock;
 const cycle=((row+PI/2)%TAU)/TAU;
 c.save();c.globalAlpha=1-lift;
 for(let j=0;j<3;j++){
  const u=cycle+j*.23;
  if(u>=1)continue;
  const q=clamp(u*1.89);
  const x=side*(85+7*sin(q*PI)+u*22),y=-50+u*217;
  c.globalAlpha=sin(PI*Math.sqrt(u))*(1-u)*.82;
  ring(x,y,7+31*u,2+11*u,'#e6fff4',1.45,.32+u*3,5.81+u*3);
  ring(x,y,11+33*u,3.6+12*u,'#225760',2,.54+u*3,4.21+u*3)
 }
 if(p>0){
  c.globalAlpha=.64;shine(bx,by,34,'#edffe888',.4);
  for(let i=0;i<11;i++){
   const u=(rand(i)+t*2.2)%1;
   const x=bx+side*(7+23*rand(72+i))*u,y=by+25*u-sin(u*PI)*(8+28*rand(13+i));
   c.globalAlpha=(1-u)*.85;oval(x,y,1.18,1.82,'#e4fff9')
  }
 }
 c.restore()
}
function boatWash(){
 if(lift>=1)return;
 c.save();
 for(let side of [-1,1]){
  for(let k=0;k<3;k++){
   const a=side*(12+k*1.6),q=k*8;
   const g=c.createLinearGradient(0,-111,0,228);
   g.addColorStop(0,'#c3fff800');g.addColorStop(.29,'#c6fff5');g.addColorStop(1,'#c9f5ff00');
   c.globalAlpha=(1-lift)*(.19-.06*k+.12*glide);
   c.beginPath();c.moveTo(a,-105);
   c.bezierCurveTo(side*46,-54,side*(41+q*.35),82,side*(84+q*2),224);
   c.bezierCurveTo(side*(126+q*2),163,side*(42+q*.65),-53,a,-105);
   c.fillStyle=g;c.fill()
  }
  for(let j=0;j<26;j++){
   const u=(rand(j+910+side*9)+forward*.62)%1;
   const w=15+28*sin(u*2.42)+u*u*57;
   const x=side*(w+rand(423+j)*(7+36*u)+5*sin(u*20+j)),y=-96+u*314;
   c.globalAlpha=(1-lift)*sin(u*PI)*(.45+.23*glide);
   oval(x,y,1+j%4,.74+u*1.6,j%4?'#eefff3':'#68f2f1')
  }
 }
 c.restore()
}
function bowLamp(){
 // Hanging brass lantern, held above the forward seat.
 const a=.4+.52*light.night;
 c.save();c.translate(0,-100);
 c.rotate(-.16*tilt+.08*sin(clock*3.5));
 c.globalAlpha=a;
 const f=.86+.078*sin(clock*9)+.09*sin(clock*16.87);
 c.globalAlpha*=f;shine(0,2,22,'#ffa82a9c',1.24);
 c.globalAlpha=.95;ring(0,-11,4.2,5.5,'#59401e',2);
 oval(0,0,7.6,10,'#553419');oval(0,0,6,8.4,'#ffba36');oval(0,0,3.3,6*f,'#ffffce');
 for(let k of [-1,1]){
  streak(k*5,-8,k*5,8,'#924219',1.4);
  streak(-8,k*8,8,k*8,'#502614',3.5);
  streak(-7,k*8-.85,7,k*8-.85,'#f3cf82',1.2)
 }
 c.globalAlpha=.16;shine(0,-1,16,'#ffdc70');c.restore()
}
function foreground(){
 const t=easeLess?0:clock;
 const q=1-cinema;
 c.save();
 for(let side of [-1,1]){
  // Close framing hides the join between water and the bottom corners.
  const w=min(W*.48,H*.62)*(.81+.24*q);
  const h=min(w*.78,H*(.21+.17*q));
  const sway=(easeLess?0:.025*sin(t*1.4+side)+storm*.044*sin(t*3.5));
  c.save();c.translate(side===1?W:0,H+h*.085);
  c.scale(-side,1);c.transform(1,0,sway,1,0,0);
  const pair=art.clumps[2];
  c.globalAlpha=.9;
  c.drawImage(pair[0],-w*(.29+.34*cinema),-h,w,h);
  c.globalAlpha=.09+light.tint;
  c.drawImage(pair[1],-w*(.29+.34*cinema),-h,w,h);
  c.restore()
 }
 c.restore()
}

// Short time history keeps the trailing ripples in the channel when steering.
const track=[];
function riverTrail(){
 const time=clock;
 if(!track.length||time-track[0].time>.26||time<track[0].time||track[0].kind!==kind){
  track.length=0;
 }
 if(!track.length||time-track[0].time>=.021){
  track.unshift({time,lane:player,kind,lift,tilt});
  if(track.length>48)track.pop()
 }
 if((escapeTime>0&&state==='home')||easeLess||simpleMode)return;
 const glow=.15,strength=.25+.46*glow+.26*glide;
 const sz=boatSize;
 c.save();
 c.globalCompositeOperation='lighter';
 for(let side of [-1,1]){
  const samples=[];
  for(let j=0;j<track.length;j++){
   const a=track[j],u=(time-a.time)*1.34;
   if(u>=1)break;
   const y=heroY+sz*(.12+u*.98);
   const x=W*.5+a.lane*pitch+sz*(side*(.139+u*.33+sin(18*u+clock*3+side)*.011)-a.tilt*.065);
   const weight=(1-u)*(1-a.lift)*smooth(0,.08,u);
   samples.push([x,y,weight]);
  }
  for(let j=1;j<samples.length;j++){
   const [x,y,a]=samples[j],[px,py]=samples[j-1];
   if(a<.001)continue;
   c.globalAlpha=a*strength;
   c.lineCap='round';
   const color='#caece1';
   streak(px,py,x,y,color,sz*.008);
   c.globalAlpha*=.21;
   streak(px,py,x,y,color,sz*.056);
   const r=rand(j*49+side);
   c.globalAlpha=a*(.44+.39*glow);
   oval(x+(r-.38)*sz*.139,y,sz*(.003+.006*r),sz*.003,glow>.5?'#3cfdfa':'#d7ffff')
  }
 }
 c.restore()
}

// Warm motes in the windy reed channel give way to low fireflies by the tell.
function driftOverBanks(){
 const {narrowing,night,evening,dawn}=light;
 const haze=.12*evening+.18*night+.26*dawn;
 const t=easeLess?0:clock;
 if(haze>.01){
  c.save();
  for(let i=0;i<6;i++){
   let x=W*(.11+i*.158+.092*sin(.23*t+3*i)),y=horiz*(1.082+.051*cos(i*5.6+.25*t));
   c.globalAlpha=haze*.67;
   shine(x,y,W*(.22+rand(i)*.23),night>.54?'#a6dce7aa':'#ffe1c396',.089*H/W)
  }
  c.restore()
 }
 if(easeLess||simpleMode||narrowing+night+evening<.02)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<42;i++){
  let x=rand(i+918)*.29+.02+.024*cos(t*.91+i);
  let y=horiz+(heroY-horiz)*(.56*rand(821+i)-.045+.041*sin(t+i*6.04));
  let u=.5+.5*cos(1.8*t+sin(3.91*i)*14);
  let r=(.63+rand(i+719))*scale;
  x=W*(i%2?1-x:x);
  c.globalAlpha=u*(.49*narrowing+.23*evening+.75*night)*(1-storm);
  if(night>.1)shine(x,y,r*5.6,'#8ee1519b');
  oval(x,y,r,r*.85,'#fff497')
 }
 c.restore()
}
