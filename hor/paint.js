// Canvas renderer. Split the same 384 x 420 artwork once on load, so each
// limb follows its joint even on devices without a WebGL floating point target.
function prepareRowerLayers(){
 const sections={
  seat:'M112 283 L258 280 Q267 294 279 292 L333 299 L332 420 L43 420 L45 286 L96 286 L104 290Z',
  vest:'M116 113 L270 115 L273 142 Q259 222 271 263 L258 272 L265 298 L116 306 L108 273 L102 266 Q123 205 102 137 Z',
  scarf:'M77 0 H284 V108 L250 121 L223 131 L189 158 L154 137 L126 123 L77 116Z',
  left:'M107 134 Q120 220 103 266 L95 285 H45 V125 L92 132Z',
  right:'M272 134 Q258 223 275 269 L285 287 H330 V124 L287 131Z'
 };
 art.farmLayers={};
 for(const [name,d] of Object.entries(sections)){
  const plain=sheet(384,420,g=>{
   g.clip(new Path2D(d));g.drawImage(art.originalRower,0,0)
  });
  const night=tint(plain,'#0f2345',384);
  art.farmLayers[name]={plain,night}
 }
}
function poseRower(side,pitchUp,bounce){
 const motion=rowingPose();
 const {top,tip,pull,drive,pitch,roll,arms}=motion;
 const dim=.28*light.night+.115*light.evening+.11*light.dawn;
 const project=([x,y,z])=>[x*95,(.38-y)*89+(z-.24)*39];
 function layer(key,x,y,w,h){
  const {plain,night}=art.farmLayers[key];
  c.drawImage(plain,x,y,w,h);
  if(dim>.003){c.save();c.globalAlpha*=dim;c.drawImage(night,x,y,w,h);c.restore()}
 }
 c.save();c.scale(side,1);
 const [handX,handY]=project(top),[tx,ty]=project(tip);
 const dx=tx-handX,dy=ty-handY,d=Math.hypot(dx,dy);
 const angle=Math.atan2(dy,dx),wet=drive>.18&&lift<.08;
 const bx=tx-dx*.025,by=ty-dy*.025;
 paddleWater(bx,by,drive,1);
 c.save();c.translate(handX,handY);c.rotate(angle);c.lineCap='round';
 streak(-5,0,d,0,'#462512',6.6);streak(-5,-.2,d,-.2,'#bd7532',4.42);streak(-4,-1.7,d,-1.7,'#ffcd77',1.04);
 c.translate(d,0);
 let blade=new Path2D('M-26 -2 Q-5 -10 9 -9 Q18 -7 18 0 Q18 8 9 9 Q-5 10 -26 2Z');
 c.fillStyle=wet?'#82542e':'#af5f25';c.fill(blade);c.strokeStyle='#6a3619';c.lineWidth=1.38;c.stroke(blade);
 streak(-24,0,14,0,'#ffcf80',1.8);streak(-7,4,9,6,'#71391f',1.1);
 if(wet){c.globalAlpha=.36;c.fillStyle='#397688';c.fill(blade)}
 c.restore();
 if(wet)ring(bx,by,15.5,3.7,'#fff8c7bb',1.48,0,PI);
 oval(0,5,32,12,'#29191299');
 layer('seat',-42,-84.6,84,94);
 for(let i=0;i<2;i++){
  const {shoulder,elbow,palm}=arms[i];
  const [x,y]=project(shoulder),[X,Y]=project(elbow),[u,v]=project(palm);
  const len=Math.hypot(X-x,Y-y);
  c.save();c.lineCap='round';
  streak(X,Y,u,v,'#663823',9.22);streak(X,Y,u,v,'#ac633b',7.49);
  streak(X-1,Y-1,u-1,v-1,'#d9985d',2);
  c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x)-PI*.5);
  c.scale(.35,(len+9)/146);
  layer(i?'right':'left',i?-284:-96,-155,384,420);c.restore();
  c.save();c.translate(u,v);c.rotate(angle);
  oval(0,0,5.28,4.29,'#744023');
  for(let j=0;j<4;j++)oval(-3.5+j*2.28,-.49,1.23,3.28,j%2?'#d5945c':'#c97c4a');
  oval(-2.5,2.42,2.7,1.66,'#b36b41');c.restore()
 }
 c.save();c.translate(motion.shift*95,-17.2+bounce*2.1);
 c.rotate(-roll+.067*pull+.039*pitchUp);
 const height=94-pitch*11-bounce*6-2*pitchUp;
 const topY=-height*.68;
 layer('vest',-42,topY,84,height);
 c.translate(-motion.twist*6,topY+height*.293);
 c.rotate(roll*.36+.022*sin(row*2));
 layer('scarf',-42,-height*.293,84,height);
 c.restore();c.restore()
}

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
 shine(0,-.13,.72,'#ef431c3a',.52);
 shine(.025,.012,.62,'#031525d9',.27);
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
 shine(0,2,76,"#5bd7cd38",2);boostPlume();
 // Bow wake, foam beads and two trails in boat coordinates.
 for(let k of [-1,1]){
  for(let j=0;j<44;j++){
   let u=(rand(j+123+k)*.97+forward*.49)%1,v=u*350;
   let rx=(14+31*sin(PI*.85*u)+u*u*71+rand(j+k)*u*35)*k;
   c.globalAlpha=(1-lift)*(.08+(.43+.34*glide)*sin(PI*u));oval(rx,-105+v,1+2.6*u,.7+1.15*u,'#f5fff5');
  }
  for(let i=0;i<4;i++){
   let a=(i*.25+forward*.44)%1;
   c.beginPath();c.moveTo(k*(18+a*7),-103+a*79);
   c.bezierCurveTo(k*(37+a*29),-68+a*131,k*(38+a*33),82+a*51,k*(73+a*56),113+a*81);
   c.lineWidth=1+1.7*a;c.globalAlpha=(1-lift)*(.21+.43*glide)*sin(a*PI);c.strokeStyle='#d4f5e5';c.stroke();
  }
 }
 c.globalAlpha=1-.44*lift;
 shine(clamp((W*.5-sunX)/W,-.5,.5)*31,27,63,'#00111ed4',2.38);
 oval(0,4,39-7*lift,123-18*lift,'#041c2394');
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
 grazeHull();
 bowLamp();
 if(catchCount>0){
  for(let i=0;i<min(5,catchCount);i++){
   c.save();c.translate((i%2-.5)*15,62+(i%3)*7);c.rotate((i%2-.5)*.84+.05*sin(clock*6+i));
   c.drawImage(art.fish,-11,-5.4,22,10.8);c.restore();
  }
  ring(0,70,20,18,'#bb8048',2.1,0,PI);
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
 if(art.originalRower){
  poseRower(side,pitchUp,bounce)
 }else{
 // Pivoted paddle. The blade catches, sweeps back and clears the surface before returning.
 let handX=side*(6+p*7),handY=-67+8*stroke;
 let bladeX=(93+p*11+4*stroke)*side,bladeY=11+72*stroke-30*lift;
 let caught=p>0&&lift<.08;
 paddleWater(bladeX,bladeY,p,side);
 c.save();c.translate(handX,handY);c.rotate(Math.atan2(bladeY-handY,bladeX-handX));
 let dist=Math.hypot(bladeX-handX,bladeY-handY);
 streak(-6,0,dist,0,'#351e13',6.9);streak(-6,-1,dist,-1,'#da8b42',4.4);streak(-5,-2.6,dist,-2.6,'#ffe0a4',1);
 c.translate(dist,0);let paddle=new Path2D('M-28 -2 Q-11 -6 2 -10 L17 -7 Q21 0 17 7 L2 10 Q-10 6 -28 2Z');c.fillStyle='#b16b32';c.fill(paddle);c.lineWidth=1.55;c.strokeStyle='#4c2618';c.stroke(paddle);streak(-22,0,17,-6,'#f7b663',2);streak(-14,.5,16,2,'#714022',2.1);
 if(caught){c.globalAlpha=.53;c.fillStyle='#144d55';c.fill(paddle)}
 c.restore();
 if(caught)ring(bladeX,bladeY,17,3,'#ffedbdcb',1.8,0,PI);
 oval(0,7,32,16,'#2014148a');
 const vx=bladeX-handX,vy=bladeY-handY;
 function joint(x,y,X,Y,width,colors){
  let d=Math.hypot(X-x,Y-y);
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
  let g=c.createLinearGradient(0,-width,0,width);colors.forEach((col,k)=>g.addColorStop(k/(colors.length-1),col));
  c.beginPath();c.moveTo(0,-width);c.quadraticCurveTo(d*.36,-width*1.1,d,-width*.67);c.quadraticCurveTo(d+width,0,d,width*.67);
  c.quadraticCurveTo(d*.37,width*1.13,0,width);c.quadraticCurveTo(-width*1.23,0,0,-width);c.fillStyle=g;c.fill();c.restore()
 }
 for(let k of [-1,1]){
  const grip=k>0?.395:0,x=handX+vx*grip,y=handY+vy*grip;
  const X=k*(32+4*p)+(k>0?5:0),Y=k>0?-23+14*stroke:-46-8*stroke;
  joint(k*17,-41,X,Y,9,['#14282e','#485c63','#768583','#33464a','#152d34']);
  joint(X,Y,x,y,5.7,['#4d251b','#985436','#be7952','#a86745','#622e1c']);
  oval(x,y,4.4,5,'#964a2d');
  for(let j=0;j<4;j++)streak(x-2,y-2+j*1.3,x+2,y-3+j*1.33,'#ca8966',.93)
 }
 c.save();c.translate(tilt*5,4);c.rotate(side*(.041+.107*p)+tilt*.13);
 const height=92+3*stroke-5*pitchUp-bounce*9;
 c.drawImage(art.farmer,-height*.346+3*stroke,-height*.92,height*.692,height);
 c.restore();
 }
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
 buildCraft();banks();buildScenery();
 art.fish=tint(art.fish,null,240);art.mashoof=tint(art.mashoof,null,302);art.farmer=tint(art.farmer,null,280);
 buildFleet();hullRelief();
 art.hit=tint(art.mashoof,'#ffa78d',270)
}

