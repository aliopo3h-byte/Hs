'use strict';
// Shared scenery between the five reaches. All motion uses the game clock.
function skyLight(){
 const grove=clamp(1-abs(scene-1))*(1-hero),dusk=clamp(1-abs(scene-2))*(1-hero);
 const beamX=lerp(sunX,W*1.15,grove), beamY=lerp(sunY+dusk*sy*89,-horiz*.14,grove);
 const tone=night>.5?'#86fff0':dusk>.5?'#ff9f3b':'#ffda82';
 c.save();
 c.globalAlpha=(.23*daybreak+.36*grove+.18*dusk+.14*mound);
 shine(beamX,beamY,horiz*1.36,tone,.91);
 const t=easeLess?0:clock;
 for(let j=0;j<13;j++){
  const a=(rand(j+122)*2-1)*1.4+.054*sin(j+t*.31)-.79*grove;
  const end=beamX+horiz*a,L=1.32*horiz;
  const width=horiz*(.04+.24*rand(j+401));
  const g=c.createLinearGradient(0,beamY,0,L);
  g.addColorStop(0,'#fff6d4');g.addColorStop(.42,'#fff2c282');g.addColorStop(1,'#ffda7000');
  c.globalAlpha=(.06+.085*rand(j+117))*(1+.65*grove)*(1-night)*(.6-.37*dusk);
  c.fillStyle=g;c.beginPath();c.moveTo(beamX-1,beamY);
  c.lineTo(end-width,L);c.lineTo(end+width,L);c.closePath();c.fill()
 }
 const mist=c.createLinearGradient(0,horiz*.76,0,horiz*1.28);
 mist.addColorStop(0,'#fff5cd00');mist.addColorStop(.42,night>.5?'#87e2e3':'#ffedbd');mist.addColorStop(1,'#fff1bf00');
 c.globalAlpha=.05+.07*grove+.074*night;
 c.fillStyle=mist;c.fillRect(0,.76*horiz,W,horiz*.52);
 if(mound>.002){
  const x=sx+1397*ax,y=by+463*sy;
  // Cold air rises from the arch in drifting, broken streams.
  for(let i=0;i<4;i++){
   const s=sy*(11+i*3),amp=s*(.8+.18*i);
   const g=c.createLinearGradient(0,y,0,y-11*s);
   g.addColorStop(0,'#6affda');g.addColorStop(1,'#80fef000');
   c.globalAlpha=mound*(.12+.04*sin(i+t));c.fillStyle=g;
   c.beginPath();c.moveTo(x-s*.46,y);
   c.bezierCurveTo(x+amp*sin(t+i),y-s*3,x-amp*2,y-s*6,x+sin(t*.5+i)*s*5,y-s*11);
   c.bezierCurveTo(x-amp*.7,y-s*6,x+amp*cos(t*.52+i),y-s*3,x+s*.46,y);c.fill()
  }
  for(let k=0;k<3;k++){
   const p=(t*.27+k/3)%1;
   c.globalAlpha=.53*(1-p)*mound;ring(x,horiz+sy*(6+53*p),sy*(21+145*p),sy*(3+9*p),'#58ffe5',1.15*scale)
  }
 }
 if(storm>.02&&!easeLess){
  const progress=(clock+3.1)%6.7;
  const strike=storm*(Math.exp(-((progress-2)**2)*67)+.33*Math.exp(-((progress-2.28)**2)*123));
  if(strike>.015){
   const pos=W*(.15+rand(Math.floor((t+3.1)/6.7)+613)*.7);
   c.globalAlpha=strike*.52;shine(pos,.26*horiz,.59*horiz,'#b2c4ff');
   c.beginPath();
   for(let i=0;i<22;i++){
    const x=pos+(rand(i+30)-.5)*.053*horiz-.005*horiz*i;
    c.lineTo(x,i*.038*horiz);
    if(i===6||i===15){c.lineTo(x+horiz*.054,i*.038*horiz+.027*horiz);c.lineTo(x+horiz*.103,i*.038*horiz+.1*horiz);c.moveTo(x,i*.038*horiz)}
   }
   c.lineWidth=scale*5;c.strokeStyle='#7681feaa';c.stroke();
   c.lineWidth=max(.8,scale*1.55);c.strokeStyle='#fefcff';c.stroke()
  }
 }
 c.restore()
}
function birds(){
 if(easeLess||night>.999)return;
 c.save();
 const t=clock;
 for(let i=0;i<8;i++){
  const k=i%2?-1:1,idx=Math.ceil(i*.5);
  const x=W*((t*.031+.41+.058*idx+.031*rand(i+19))%1.52-.25);
  const y=horiz*(.58+k*idx*.044+.022*rand(i+19)+sin(t*.55-i)*.021);
  const r=scale*(4.6+4*rand(i+90));
  const beat=sin(t*5.15+i+sin(t*.64));
  c.globalAlpha=.66*(1-night);c.fillStyle='#332420';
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
  c.save();c.globalAlpha=.93*(1-night);c.translate(x,y);c.scale(r,r);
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
// Spectral gleam follows the sun and shrinks towards the vanishing point.
// Local currents vary in phase, keeping the foreground independent of the sky.
function movingWater(){
 const t=easeLess?0:clock,d=H-horiz;
 const light=night>.5?storm>.35?'#bbbaff':'#9efded':scene>1.5&&!hero?'#ffae58':'#ffdc78';
 const light2=night>.5?'#dafffc':'#fffcce';
 const weight=1-clamp(1-abs(scene-1))*.75;
 c.save();
 const g=c.createLinearGradient(0,horiz,0,H);
 g.addColorStop(0,'#004b5900');g.addColorStop(.5,night>.5?'#00263444':'#02536749');g.addColorStop(1,'#021f2d89');
 c.fillStyle=g;c.fillRect(0,horiz,W,d);
 c.globalAlpha=.23*weight;shine(sunX,horiz+.33*d,.38*d,light,1.44);
 const count=pixelBudget<870000?61:104;
 for(let i=0;i<count;i++){
  const u=(rand(i+1008)+forward*.062)%1,p=u*u,y=horiz+p*d;
  const a=rand(i+831),b=rand(i+500);
  const amp=(.3+p)*scale;
  const x=W*a+(8+12*p)*sin(i+.96*t)*scale;
  const theta=t*(1.46+b)+i*.93;
  const w=(8+26*b)*amp;
  c.globalAlpha=sin(u*PI)*(.17+.09*sin(theta));
  c.beginPath();c.moveTo(x-w,y);
  c.quadraticCurveTo(x,y-4*amp,x+w,y+.6*amp*sin(theta));c.quadraticCurveTo(x,y-amp,x-w,y);
  c.fillStyle=i%3?'#061c2b':'#bbeddb';c.fill();
  c.globalAlpha*=.84;
  streak(x-w*.47,y-amp*2.2,x+w*.45,y-amp*2.22,'#b7f5ea',max(.54,scale*.88));
 }
 for(let i=0;i<(count+17);i++){
  const u=(rand(571+i)+forward*.041)%1,v=u*u;
  const center=sunX+(6+12*v)*scale*sin(i+t*.87);
  const span=sw*(.023+v*.157);
  const offset=(rand(951+i)-.5)*2;
  const x=center+span*offset,y=horiz+v*d,r=scale*(.39+1.75*v)*(2.9+rand(i+77)*14);
  if(x< -r||x>W+r)continue;
  let a=(.5+.5*sin(t*(1.85+rand(i)*2.1)+i*1.782))**2;
  c.globalAlpha=weight*a*sin(PI*u)*(1-.7*abs(offset))*.91;
  oval(x,y,r,max(.54,r*.079),i%3?light:light2);
  if(i%6===0&&a>.63){
   shine(x,y,r*1.42,light,.48);
   const len=scale*(1+v)*4;
   streak(x,y-len,x,y+len,light2,.82);
   streak(x-len,y,x+len,y,light2,1)
  }
 }
 c.restore()
}

// Side wash is built from expanding arcs left on the surface by the paddle.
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
  c.globalAlpha=.64;shine(bx,by,34,night>.5?'#5ff9e67a':'#edffe888',.4);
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
 const a=.6+.4*night;
 c.save();c.translate(0,-100);
 c.rotate(-.16*tilt+.08*sin(clock*3.5));
 c.globalAlpha=a;
 const f=.86+.078*sin(clock*9)+.09*sin(clock*16.87);
 c.globalAlpha*=f;shine(0,2,night*38+26,'#ffa82a9c',1.24);
 c.globalAlpha=.95;ring(0,-11,4.2,5.5,'#59401e',2);
 oval(0,0,7.6,10,'#553419');oval(0,0,6,8.4,'#ffba36');oval(0,0,3.3,6*f,'#ffffce');
 for(let k of [-1,1]){
  streak(k*5,-8,k*5,8,'#924219',1.4);
  streak(-8,k*8,8,k*8,'#502614',3.5);
  streak(-7,k*8-.85,7,k*8-.85,'#f3cf82',1.2)
 }
 c.globalAlpha=.39+.35*night;shine(0,-1,16,'#ffdc70');c.restore()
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
  c.globalAlpha=.2+.8*night;
  c.drawImage(pair[1],-w*(.29+.34*cinema),-h,w,h);
  c.restore()
 }
 if(!easeLess)for(let i=0;i<25;i++){
  const p=(rand(i+122)+t*(.035+.015*rand(i+48)))%1;
  const x=W*(i%2?1:-.01)+(i%2?-1:1)*W*(.035+rand(32+i)*.25)+scale*13*sin(i+t*1.48);
  const y=H*(.97-.63*p);
  const s=.84+.4*rand(i+290),a=sin(p*PI)*(.48+.41*sin(t*2.6+i));
  c.globalAlpha=a;shine(x,y,scale*8*s,night>.55?'#42fce5':'#ffd86e');
  oval(x,y,scale*s,1.34*scale*s,'#fffde7')
 }
 c.restore()
}
