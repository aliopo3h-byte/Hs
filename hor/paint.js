'use strict';
function waterMark(x,y,w,col,amount=1){
 let a=c.globalAlpha;
 for(let i=0;i<3;i++){
 let t=(clock*.8+i*.34)%1;
 c.globalAlpha=a*amount*4*t*(1-t);ring(x,y+w*t*.13,w*(.38+t*.47),w*(.09+t*.108),col,w<2?w*.013:max(w*.014,.63),.05+i*.7,5.7+i*.67)
 }
 c.globalAlpha=a
}
// Animate only the pennants above the posts and keep the lattice taut.
function obstacle(x,y,w,net,seed){
 const im=net?art.fence:art.log;
 const h=net?.59:.42,up=net?.535:.325;
 c.save();c.translate(x,y);c.scale(w,w);
 c.rotate((net?.022:.069)*sin(clock*3+seed)-.025);
 shine(0,-.13,.72,night>.5?'#ff4c1da0':'#ef431c6a',.52);
 oval(0,0,.56,.083,'#071a20b0');
 c.save();c.globalAlpha*=.27;c.scale(1,-.44);
 c.drawImage(im,-.5,-up,1,h);c.restore();
 waterMark(0,0,.78,'#e3fcf8',.58);
 c.translate(0,sin(clock*3.4+seed)*.016);
 if(net){
  let cut=round(im.height*.298),top=cut/im.height*h;
  c.drawImage(im,0,cut,im.width,im.height-cut,-.5,-up+top-.002,1,h-top+.002);
  c.save();c.translate(0,-up+top);
  c.transform(1,0,.19*sin(clock*6+seed),1,0,0);
  c.drawImage(im,0,0,im.width,cut,-.5,-top,1,top+.001);c.restore()
 }else c.drawImage(im,-.5,-up,1,h);
 ring(0,.045,.51,.055,'#c0eaea9c',.013,.2,2.92);
 c.restore()
}
function boat(x,y,size,side){
 const t=clock;let s=size/300,lean=tilt*.29,stroke=sin(row),p=cos(row);
 c.save();c.translate(x,y+sin(clock*2.84)*2*s);
 c.rotate(lean*.83+(easeLess?0:.024*sin(row))+.048*(1-cinema));c.scale(s,s);
 if(glide>.01){c.globalAlpha=glide;shine(0,-25,108,'#ffcf62aa',2);shine(0,138,87,'#fffbcf88',2)}
 boatWash();
 // Bow wake, foam beads and two trails in boat coordinates.
 for(let k of [-1,1]){
  for(let j=0;j<44;j++){
   let u=(rand(j+123+k)*.97+forward*.49)%1,v=u*350;
   let rx=(14+31*sin(PI*.85*u)+u*u*71+rand(j+k)*u*35)*k;
   c.globalAlpha=(1-lift)*(.08+(.43+.34*glide)*sin(PI*u));oval(rx,-105+v,1+2.6*u,.7+1.15*u,night>.55?'#b5fff5':'#fff2cf');
  }
  for(let i=0;i<4;i++){
   let a=(i*.25+forward*.44)%1;
   c.beginPath();c.moveTo(k*(18+a*7),-103+a*79);
   c.bezierCurveTo(k*(37+a*29),-68+a*131,k*(38+a*33),82+a*51,k*(73+a*56),113+a*81);
   c.lineWidth=1+1.7*a;c.globalAlpha=(1-lift)*(.21+.43*glide)*sin(a*PI);c.strokeStyle='#d4f5e5';c.stroke();
  }
 }
 c.globalAlpha=1-.44*lift;oval(0,4,39-7*lift,123-18*lift,'#041c2394');
 const bounce=landing>0?sin(landing/.215*PI)*landing/.215:0;
 const pitchUp=jumpT>=0?sin(TAU*jumpT/hangTime):0;
 if(landing>0){
  c.globalAlpha=landing*3;
  ring(0,-7,92-landing*200,125-landing*130,'#d6fffa',2.1)
 }
 c.translate(0,-lift*117+loss*sin(clock*40)*4+bounce*13);
 c.scale(1+.081*lift,1+.076*lift-.063*pitchUp);c.globalAlpha=1;
 c.rotate(easeLess?0:loss*.085*sin(clock*38)-.065*pitchUp+.02*bounce);
 if(shields>0||shieldPulse>0){
  c.save();const r=shieldPulse/.65;
  c.globalAlpha=clamp(.59+sin(clock*4)*.12+r*.36);
  ring(0,0,63+r*50,159+r*50,'#6df7ed',3+2*r);
  ring(0,0,67+r*50,164+r*50,'#d4fffc',1.5,clock*2,clock*2+1.6);
  shine(0,0,83,'#39f9ee52',2.15);c.restore()
 }
 c.drawImage(art.hulls[kit.equipped],-52,-150,104,300);
 if(night>.1){c.globalAlpha=.21*night;c.drawImage(art.darkBoat,-52,-150,104,300);c.globalAlpha=1}
 bowLamp();
 if(catchCount>0){
  for(let i=0;i<min(5,catchCount);i++){
   c.save();c.translate((i%2-.5)*15,53+(i%3)*11);c.rotate((i%2-.5)*.84+.05*sin(clock*6+i));
   c.drawImage(art.fish,-15,-8,30,15);c.restore();
  }
  ring(0,66,26,17,'#d3954b',2.8,0,PI);
 }
 // A wicker landing net on the port gunwale swings up to meet each fish.
 if(cast>0){
  let t=clamp(1-cast/.34),q=sin(PI*t);
  c.save();c.translate(-12,-28);c.rotate(-.24-.6*q);
  streak(0,0,0,-98,'#3c2514',6);streak(0,0,0,-98,'#e4ad5d',3);
  oval(0,-110,27,22,'#fff2bf51');ring(0,-110,27,22,'#562711',5);ring(0,-110,27,22,'#ffdd94',2.8);
  for(let i=-18;i<=18;i+=6){
   let extent=21*Math.sqrt(1-(i/26)**2);
   streak(i,-110-extent,i,-110+extent,'#fae7a9c4',1.1);streak(-extent,-110+i,extent,-110+i,'#fae7a9c4',1.1);
  }
  c.restore()
 }
 // Pivoted paddle. The blade catches, sweeps back and clears the surface before returning.
 let handX=side*(23+p*5),handY=-35+13*stroke;
 let bladeX=(91+p*16+7*stroke)*side,bladeY=22+69*stroke-30*lift;
 let caught=p>0&&lift<.08;
 paddleWater(bladeX,bladeY,p,side);
 c.save();c.translate(handX,handY);c.rotate(Math.atan2(bladeY-handY,bladeX-handX));
 let dist=Math.hypot(bladeX-handX,bladeY-handY);
 streak(-46,0,dist,0,'#351e13',6.9);streak(-46,-1,dist,-1,'#da8b42',4.4);streak(-45,-2.6,dist,-2.6,'#ffe0a4',1);
 c.translate(dist,0);let paddle=new Path2D('M-28 -2 Q-11 -6 2 -10 L17 -7 Q21 0 17 7 L2 10 Q-10 6 -28 2Z');c.fillStyle='#b16b32';c.fill(paddle);c.lineWidth=1.55;c.strokeStyle='#4c2618';c.stroke(paddle);streak(-22,0,17,-6,'#f7b663',2);streak(-14,.5,16,2,'#714022',2.1);
 if(caught){c.globalAlpha=.53;c.fillStyle='#144d55';c.fill(paddle)}
 c.restore();
 if(caught)ring(bladeX,bladeY,17,3,'#ffedbdcb',1.8,0,PI);
 oval(0,7,32,16,'#2014148a');
 // Bent elbow carries the blade through the water and follows through above it.
 let vx=bladeX-handX,vy=bladeY-handY;
 let palmX=handX+vx/dist*21,palmY=handY+vy/dist*21,elbow=side*(40+6*p);
 c.lineCap="round";
 for(let [width,tone] of [[14,'#502c18'],[10,'#c2854d'],[5,'#f1cd8b']]){
  streak(side*22,-41,elbow,-19+stroke*7,tone,width);streak(elbow,-19+stroke*7,palmX,palmY,tone,width-2);
 }
 oval(palmX,palmY,5.5,5.3,'#8e4926');oval(palmX,palmY-1,4.5,4,'#d39154');
 c.save();c.translate(tilt*5,7);c.rotate(side*(.042+.107*p)+tilt*.13);
 let height=85+4*stroke-5*pitchUp-bounce*9;
 let sway=3*side*stroke;
 c.drawImage(art.farmer,-43+sway,-height,86,height+4);
 if(night>.01){c.globalAlpha=night*.19;c.drawImage(art.darkMan,-43+sway,-height,86,height+4);c.globalAlpha=1}
 c.restore();
 if(loss>0){c.globalAlpha=min(1,loss*2)*(.45+.4*sin(clock*37));c.drawImage(art.hit,-52,-150,104,300);c.globalAlpha=1}
 c.restore()
}
function tint(im,color,width){
 let cache=document.createElement('canvas');cache.width=width;cache.height=width*im.height/im.width;
 let b=cache.getContext('2d');b.drawImage(im,0,0,cache.width,cache.height);
 if(color){b.globalCompositeOperation='source-atop';b.fillStyle=color;b.fillRect(0,0,cache.width,cache.height)}
 return cache
}
function prep(){
 banks();
 art.fish=tint(art.fish,null,240);art.beast=art['marsh-wraith'];art.mashoof=tint(art.mashoof,null,302);art.farmer=tint(art.farmer,null,280);
 buildFleet();
 art.darkBoat=tint(art.mashoof,'#0a323f',260);art.hit=tint(art.mashoof,'#ffa78d',270);art.darkMan=tint(art.farmer,'#083552',244)
}