function carp(x,y,w,dir,seed){
 const phase=clock*4.3+seed,jump=max(0,sin(phase))**6;
 const delta=w*(.045+.048*jump);
 c.save();c.translate(x,y);c.scale(dir,1);
 oval(0,0,.48*w,.09*w,'#07263072');
 c.save();c.globalAlpha*=.29;c.scale(1,-.31);
 c.drawImage(art.fish,-w/2,-w*.3,w,w*.5);c.restore();
 c.save();c.beginPath();c.rect(-w,-w,2*w,w+.034*w);c.clip();
 c.translate(0,-delta);c.rotate(-.073-.08*cos(phase));
 const tail=.067*sin(phase*2.2)*w,tw=.27*w;
 c.drawImage(art.fish,0,0,65,art.fish.height,-.5*w,-.25*w+tail,tw,.5*w);
 c.drawImage(art.fish,64,0,art.fish.width-64,art.fish.height,-.234*w,-.25*w,.734*w,.5*w);
 c.restore();
 waterMark(0,0,w*.72,'#fff9d7',.68);
 ring(0,0,w*.47,w*.06,'#fff9dbd1',max(.68,w*.017),.06,2.97);
 for(let k=1;k<=5;k++){
  let t=(clock*1.6+seed+rand(k))%1;
  oval(-w*(.28+rand(k+31)*.34)*t,-w*(.051+rand(k+52)*.16)*sin(PI*t),.019*w,.027*w,'#fffde3bc')
 }
 let twinkle=max(0,cos(phase*1.3))**8;
 if(twinkle>.01){
  let d=.128*w*twinkle;
  streak(w*.26-d,-delta-w*.09,w*.26+d,-delta-w*.09,'#fffedc',1.3);
  streak(w*.26,-delta-w*.09-d*1.4,w*.26,-delta-w*.09+d*1.4,'#fffedc',1.3)
 }
 c.restore()
}
// The attack is tied to the same distance as the school of fish.
// In local coordinates the jinn is on the left and reaches to the right.
function limb(x,y,X,Y,r,R,shadow){
 const len=Math.hypot(X-x,Y-y);
 c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
 const g=c.createLinearGradient(0,-r,0,r);
 for(let [a,k] of [[0,'#739f98'],[.09,'#315155'],[.27,'#1b3035'],[.61,'#0d1e22'],[.87,'#0e1617'],[1,'#3e6465']])g.addColorStop(a,k);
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
  ring(len,0,R*.91,R*.86,'#99d7d98c',R*.112,3.72,5.41);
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
  const length=[25,33,37,31,18][i];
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
 if(!e||!mode||meters>=firstLight||state==='menu'||state==='help')return;
 const t=1-(e.at-meters)/strikeLead;
 if(t<0||(!e.final&&t>1.34))return;
 // The final reach recoils and sinks before the daylight checkpoint.
 const rise=smooth(.036,.39,t);
 const withdraw=e.final?smooth(e.at+3,firstLight,meters):smooth(1.027,1.33,t);
 const strike=smooth(.802,.998,t)*(1-smooth(1.009,1.27,t));
 const windup=sin(PI*clamp((t-.27)/.57));
 const size=.86*min(pitch*2.07,H*.545,W*.66);
 const moving=rise*(1-withdraw);
 c.save();c.translate(W*.5,0);c.scale(-e.side,1);
 if(t<1.24)strikeWater(e,t);
 if(moving<.001){c.restore();return}
 const reachX=-min(W*.29,pitch*1.035);
 const x=reachX+size*(.052*strike-.032*windup-.091*(1-moving));
 const water=heroY+size*.103;
 const y=water-size*(.532-.099*strike)+size*(.015*sin(clock*4.2)+.92*(1-moving));
 c.globalAlpha=moving;
 shine(x,water-size*.29,size*.61,'#030d16c9');
 shine(x+size*.083,y-size*.24,size*.53,'#60a5b899');
 for(let i=0;i<3;i++){
  const q=(i/3+t*1.6)%1;
  c.globalAlpha=(1-q)*moving*.62;
  ring(x,water,size*(.24+.43*q),size*(.049+.119*q),'#9cdde2',max(.7,1.5*scale),0,PI)
 }
 c.globalAlpha=smooth(0,.44,moving);
 c.save();c.beginPath();c.rect(-W*.5,0,W,water);c.clip();
 // Both shoulders follow the torso. The far hand braces on the water.
 const sx=x+size*.272,sy=y+size*.132;
 const farX=x+size*(.364+.055*sin(clock*2.31)),farY=y+size*(.439-.06*windup);
 limb(sx,sy,farX+.025*size,farY,size*.091,size*.064);
 limb(farX+.025*size,farY,farX-.041*size,farY+.041*size,size*.061,size*.04);
 c.save();c.translate(farX-.051*size,farY+.042*size);c.rotate(1.17);
 talons(0,0,size/341,.18);c.restore();
 c.drawImage(art.mass,x-size*.45,y-size*.14,size*.9,size*.717);
 const faceX=x+size*(.024+.076*strike+.008*sin(clock*4.2));
 const faceY=y+size*(-.112+.05*strike-.033*windup+.008*cos(clock*3.1));
 ghoulFace(faceX,faceY,size*(.847+.068*strike),t,strike,moving);
 // A bent elbow opens into the sweep. The wrist stays below the jaw.
 const shoulderX=x-size*.283,shoulderY=y+size*.137;
 const wristX=lerp(x-size*(.109+.066*windup),.382*pitch-.253*size,strike);
 const wristY=lerp(y+size*(.478-.105*windup),heroY-boatSize*.14,strike);
 const elbowX=lerp(x-size*(.31+.059*windup),.5*(shoulderX+wristX),strike);
 const elbowY=lerp(y+size*.423,heroY+size*.065,strike);
 limb(shoulderX,shoulderY,elbowX,elbowY,size*.092,size*.052);
 limb(elbowX,elbowY,wristX,wristY,size*.067,size*.034);
 c.save();c.translate(wristX,wristY);c.rotate(.28*windup-.096*strike);
 talons(0,0,size/286,.17*windup+.79*strike);c.restore();
 c.restore();
 const foamX=x+.07*size;
 c.globalAlpha=moving*.54;
 for(let j=0;j<28;j++){
  let p=j/28,dx=.07*sin(31*p+clock*3);
  c.globalAlpha=(1-p)*moving*.53;
  oval(foamX+size*dx,water+size*.197*p,size*(.49-.21*p),size*.011,'#0a2422')
 }
 c.globalAlpha=moving;
 shine(foamX,water,size*.56,'#08232ada',.18);
 for(let i=0;i<36;i++){
  const u=(rand(18+i)+t*2.16)%1;
  const s=rand(i+7)-.5;
  const X=x+size*(s*(.68+.6*u)),Y=water-size*(sin(u*PI)*(.018+.082*rand(i+16))-.04*u);
  c.globalAlpha=moving*(1-u)*.76;
  streak(X,Y,X+s*.018*size,Y-.042*size*sin(4*u),i%4?'#6ba9ae':'#c2ebef',size*.006)
 }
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
  if(f.type==='pass'){
   const k=f.value;
   for(let j=0;j<3;j++){
    const px=x+(j-1)*scale*19;
    oval(px,y-(.24+t*.14)*boatSize,scale*5.3,scale*5.3,j<k?'#ffe8a5':'#13303c');
    ring(px,y-(.24+t*.14)*boatSize,scale*5.4,scale*5.4,'#fff0b3',scale)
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
 const a=art.clumps[round(seed)%4][0];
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
 if(highDetail)return;
 const {side,wave,sway,drift}=buffaloPose(e,d);
 c.save();c.translate(x+w*drift,y);c.scale(side*w/100,w/100);
 function animal(){
  c.drawImage(art.buffalo,-50,-43.83+.74*wave,100,56.93);
  c.save();c.translate(17+1.9*sway,-1.2-1.39*wave);c.rotate(.031*sway);
  c.drawImage(art.bullHead,-37.63,-47.1,75.3,56.4);c.restore()
 }
 oval(-6,1,48.5,7,'#0c241e94');
 c.save();c.beginPath();c.rect(-60,0,120,25);c.clip();c.scale(1,-.47);c.globalAlpha*=.36;animal();c.restore();
 c.save();c.beginPath();c.rect(-60,-60,120,60.6);c.clip();animal();c.restore();
 waterMark(-4,0,68,'#f9fffe',.47);
 for(let i=0;i<39;i++){
  const u=(rand(i+55)+clock*.59)%1;
  oval(41-92*u,.92+wave*.9+sin(i)*2.66,.7+rand(i)*3.62,.34+.38*rand(i+8),i%3?'#d5f5f8b3':'#11303789')
 }
 for(let j=0;j<3;j++){
  const u=(clock*.87+j/3)%1;
  ring(20,0,9+u*14,1.5+u*3,'rgba(236,250,240,'+(.79*(1-u))+')',.98,.12,2.98)
 }
 ring(-4,0,45,4,'#e9ffe6ac',.78,.07,2.9);c.restore()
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
 const bob=1.3*sin(clock*3.5+seed);
 const top=lamp?-51:-22;
 oval(0,0,24,5,'#0b303478');
 if(lamp){
  // Brass post and cork float keep the jumping target physically anchored.
  streak(0,3,0,top+12+bob,'#4a2d1a',5.2);
  streak(-1,3,-1,top+12+bob,'#ebc884',1.36);
  oval(0,-1,19,5,'#3d2e22');oval(0,-2.9,17,4.8,'#c58336');
  for(let k of [-1,1]){
   streak(k*10,-13+bob,0,-20+bob,'#06383b',4.2);
   streak(k*10,-14+bob,0,-21+bob,'#affeef',2.4)
  }
 }
 ring(0,1,24,4,'#f5fff4b0',1.35,.04,2.78);
 c.translate(0,top+bob);shine(0,0,36,lamp?'#56ffec9c':'#ffb31597');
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
// The front seat lies one projected bow length ahead of the rower.
// Objects, their reflections and the banks now use the same water plane.
function projectWater(e,d){
 const bowY=heroY-.287*boatSize;
 const nearZ=field*waterline/max(1,bowY-horiz);
 const depth=max(nearZ*.35,nearZ+d*courseToWorld);
 const k=nearZ/depth;
 const y=horiz+field*waterline/depth;
 const s=k*min(1,(bowY-horiz)/(.704*pitch));
 let x=W*.5+e.lane*pitch*k;
 if((e.type==='fish'||e.type==='gold')&&reach()>.55&&abs(e.lane-player)<reach()&&d>0)
   x=lerp(x,W*.5+player*pitch*k,1-smooth(0,12,d));
 const alpha=(1-smooth(sight-9,sight,d))*smooth(.27,.78,cinema)*(1-smooth(H,H+.14*H,y));
 return {x,y,s,depth,alpha}
}
function paint(){
 landscape();lilies();jet();if(!highDetail)riverTrail();
 if(state==='menu'||state==='help'||state==='shop'){
  const off=min(W*.3,pitch*(slim?.85:1.01));
  carp(W*.5-off,heroY+boatSize*.028,min(W*.144,boatSize*.26),1,5);
  carp(W*.5+off,heroY-boatSize*.146,min(W*.12,boatSize*.213),-1,4);
  carp(W*.5-off*.69,heroY+boatSize*.235,min(W*.098,boatSize*.151),1,1)
 }else{
  let visible=firstUnresolved;
  while(visible<course.length&&course[visible].at-meters<=sight)visible++;
  let first=firstUnresolved;
  while(first>0&&course[first-1].at>=meters-13)first--;
  c.save();c.beginPath();c.rect(0,horiz+1,W,H-horiz-1);c.clip();
  for(let i=visible-1;i>=first;i--){
   const e=course[i],d=e.at-meters;
   if(e.type==='ambush'||e.taken||d>sight||d< -13)continue;
   if(d<0&&e.done&&abs(e.lane-player)<.55)continue;
   const {x,y,s,alpha}=projectWater(e,d);
   if(alpha<=.001||s<.045)continue;
   c.globalAlpha=alpha;
   if(e.type==='lamp'||e.type==='gold')prize(x,y,min(pitch*.45,boatSize*.34)*s,e.type==='lamp',e.at);
   else if(e.type==='buffalo')swimming(x,y,min(pitch*.96,boatSize*.87)*s,e,d);
   else if(e.type==='wall')reedWall(x,y,pitch*s*1.04,e.at);
   else if(e.type==='bundle')bundle(x,y,min(pitch*.91,boatSize*.57)*s,e.at);
   else if(e.type==='fish')carp(x,y,min(pitch*.43,boatSize*.25)*s,-e.lane||1,e.at*.34);
   else obstacle(x,y,min(pitch*.856,boatSize*.59)*s,e.type==='net',e.at)
  }
  c.restore();
 }
 pursuer();wideNet();
 if(highDetail)boatExtras();else boat(W*.5+player*pitch,lerp(heroY,horiz,.28*hero),boatSize*(1-hero*.28),1);effects();tempest();
 foreground();
 c.globalAlpha=1
}

// A pair of directional relief masks for the gunwales. Use the original
// painted seams as height, with long wood fibres following each curved side.
function hullRelief(){
 const w=art.mashoof.width,h=art.mashoof.height,source=art.mashoof.getContext('2d');
 let image;
 try{image=source.getImageData(0,0,w,h).data}catch{return}
 const map=new Float32Array(w*h);
 for(let y=0;y<h;y++){
  const u=y/h*2-1,span=max(.08,1-u*u);
  for(let x=0;x<w;x++){
   const i=y*w+x,p=i*4;
   const s=(x-w*.5)/span;
   const grain=.036*sin(s*.9+.37*cos(s*.1+y*.031))+.017*sin(s*2.1+5*u);
   map[i]=image[p+3]/255*((image[p]+image[p+1]*2+image[p+2])/1020+grain)
  }
 }
 art.relief=[-1,1].map(side=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d'),out=context.createImageData(w,h),rgba=out.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,p=i*4;
   if(image[p+3]<8)continue;
   const slope=side*(map[i-1]-map[i+1])+.54*(map[i+w]-map[i-w]);
   const rim=max(0,side*(x/w-.5)*1.9);
   const wet=clamp(rim+.27*sin(.073*y+4*map[i])+.32);
   const a=clamp(1.5*slope+.06*rim)*wet;
   rgba[p]=255;rgba[p+1]=213;rgba[p+2]=126;rgba[p+3]=a*image[p+3]
  }
  context.putImageData(out,0,0);return canvas
 })
}
function grazeHull(){
 if(!art.relief||simpleMode)return;
 const face=clamp((sunX-W*.5)/W+.5-.27*tilt+.1*sin(.8*clock));
 c.save();c.globalCompositeOperation='lighter';
 for(let k=0;k<2;k++){
  c.globalAlpha=(k?face:1-face)*(.22+.11*light.energy);
  c.drawImage(art.relief[k],-52,-150,104,300)
 }
 c.restore()
}
