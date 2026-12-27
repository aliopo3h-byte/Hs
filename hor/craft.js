'use strict';
// Local drawing surfaces only. All shapes are parameterised and rendered here.
function sheet(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;
 const g=el.getContext('2d');
 function path(data,col,outline,l=1){
  const p=new Path2D(data);
  if(col){g.fillStyle=col;g.fill(p)}
  if(outline){g.strokeStyle=outline;g.lineWidth=l;g.stroke(p)}
 }
 function line(x,y,X,Y,col,l=1){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.lineWidth=l;g.stroke()}
 function egg(x,y,w,h,col,r=0){g.beginPath();g.ellipse(x,y,w,h,r,0,TAU);g.fillStyle=col;g.fill()}
 function band(x,y,X,Y,...colors){let fill=g.createLinearGradient(x,y,X,Y);colors.forEach((k,i)=>fill.addColorStop(i/(colors.length-1),k));return fill}
 draw(g,path,line,egg,band);return el
}
// Orthographic bake of the same imported mesh used on the GPU. The depth
// buffer keeps the carved ribs, benches and rising ends in the right order.
function carveHull(g){
 const w=360,h=1080,pixels=g.createImageData(w,h),rgba=pixels.data;
 const depth=new Float32Array(w*h);depth.fill(-20);
 for(let {vert,faces,kind} of canoeMesh){
  const screen=vert.map(([x,y,z])=>[180+243*x,540+z*172-y*22,y]);
  for(let j=0;j<faces.length;j+=3){
   let [x,y,d]=screen[faces[j]],[X,Y,D]=screen[faces[j+1]],[a,b,e]=screen[faces[j+2]];
   const den=(X-x)*(b-y)-(a-x)*(Y-y);
   if(abs(den)<.00001)continue;
   const slope=((D-d)*(b-y)-(e-d)*(Y-y))*243/den;
   const shade=clamp((.84+.5*slope)/Math.hypot(1,slope),.17,1);
   for(let v=max(0,Math.floor(min(y,Y,b)));v<=min(h-1,max(y,Y,b));v++){
    for(let u=max(0,Math.floor(min(x,X,a)));u<=min(w-1,max(x,X,a));u++){
     const s=((u-x)*(b-y)-(a-x)*(v-y))/den,t=((X-x)*(v-y)-(u-x)*(Y-y))/den;
     if(min(s,t,1-s-t)<-.004)continue;
     let i=u+v*w,k=i*4,height=d+(D-d)*s+(e-d)*t;
     if(height<=depth[i])continue;
     depth[i]=height;
     const grain=sin(.49*u+.69*sin(.041*v+u*.04)+.011*v);
     const fiber=(.85+.078*grain+.14*rand(i)+.063*sin(u*2.85+v*.05));
     const band=kind===0?.76+.24*clamp(.5+height):1;
     const col=[[135,77,38],[58,31,19],[209,150,88],[173,108,59],[95,57,28]][kind];
     for(let q=0;q<3;q++)rgba[k+q]=col[q]*fiber*(.29+.79*shade)*band;
     rgba[k+3]=255
    }
   }
  }
 }
 for(let y=0;y<h;y++)for(let x=3;x<w-3;x++){
  let j=y*w+x;
  if(depth[j]<-1)continue;
  let f=clamp((depth[j+3]-depth[j])*.94,-.25,.52);
  for(let k=0;k<3;k++)rgba[j*4+k]*=1-f
 }
 g.putImageData(pixels,0,0)
}
function buildCraft(){
 art.mashoof=sheet(360,1080,(g,path,line,egg,band)=>{
  carveHull(g);
  g.scale(3.6,3.6);g.translate(50,150);
  g.globalCompositeOperation='source-atop';
  for(let s of [-1,1]){
   for(let j=0;j<7;j++){
    const w=11.4-.73*j,y=(124+j*1.33)*s-3;
    line(-w,y,w,y+.65,j%2?'#875833':'#cfac72',1.31)
   }
   for(let y of [-83,-32,14,70]){
    const x=s*(37-abs(y)*.072);
    egg(x,y,1.39,1.5,'#34201d');egg(x-.35,y-.63,.8,.69,'#eeb665')
   }
  }
  for(let j=-3;j<=3;j++)line(10*j,-119,10*j,106,'#220c074f',.72);
  for(let j=0;j<20;j++)line(-24,19+1.8*j,24,19+1.8*j,['#562222','#bb6034','#602215','#1a363a','#c5844b'][j%5],1.81);
  for(let j of [-15,0,15])for(let v of [28,44]){
   g.save();g.translate(j,v);g.rotate(PI*.25);g.fillStyle='#e7b46a';g.fillRect(-5,-5,10,10);g.fillStyle='#502b21';g.fillRect(-3.7,-3.7,7.4,7.4);g.restore()
  }
  g.globalCompositeOperation='source-over';
  line(-6,-64,0,-122,'#ac794d',2.14);
  egg(-1,-79,15,15,'#281b15');
  for(let i=0;i<6;i++){
   g.beginPath();g.ellipse(-2,-80,13-1.65*i,13.6-1.67*i,.2,0,TAU);g.strokeStyle=i%2?'#aa7440':'#c09153';g.lineWidth=1.59;g.stroke()
  }
  egg(0,72,22,20,'#30170f');
  for(let i=0;i<5;i++){
   g.beginPath();g.ellipse(0,70,21-i*1.35,18-i*1.34,.03,0,TAU);g.strokeStyle=i%2?'#78401d':'#d19854';g.lineWidth=1.5;g.stroke()
  }
  for(let i=0;i<22;i++){
   let a=i*TAU/22;line(15*cos(a),70+12*sin(a),21*cos(a),70+18*sin(a),'#ecc884aa',.86)
  }
 });
 if(art.originalRower){
  art.farmer=art.originalRower;
  prepareRowerLayers()
 }else{
  art.rower=bodyParts();
  art.farmer=silhouette([art.rower],360,520,503,180,475,.47,-.14);
 }
 art.fish=sheet(300,150,(g,p,l,e,b)=>{
  const gold=b(0,12,0,142,'#ff8f21','#f05b11','#ffba31','#fff6a4','#ffa82e');
  p('M90 69Q27 16 5 22Q32 66 0 135Q35 131 90 79Z',gold,'#ffb532',3);
  p('M86 45Q154 -6 191 3L221 44M147 103Q156 150 91 135L106 105Z','#ed7b16','#ffc13e',3);
  p('M55 75Q160 -24 274 47L296 70Q187 159 55 83Z',gold,'#ffe077',3.8);
  for(let j=0;j<5;j++)for(let i=0;i<10;i++){let x=92+i*14+j%2*7,y=47+12*j;p('M'+x+' '+y+'q8 9 15 0',null,j<2?'#bb4307':'#fff7aa',2)}
  p('M234 36Q198 80 240 98',null,'#a33d0a',4);
  e(255,57,11,11,'#fdf6bc');e(256,58,7.5,8,'#130e10');e(258,55,2,2,'#fff')
 });
 art.log=sheet(340,140,(g,p,l,e,b)=>{
  p('M13 32L300 19L331 46L321 108L21 125L4 101Z',b(0,22,0,123,'#ffe2a1','#984414','#421c13','#100f18'),'#421f17',4);
  for(let j=0;j<58;j++) {const y=36+rand(j)*76,x=rand(j+64)*205;l(x+21,y,x+41+rand(j+26)*74,y-5,j%2?'#ffd99169':'#17091891',2)}
  for(let i=0;i<9;i++)e(301,66,30-i*3,44-i*4,i%2?'#5a2817':'#b46b3b');
  for(let x of [63,240]){l(x,24,x+4,119,'#8e2515',23);for(let i=0;i<4;i++)l(x-11,28+22*i,x+12,38+22*i,'#ffdd9a',8)}
 });
 art.fence=sheet(380,224,(g,p,l,e,b)=>{
  for(let x of [25,350]){
   l(x,13,x,206,'#60331b',17);l(x-4,15,x-4,200,'#f0b966',4);
   p('M'+x+' 4l-4 50 51 -28Z','#ff5728','#ffae64',2.6)
  }
  g.save();g.beginPath();g.rect(25,70,325,122);g.clip();
  for(let i=-8;i<30;i++){l(i*18,70,i*18+92,200,'#edcf9c',2.5);l(i*18+92,70,i*18,200,'#c37938',3)}
  for(let y of [78,181]){
   l(25,y,350,y,'#e34123',20);for(let j=0;j<9;j++)l(25+j*37,y+8,42+j*37,y-8,'#fff5c8',11)
  }g.restore()
 });
 art.bovine=buildBuffalo();
 art.buffalo=silhouette([art.bovine.body],664,378,210,332,291,.14);
 art.bullHead=silhouette([art.bovine.head],502,376,216,251,314,.14,.267);
 makeHafith();
 for(const which of ['reeds','sedge'])art[which]=sheet(536,286,(g,p,l,e,b)=>{
  for(let i=0;i<320;i++){
   const x=rand(i)*536,h=13+rand(i+57)*(which==='sedge'?225:155),dx=(rand(i+27)-.51)*173;
   p('M'+x+' 286q0 '+(-h*.78)+' '+dx+' '+(-h)+'q'+(-dx)+' '+h*.41+' '+(5-dx)+' '+h,b(0,286-h,0,286,['#bb9955','#759264','#557758','#a0a055'][i%4],'#162e28','#061a22'));
   if(i%13===1)e(x+dx,286-h,3,14,'#9a5725',dx/h)
  }
 })
}