function carp(x,y,w,dir,seed){
 const phase=clock*4.3+seed,jump=max(0,sin(phase))**2,delta=w*(.15+.22*jump);
 c.save();c.translate(x,y);c.scale(dir,1);
 waterMark(0,0,w,'#ffeac0',.69);
 oval(0,0,.52*w,.1*w,'#11222c77');
 c.save();c.globalAlpha*=.3;c.scale(1,-.41);c.drawImage(art.fish,-w/2,-w*.34,w,w*.5);c.restore();
 shine(0,-delta,.81*w,night>.5?'#ffcc5e88':'#fff5aa80',.77);
 c.save();c.translate(0,-delta);c.rotate(-.23-.31*cos(phase)+.068*sin(clock*13+seed));
 c.drawImage(art.fish,-.5*w,-.25*w,w,.5*w);c.restore();
 for(let k=1;k<=5;k++){
  let t=(clock*1.6+seed+rand(k))%1;
  oval(-w*(.31+rand(k+31)*.34)*t,-w*(.13+rand(k+52)*.26)*sin(PI*t),.023*w,.032*w,'#fff5bfbb')
 }
 let twinkle=max(0,cos(phase*1.3))**8;
 if(twinkle>.01){
  let d=.128*w*twinkle;
  streak(w*.26-d,-delta-w*.13,w*.26+d,-delta-w*.13,'#fffedc',1.3);
  streak(w*.26,-delta-w*.13-d*1.4,w*.26,-delta-w*.13+d*1.4,'#fffedc',1.3)
 }
 c.restore()
}
// The attack is tied to the same distance as the school of fish.
// In local coordinates the jinn is on the left and reaches to the right.
function limb(x,y,X,Y,r,R,shadow){
 const len=Math.hypot(X-x,Y-y);
 c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
 const g=c.createLinearGradient(0,-r,0,r);
 for(let [a,k] of [[0,'#739f98'],[.09,'#384441'],[.27,'#32302c'],[.61,'#191c1c'],[.87,'#0e1617'],[1,'#5c4236']])g.addColorStop(a,k);
 c.beginPath();c.moveTo(0,-r);c.bezierCurveTo(.28*len,-r*1.37,.73*len,-R*.48,len,-R);
 c.quadraticCurveTo(len+R*1.47,0,len,R);
 c.bezierCurveTo(.77*len,.61*R,.29*len,1.32*r,0,r);c.quadraticCurveTo(-1.58*r,0,0,-r);
 c.fillStyle=shadow?'#071113':g;c.fill();
 c.strokeStyle='#060e10';c.lineWidth=max(.8,R*.08);c.stroke();
 if(!shadow){
  for(let i=0;i<4;i++){
   const t=i*.29-.68;
   c.beginPath();c.moveTo(0,r*t);c.quadraticCurveTo(len*.56,r*(t+.13*sin(i)),len,R*t);
   c.strokeStyle=i%2?'#080a0cb3':'#adc9ad52';c.lineWidth=max(.6,.06*r);c.stroke()
  }
  ring(len,0,R*.91,R*.86,'#b4ab808c',R*.112,3.72,5.41);
  if(r>9){
   // Inset sinews, crossing folds and algae soften the angular silhouette.
   for(let j=0;j<7;j++){
    let q=j/7,mid=.27+.43*rand(j+162);
    c.beginPath();c.moveTo(.04*len,r*(q-.58)*1.42);
    c.bezierCurveTo(.26*len,(q-.8)*r*1.8,len*mid,r*(q-.1),len*.96,R*(q-.45));
    c.strokeStyle=j%2?'#86826e77':'#0d0d0da9';c.lineWidth=1.1*r*.111;c.stroke()
   }
   for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(len*.17,r*.61);c.quadraticCurveTo(.37*len,r*(1.1+i*.22),.65*len,r*.31);
    c.strokeStyle=['#302f1e','#141f13','#48492a'][i];c.lineWidth=r*.085;c.stroke()
   }
   for(let j=0;j<26;j++){
    let q=rand(j+29),v=lerp(r,R,q),y=(rand(j+6)-.5)*1.59*v;
    c.beginPath();c.moveTo(q*len,y);c.quadraticCurveTo(q*len+v*.6,y+.12*v,q*len+v,y+.42*v);
    c.strokeStyle=j%3?'#090c0e95':'#b8ad8961';c.lineWidth=.081*v;c.stroke()
   }
   for(let j=0;j<5;j++){
    let dx=len*(.08+rand(465+j)*.55),extent=r*(1.2+rand(243+j)*1.23);
    c.beginPath();c.moveTo(dx,.56*r);c.quadraticCurveTo(dx+extent*.3,r*1.26,dx+extent*(.04+.21*sin(4*clock+j)),extent);
    c.strokeStyle=j%2?'#172321':'#23312a';c.lineWidth=.102*r;c.stroke()
   }
  }
 }
 c.restore()
}
function talons(x,y,size,grip){
 c.save();c.translate(x,y);c.scale(size,size);c.rotate(-.12+.24*grip);
 limb(-31,0,3,0,12,19);
 oval(0,0,16,19,'#222521');
 for(let i=0;i<5;i++){
  const f=i-2,jointY=f*8.8;
  const a=f*(.21-.052*grip)+.063*sin(clock*5+i*.85);
  const length=(i===4?22:35-abs(f)*4);
  const ex=7+length*cos(a),ey=jointY+length*sin(a);
  const bend=a+(.15+grip*.86)*(f>0?-1:1);
  const tipX=ex+length*.78*cos(bend),tipY=ey+length*.78*sin(bend);
  limb(2-abs(f)*3,jointY*.72,ex,ey,5.9,4.7);
  limb(ex,ey,tipX,tipY,4.9,3.1);
  c.save();c.translate(tipX,tipY);c.rotate(bend);if(f>0)c.scale(1,-1);
  c.beginPath();c.moveTo(-1,-3.2);c.quadraticCurveTo(18,-4,28,14);c.quadraticCurveTo(15,2,0,3.6);c.fillStyle='#262018';c.fill();
  c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(17,-3.4,28,14);c.strokeStyle='#e4d297';c.lineWidth=1.6;c.stroke();
  c.restore()
 }
 c.restore()
}
function strikeWater(e,t){
 const alpha=smooth(0,.12,t)*(1-smooth(1,1.24,t));
 if(alpha<=.005)return;
 let pulse=.5+.5*sin(14*clock),height=heroY-horiz;
 let y=heroY-.277*boatSize;
 c.save();
 c.globalAlpha=alpha;
 const hot=c.createLinearGradient(0,y-.54*height,0,y+.46*height);
 hot.addColorStop(0,'#ed3a2400');hot.addColorStop(.58,'#ee321e55');hot.addColorStop(1,'#ff191000');
 c.fillStyle=hot;
 c.beginPath();c.moveTo(-W*.5,y-.54*height);
 for(let j=0;j<=27;j++){
  const q=j/27;
  c.lineTo(pitch*(.20+.29*q+.04*sin(j*3+clock*4)+.03*sin(j*7-clock*1.8)),y+height*(q-.54))
 }
 c.lineTo(-W*.5,y+.46*height);c.fill();
 for(let j=-1;j<=0;j++){
  let x=pitch*j;
  shine(x,y,pitch*.81,'#ff431aab',.28);
  for(let i=0;i<3;i++){
   let u=(i/3+t*2.6)%1;
   c.globalAlpha=alpha*(1-u)*(.76+.19*pulse);
   ring(x,y,pitch*(.12+.4*u),pitch*(.04+.13*u),'#ff804b',max(1,2.5*scale*(1-u)),i*1.7,i*1.7+5.32)
  }
 }
 for(let i=0;i<25;i++){
  let x=(-1.36+rand(33+i)*1.7)*pitch;
  let q=(rand(942+i)+t*1.8)%1;
  c.globalAlpha=alpha*sin(q*PI)*.89;
  oval(x,y+pitch*(q-.5)*.41,pitch*(.017+.065*rand(i)),max(.6,scale*1.1),i%2?'#ff692c':'#ffb269')
 }
 // A cool eddy marks the open lane, distinct even without the audio warning.
 c.globalAlpha=alpha*.91;
 for(let j=0;j<2;j++){
  let k=(j*.5+t*2)%1;
  c.globalAlpha=alpha*(1-k)*.86;
  ring(pitch,y,pitch*(.27+.15*k),pitch*(.081+.064*k),'#acffff',2*scale,0,PI)
 }
 shine(pitch,y,pitch*.55,'#53fada9f',.22);
 c.restore()
}
function pursuer(){
 const e=attack;
 if(!e||state==='menu'||state==='help')return;
 const t=1-(e.at-meters)/strikeLead;
 if(t<0||t>1.34)return;
 const rise=smooth(.045,.39,t),withdraw=smooth(1.024,1.33,t);
 const attackPose=smooth(.817,.999,t)*(1-withdraw);
 const size=min(pitch*1.89,H*.493,W*.62);
 const moving=rise*(1-withdraw);
 c.save();c.translate(W*.5,0);c.scale(-e.side,1);strikeWater(e,t);
 if(moving<.001){c.restore();return}
 const bank=-min(W*.49,pitch*1.75);
 const x=bank+size*(-.51+.685*moving+.052*attackPose);
 const y=heroY-size*(.31+.14*moving-.137*attackPose)+size*.017*sin(clock*5.1);
 const water=heroY+size*(.078+.21*withdraw);
 const bob=.033*sin(4.6*clock)+.21*attackPose-.085;
 c.globalAlpha=moving;
 shine(x,y,size*.74,'#031312d4');
 shine(x+size*.21,y-size*.16,size*.48,'#6fa69768');
 c.save();c.beginPath();c.rect(-W*.5,0,W,water);c.clip();
 c.translate(x,y+size*(1-moving)*.43);c.rotate(bob);
 c.drawImage(art.beast,-size*.5,-size*.5,size,size);
 for(let [dx,dy] of [[.216,-.184],[.295,-.165]]){
  let r=size*(.048+attackPose*.036+.01*sin(clock*8));
  shine(dx*size,dy*size,r,'#ff4c00d9',.85);
  oval(dx*size,dy*size,size*.0095,size*.0068,'#ffefbe')
 }
 // Thin riverweed follows the head, swinging more at the end of a lunge.
 for(let i=0;i<9;i++){
  const a=rand(413+i)*.23-.38,b=rand(103+i)*.09+.016;
  const curl=.075*sin(i+clock*3)+attackPose*.093;
  c.beginPath();c.moveTo(a*size,b*size);
  c.bezierCurveTo((a-.03)*size,(b+.14)*size,(a+curl)*size,.28*size,(a+curl*1.79)*size,(b+.42)*size);
  c.lineWidth=(i%2?.004:.009)*size;c.strokeStyle=i%2?'#5f714890':'#0d1813';c.stroke()
 }
 c.restore();
 // Shoulder, elbow, wrist and each joint of the five fingers are independent.
 const shoulderX=x-size*.24,shoulderY=y+size*(.095+.42*(1-moving));
 const windup=sin(PI*clamp((t-.29)/.56));
 const elbowX=lerp(x-size*.077,-pitch*.89,attackPose);
 const elbowY=heroY+size*(.152-.15*windup+.18*withdraw-.154*attackPose);
 const clawScale=size/276;
 const wristX=lerp(x+size*(.211-.13*windup),.42*pitch-92*clawScale,attackPose);
 const wristY=lerp(heroY-size*(.017+.103*windup-.019*sin(6*clock)),heroY-boatSize*.24,attackPose)+size*.28*withdraw;
 c.save();c.beginPath();c.rect(-W*.5,0,W,water);c.clip();
 limb(shoulderX,shoulderY,elbowX,elbowY,size*.085,size*.057);
 limb(elbowX,elbowY,wristX,wristY,size*.061,size*.031);
 talons(wristX,wristY,clawScale,smooth(.96,1.065,t)+.22*windup);
 c.restore();
 const foamX=x+.07*size;
 shine(foamX,water,size*.56,'#08232ada',.18);
 for(let j=0;j<34;j++){
  const u=rand(112+j)-.5;
  const Y=water+size*(.02*sin(j+clock*4)+.066*rand(j)-.018);
  c.globalAlpha=(1-abs(u)*1.55)*moving*(.33+.25*sin(clock*4+j));
  oval(foamX+size*u,Y,size*(.026+.08*rand(j+183)),size*.006,j%4?'#94cec7':'#d6ffed')
 }
 for(let i=0;i<22;i++){
  let p=(rand(i+75)+clock*1.3)%1;
  let k=i%2?1:-1;
  let X=x+size*(k*.39*rand(i)+.23*p),Y=water+size*(.07*rand(i)-sin(PI*p)*(.039+.19*rand(i+51)));
  c.globalAlpha=moving*(1-p)*.77;
  oval(X,Y,size*.007,size*.013,'#c4ffed')
 }
 c.restore()
}

function jet(){
 if(!cinema||easeLess)return;
 for(let i=0;i<52;i++){
  const a=(rand(i+910)+.15*forward)%1,s=i%2?-1:1;
  const x=W*.5+s*pitch*(.28+1.54*a)*(.51+rand(i+377)*.54);
  const y=horiz+(H-horiz)*(.049+.99*a*a);
  const speed=(.11*cinema+.31*glide)*sin(a*PI);
  c.globalAlpha=speed;
  streak(x,y,x+s*scale*(1+glide*5)*a,y+(2+glide*31)*a*scale,glide>.25?'#ffefb5':'#cbffef',scale*(1.4+a))
 }
 c.globalAlpha=1
}
function effects(){
 for(let f of fx){
  let t=clamp(f.age/f.life),x=W*.5+pitch*f.lane,y=heroY-boatSize*(f.type==='land'||f.type==='launch'?-.12:.315);
  let col=f.type==='hit'?'#ff7a46':f.type==='fish'||f.type==='burst'?'#ffdf76':'#acfff5';
  c.save();c.globalAlpha=1-t;
  ring(x,y,(.08+t*.48)*boatSize,(.03+t*.13)*boatSize,col,1.7*scale);
  for(let k=0;k<14;k++){
   let a=TAU*rand(k),r=(9+rand(k+52)*75)*Math.sqrt(t)*scale;
   let X=x+cos(a)*r,Y=y+sin(a)*r*.63-43*scale*sin(PI*t);
   if(f.type==='burst'||f.type==='hit'){streak(X,Y,X+5*cos(a)*scale,Y+6*sin(a)*scale,col,3*scale)}
   else oval(X,Y,scale*(1.2+rand(k)*1.9),scale*2.4,col)
  }
  if(f.type==='land'||f.type==='launch'){
   for(let j=0;j<26;j++){
    const x0=x+boatSize*(j%2?-1:1)*(.09+.35*t*rand(124+j));
    let y0=y+boatSize*(.38*rand(j)-.24+.16*t);
    let dy=sin(t*PI)*boatSize*(.043+.104*rand(j+33));
    streak(x0,y0-dy,x0+(j%2?-1:1)*3*scale,y0-dy-1.6*scale,'#e4fff3',2.3*scale)
   }
  }
  if(f.type==='gold'){
   c.globalAlpha=1-smooth(.6,1,t);c.fillStyle='#fff2b6';c.textAlign='center';
   c.font='bold '+round(26*scale)+'px Read, sans-serif';c.shadowBlur=5;c.shadowColor='#5a2500';
   c.fillText('+'+numbers(f.value),x,y-boatSize*(.22+.45*t))
  }
  if(f.type==='fish'){
   let q=smooth(0,1,t),w=boatSize*(.212-.12*q);
   let X=lerp(x,W*.5+player*pitch,q)-sin(t*PI)*boatSize*.34;
   let Y=lerp(y,heroY+boatSize*.22,q)-boatSize*(.24*sin(t*PI)+.35*lift);
   c.translate(X,Y);c.rotate(PI*(q-.43));c.globalAlpha=1-smooth(.78,1,t);
   c.drawImage(art.fish,-w*.5,-w*.25,w,w*.5)
  }
  c.restore()
 }
}
function reedWall(x,y,w,seed){
 c.save();c.translate(x,y);c.scale(w/110,w/110);
 oval(0,1,56,8,'#031c1fba');waterMark(0,0,76,'#daf8dd',.49);
 c.rotate(.022*sin(seed+clock*2.25));
 const a=art.clumps[round(seed)%4][night>.55?1:0];
 c.drawImage(a,0,76,370,210,-54,-68,106,69);
 for(let k=-1;k<2;k++){
  const px=41*k;
  streak(px,3,px+k*2,-46,'#422117',7);streak(px-1,2,px-1+k*2,-46,'#db9245',3)
 }
 for(let h of [-34,-16]){
  streak(-44,h,44,h,'#582418',10);streak(-44,h-1,44,h-1,'#cf4824',6);
  for(let i=-4;i<5;i++)streak(i*9-2,h+1,i*9+2,h-4,'#ffe7ac',4)
 }
 for(const sign of [-1,1]){
  streak(sign*8,-16,-sign*8,-33,'#422118',6);streak(sign*8,-16,-sign*8,-33,'#fff4b8',3.5)
 }
 c.restore()
}
function swimming(x,y,w,e,d){
 const side=e.lane===0?(Math.floor(e.at)%2?1:-1):-Math.sign(e.lane);
 const drift=clamp(d/34);
 c.save();c.translate(x-side*w*(drift*.52+.047*sin(d*.44)),y);c.scale(side*w/100,w/100);
 const heave=sin(clock*4+e.at);
 shine(0,-12,82,'#fd552922',.46);oval(-10,0,58,7,'#00161da3');
 oval(-21,-5,34,10,'#2c2927');
 waterMark(0,0,79,'#cdf5ea',.7);
 c.save();c.scale(1,-.39);c.globalAlpha*=.4;
 c.drawImage(art.buffalo,-50,-52+heave*2,100,65);c.restore();
 c.save();c.beginPath();c.rect(-65,-85,130,85);c.clip();
 c.translate(0,heave*3);c.rotate(.07*sin(clock*2.45+e.at));
 c.drawImage(art.buffalo,-50,-50,100,65);
 // Red cotton halter.
 ring(19,-14,19,16,'#6d140d',3.6,1.3,3.92);
 ring(19,-14,19,16,'#ef6331',1.75,1.3,3.88);
 c.restore();
 for(let i=0;i<22;i++){
  const u=(rand(i+55)+clock*.75)%1;
  oval(46-93*u,2+heave*1.3+sin(i)*4,.7+rand(i)*4,.65,'#d8fff2b3')
 }
 ring(0,0,46,4,'#e9ffe6bb',1.42,.07,2.9);c.restore()
}
function bundle(x,y,w,seed){
 c.save();c.translate(x,y);c.scale(w/100,w/100);
 oval(0,1,53,8,'#072126ac');waterMark(0,0,79,'#d6fff8',.56);
 c.rotate(.08*sin(clock*2.75+seed));
 for(let i=0;i<7;i++){
  const k=i*4-24,r=(rand(i)*7);
  streak(-46+r,k,45+rand(i+34)*6,k,'#623715',6);
  streak(-46+r,k-1,45+rand(i+34)*6,k-1,i%2?'#bb7a35':'#e2a256',3.2);
  for(let j=-2;j<=2;j++)streak(j*17+r,k-2,j*17+r,k+1,'#80511c',1.7)
 }
 for(const x of [-29,24]){
  streak(x,-26,x+4,3,'#3f1911',11);
  for(let j=0;j<7;j++)streak(x+j*.59-4,-25+4*j,x+j*.59+4,-22+4*j,j%3?'#d8391f':'#ffe4a3',4)
 }
 c.restore()
}
function prize(x,y,w,lamp,seed){
 c.save();c.translate(x,y);c.scale(w/64,w/64);
 waterMark(0,0,48,lamp?'#a9fff6':'#fff5b4',.68);
 const bob=3*sin(clock*3.5+seed);
 const top=lamp?-74:-32;
 if(lamp){
  for(let i=0;i<2;i++){
   let yy=-12-i*13+bob;
   streak(-10,yy,0,yy-6,'#bbfff8',3.4);streak(0,yy-6,10,yy,'#bbfff8',3.4)
  }
 }
 c.translate(0,top+bob);shine(0,0,54,lamp?'#56ffecdb':'#ffb315ce');
 c.rotate(sin(clock*2+seed)*.09);
 if(lamp){
  ring(0,-21,8,10,'#f7c268',3);
  oval(0,0,15,18,'#05333b');oval(0,0,13,16,'#15bdaa');oval(0,1,7,12,'#dafffa');
  for(const sign of [-1,1]){
   streak(-15,sign*17,15,sign*17,'#502c16',8);
   streak(-14,sign*17,14,sign*17,'#ffdb81',4);
   streak(13*sign,-16,13*sign,16,'#ffdf97',2)
  }
  shine(0,0,34,'#91fffabf')
 }else{
  oval(0,0,24,27,'#5d3008');oval(0,0,22,25,'#ffe48b');oval(0,0,19,22,'#bc6c0a');
  ring(0,0,18,21,'#874014',2);
  for(let k=-1;k<=1;k++){
   c.save();c.translate(0,5);c.rotate(k*.47);
   streak(0,10,0,-11,'#ffdf58',2.3);streak(0,-9,0,-19,'#fff49a',4.2);
   streak(-3,-5,0,3,'#fff197',1.5);c.restore()
  }
  const star=(1+sin(clock*6))*.5;
  streak(-24,-14,-8,-14,'#fffdda',2*star+.35);streak(-16,-22,-16,-6,'#fffdda',2*star+.35)
 }
 c.restore()
}
function wideNet(){
 if(netTime<=0)return;
 const u=sin(PI*.5*clamp((netLife-netTime)/.22))*clamp(netTime/.32);
 const x=W/2+player*pitch,y=heroY-boatSize*.22;
 c.save();c.translate(x,y);c.globalAlpha=u*.81;
 const w=1.36*pitch*u,dx=-pitch*player*u,h=.29*boatSize;
 const tip=t=>[dx+w*t,-h*(.56+.55*(1-t*t))+.032*boatSize*sin(4*clock+6*t)];
 for(let j=0;j<=20;j++){
  const [a,b]=tip(j/10-1);
  streak(0,8,a,b,'#f5f6c665',1);
  if(j%2===0)oval(a,b,3*scale,2*scale,j%4?'#ff954e':'#fff1a2')
 }
 for(let i=1;i<=6;i++){
  c.beginPath();for(let j=0;j<=30;j++){
   const [a,b]=tip(j/15-1);
   c.lineTo(a*i/6,b*i/6)
  }
  c.strokeStyle=i===6?'#fff2a5':'#e5ffe56e';c.lineWidth=i===6?2:1;c.stroke()
 }
 c.restore()
}
function paint(){
 landscape();shore();jet();
 if(state==='menu'||state==='help'||state==='shop'){
  let off=min(W*.288,pitch*(slim?.8:.89));
  carp(W*.5-off*.92,heroY+boatSize*.028,min(W*.169,boatSize*.29),1,5);
  carp(W*.5+off,heroY-boatSize*.205,min(W*.139,boatSize*.23),-1,4);
  carp(W*.5-off*.71,heroY+boatSize*.211,min(W*.101,boatSize*.176),1,1)
 }else{
  let visible=firstUnresolved;
  while(visible<course.length&&course[visible].at-meters<=sight)visible++;
  for(let i=visible-1;i>=0;i--){
   let e=course[i],d=e.at-meters;
   if(d< -25)break;
   if(e.type==='ambush'||e.taken||d>sight)continue;
   let u=1-d/sight,z=u*u,y=lerp(horiz+H*.017,heroY-boatSize*.32,z);
   if(y>H+boatSize*.38)continue;
   let s=.27+z*.73,x=W/2+e.lane*pitch*(.24+.76*z);
   x+=pitch*.08*(e.lane-player)*sin(PI*min(1,u));
   c.globalAlpha=smooth(0,.179,u)*(1-smooth(1.11,1.43,u));
   const pickup=e.type==='fish'||e.type==='gold';
   if(pickup&&reach()>.55&&abs(e.lane-player)<reach()&&d>0){
    const tug=1-smooth(0,12,d);
    x=lerp(x,W/2+player*pitch,tug);y-=sin(PI*tug)*boatSize*.09
   }
   if(e.type==='lamp'||e.type==='gold')prize(x,y,min(pitch*.51,boatSize*.32)*s,e.type==='lamp',e.at);
   else if(e.type==='buffalo')swimming(x,y,min(pitch*.94,boatSize*.67)*s,e,d);
   else if(e.type==='wall')reedWall(x,y,pitch*s*1.04,e.at);
   else if(e.type==='bundle')bundle(x,y,min(pitch*.91,boatSize*.57)*s,e.at);
   else if(e.type==='fish')carp(x,y,min(pitch*.47,boatSize*.265)*s,-e.lane||1,e.at*.34);
   else obstacle(x,y,min(pitch*.856,boatSize*.59)*s,e.type==='net',e.at)
  }
  c.globalAlpha=1;
 }
 pursuer();wideNet();
 boat(W*.5+player*pitch,heroY-H*hero*.113,boatSize*(1-hero*.39),1);effects();tempest();
 foreground();
 c.globalAlpha=1
}
