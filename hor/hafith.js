'use strict';
// Independent skull, strands, jaw and shoulders share one lunge pose.
function makeHafith(){
 const W=412,H=442,mid=206;
 const field=new Float32Array(W*H),tone=new Float32Array(W*H),socket=new Float32Array(W*H);
 const gauss=(x,y,a,b)=>Math.exp(-x*x/(a*a)-y*y/(b*b));
 const noise=Float32Array.from({length:65536},(_,i)=>rand(i+785));
 function grit(x,y){
  x+=1024;y+=1024;
  let i=Math.floor(x),j=Math.floor(y),n=i+j*256,a=x-i,b=y-j;
  return lerp(lerp(noise[n&65535],noise[(n+1)&65535],a),lerp(noise[(n+256)&65535],noise[(n+257)&65535],a),b)-.5
 }
 // Sculpt the bony arch above each eye, sunken temples, deep nasal
 // recesses and overlapping ridges of the maxilla into a height field.
 for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){
  const j=X+Y*W,dx=X-mid;
  const n=grit(X*.07,Y*.07),fine=grit(X*.33,Y*.31);
  let y=Y+.021*dx+3.2*n+3*sin(X*.047),x=abs(dx+5*sin(y*.019)+2.6*n);
  const width=159-52*smooth(191,345,y)+16*gauss(y-227,0,30,1);
  const skull=1-x*x/(width*width)-((y-205)/196)**2;
  if(skull<.02)continue;
  let ey=y-175+.21*x+5*cos(x*.053),gx=x-70;
  const eye=gauss(gx,ey,50,38);
  const cheek=gauss(x-97,y-245+.29*x,39,24);
  const nose=gauss(x-14,y-259+.51*x,10,24);
  const ridge=gauss(x-61,ey+40,58,21)+.62*gauss(x-91,ey+61,46,17);
  const nasolabial=x-28-(y-248)*.85;
  const wrinkle=sin(.36*(y+16*cos(x*.053)+n*9))*.8+sin(.49*(x+.023*y*y))*.41;
  let z=78*Math.sqrt(skull)+41*ridge+32*cheek-61*eye-29*nose;
  z+=35*gauss(x,y-210,23,65)-15*gauss(x-78,y-243,30,27)+18*gauss(x,y-286,70,35);
  z+=13*gauss(x-18,y-118-x*.46,8,48)-13*gauss(x,y-99,8,63);
  z+=13*gauss(nasolabial,y-295,9,40)-9*gauss(nasolabial-10,y-293,5,35);
  z+=grit(.021*X,.021*Y)*11+n*5+fine*1.42+wrinkle+rand(j)*.47;
  const rot=gauss(x,y-352,89,44);
  field[j]=z;
  socket[j]=max(smooth(.31,.67,eye),smooth(.19,.64,nose),smooth(.32,.78,rot));
  tone[j]=clamp((.53+.45*grit(X*.043,Y*.023)+n*.37+fine*.3+.2*ridge+.18*cheek)*(1-.68*smooth(106,140,x))*(1-smooth(309,375,Y)))
 }
 const heightField=(g)=>{
  const grid=g.createImageData(W,H),data=grid.data;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const p=x+y*W,k=p*4,h=field[p];if(h===0)continue;
   let u=(field[p-1]-field[p+1])*.5,v=(field[p-W]-field[p+W])*.5;
   let d=1/Math.sqrt(1+u*u+v*v),shine=max(0,(.37*u-.51*v+.775)*d)**21;
   let light=max(0,(.56*u-.72*v+.385)*d);
   let occl=1-socket[p],mask=tone[p],rim=(1-d)**3;
   let value=mask*(.17+light*.87)*occl;
   const spec=(shine*64+rim*37)*occl*(.28+.72*mask);
   data[k]=6+value*115+spec*.82;
   data[k+1]=8+value*158+spec*.97;
   data[k+2]=9+value*164+spec;
   data[k+3]=255
  }
  g.putImageData(grid,0,0)
 };
 // Irregular curved, nested teeth. The lower row moves with the mandible.
 function teeth(g,path,line,band,lower){
  g.save();g.translate(mid,lower?11:299);
  if(lower)g.scale(1,-1);
  for(let row of [1,0])for(let i=-10;i<=10;i++){
   let n=i+11+(lower?24:0)+row*66,x=i*7.61+rand(n)*3-1.5;
   const root=x*x*(lower?.0024:.0052)+(row?8:0),w=2.8+rand(n+44)*2.64;
   const len=(17+rand(n+133)*34+max(0,abs(i)-5)*4+(abs(i)===6?32:0))*(row?.7:1);
   const u=x+8*(rand(n+665)-.5)-.091*x;
   g.save();g.translate(x,root);g.rotate((rand(n+78)-.5)*.24);
   const fill=band(-w,-1,w,.2,...(row?['#0d0f10','#756c49','#29231c']:['#191917','#706044','#d6bc83','#fff1c2','#563f24']));
   path('M'+(-w)+' -4Q-2 -9 '+w+' 0Q'+w*.58+' '+len*.5+' '+(u-x)+' '+len+'Q'+(-w*.71)+' '+len*.46+' '+(-w)+' -4',fill,'#120e0d',.73);
   if(!row)line(0,3,(u-x)*.79,len*.64,'#fffac864',1.1);
   g.restore()
  }
  g.restore()
 }
 art.beast=sheet(W,H,(g,p,l,e,b)=>{
  heightField(g);
  for(let s of [-1,1]){
   g.save();g.translate(mid,0);g.scale(s,1);
   for(let i=0;i<14;i++){
    let x=41+rand(49+i)*68,y=152+rand(i)*23;
    p('M'+x+' '+y+'q-13 28 '+(rand(i)*31-17)+' '+(32+rand(i+91)*58),null,i%3?'#060b0ae3':'#2f2819',rand(i+124)*4+.55)
   }
   p('M26 180Q42 142 115 130Q109 172 79 181Q46 194 26 180','#050807');
   p('M29 163Q61 125 119 121Q54 147 29 173','#473e304d');
   p('M30 174Q63 143 107 134',null,'#b4ad938f',1.94);
   p('M11 256Q16 226 27 229Q27 259 5 265','#090909');
   for(let j=0;j<10;j++){
    let x=18+j*8.6,y=rand(j+4)*73+24;
    p('M'+x+' '+y+'l3 8 -6 12 6 4 -7 20',null,'#20191496',.76+rand(j)*1.5)
   }
   g.restore()
  }
  // The black palate connects to the animated open throat.
  p('M115 356Q112 310 146 289Q186 265 230 274Q283 283 297 343L276 392L134 396Z','#060607');
  p('M116 347Q137 273 204 277Q278 275 297 343Q251 292 206 296Q148 294 116 347',b(137,285,137,341,'#321e18','#6c4531','#100d0c'));
  teeth(g,p,l,b,false);
  for(let k=0;k<33;k++){
   const x=142+rand(k)*132,y=281+.006*(x-mid)**2;
   l(x,y,x+2,y+rand(2*k)*19,'#2b1d1594',rand(k)*3)
  }
 });
 art.jaw=sheet(W,172,(g,p,l,e,b)=>{
  g.translate(0,75);
  p('M101 -69Q118 2 140 17Q204 40 274 14Q296 -9 307 -74Q320 28 250 76Q202 104 153 74Q94 29 101 -69',b(115,-55,273,53,'#161716','#4e5145','#1d211e','#514d3c','#070b0a'));
  teeth(g,p,l,b,true);
  for(let x=125;x<297;x+=3){
   let y=28-.004*(x-mid)**2;
   p('M'+x+' '+y+'q2 15 '+((mid-x)*.215)+' '+(16+rand(x)*35),null,x%4?'#13140ed1':'#a19d816b',.65+rand(x))
  }
  p('M118 -2Q202 60 292 -1',null,'#7b624c',3.1)
 });
 // Swept buffalo-like horns with age rings, worn ivory tips and chips.
 art.crown=sheet(722,486,(g,path,line,ellipse,band)=>{
  g.translate(361,375);
  for(let s of [-1,1]){
   g.save();g.scale(s,1);
   const point=t=>{
    let x=96+277*t-28*t*t-144*t*t*t+37*sin(PI*t);
    let y=-75-7*t-228*t*t+10*sin(4*t)+s*(4+4*t);
    let dx=277-56*t-432*t*t+37*PI*cos(PI*t);
    let dy=-7-456*t+40*cos(4*t)+s*4;
    const norm=Math.hypot(dx,dy),r=53*pow(max(0,1-t),1.08)*(1+.024*sin(121*t)+.031*cos(63*t));
    return v=>[x+v*r*dy/norm,y-v*r*dx/norm]
   };
   for(let i=0;i<84;i++){
    const t=i/84,p=point(t),q=point(t+1.23/84);
    const base=band(...p(-1),...p(1),'#0c1619','#231e18','#172124','#625747','#af9775','#324a49','#bcf1fc');
    g.beginPath();g.moveTo(...p(-1));g.lineTo(...q(-1));g.lineTo(...q(1));g.lineTo(...p(1));g.fillStyle=base;g.fill();
    if(i%2===0){
     g.beginPath();g.moveTo(...p(-1));g.quadraticCurveTo(...point(t+.038)(-.12),...q(1));
     g.lineWidth=1.3+rand(i+s)*2;g.strokeStyle=i%4?'#16121088':'#090d11d4';g.stroke()
    }
    if(i%4===0)line(...p(.65),...q(.58),'#def5f492',1.6)
   }
   for(let t of [.34]){
    const p=point(t);
    const [x,y]=p(.16),[X,Y]=p(1);
    path('M'+x+' '+y+'Q'+X+' '+(Y-8)+' '+(X-5)+' '+(Y-37)+'Q'+(X+20)+' '+(Y-13)+' '+(x+19)+' '+y,band(x,y,X+15,Y,'#302c1d','#54432c','#b7bd9c'))
   }
   g.restore()
  }
 });
 // Shape the neck, collarbones, shoulders and flank as a single skin.
 // All surface normals come from this shared relief, including the ribs.
 art.mass=sheet(640,510,(g,p,l,e,b)=>{
  const w=640,h=510,relief=new Float32Array(w*h),data=g.createImageData(w,h),rgba=data.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let X=x-320,u=abs(X),n=grit(x*.054,y*.047),j=y+n*5;
   let top=28+135*smooth(74,225,u)-26*gauss(u-208,0,58,1)+.018*Math.max(0,u-224)**2;
   let width=214+90*gauss(j-231,0,103,1)+n*7;
   if(j<=top||u>=width)continue;
   const neck=gauss(u-67,j-99,26,91);
   const shoulder=gauss(u-216,j-208,81,82);
   const chest=gauss(u-97,j-264+.11*u,81,44);
   const rib=.46+.54*cos((j+u*.48+.001*u*u)*.177);
   const collar=gauss(j+.43*u-259+15*cos(.034*u),0,11,1);
   let z=86*Math.sqrt(1-(u/width)**2)+31*neck+56*shoulder+32*chest+19*collar;
   z+=18*rib*gauss(u-121,j-352,95,85)-13*gauss(u,j-318,22,140);
   z+=16*n+2.1*grit(x*.38,y*.37)+6*cos(.194*u+.02*y)*neck;
   relief[x+w*y]=z*smooth(0,27,j-top)
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   let i=x+w*y;if(!relief[i])continue;
   const u=.5*(relief[i-1]-relief[i+1]),v=.5*(relief[i-w]-relief[i+w]);
   const norm=1/Math.hypot(u,v,1),l=clamp((.58*u-.78*v+.18)*norm),spec=pow(max(0,(.34*u-.55*v+.76)*norm),14);
   let a=(.55+.48*grit(.14*x,.098*y))*(.26+.74*l)*(.45+.55*smooth(70,254,y));
   const rim=clamp((1-norm)**2)*l;
   rgba[i*4]=7+65*a+spec*52+rim*66;rgba[i*4+1]=13+94*a+spec*83+rim*131;
   rgba[i*4+2]=14+96*a+spec*88+rim*147;rgba[i*4+3]=255
  }
  g.putImageData(data,0,0);
  for(let s of [-1,1])for(let i=0;i<63;i++){
   let x=320+s*(142+rand(i+763)*111),y=145+.002*(x-320)**2+33*rand(i+s*38)-44;
   let q=rand(i)*69+24,tip=x+14*sin(i*57)+s*17;
   p('M'+x+' '+y+' Q'+(x+s*22)+' '+(y+6)+' '+tip+' '+(y+q),null,i%3?'#0c211ec9':'#3f462eda',1+rand(i*5)*6);
   if(i%5===1)l(x,y,x+s*7,y+7,'#a1cacc9c',2)
  }
 });
 art.mane=sheet(644,747,(g,p,l,e,b)=>{
  g.translate(22,16);g.lineCap='round';
  for(let i=0;i<330;i++){
   const turn=(rand(i)-.5)*PI*1.31,a=sin(turn);
   let x=300+159*a,y=192-140*cos(turn),L=93+rand(i+42)*213;
   let start=i%5===0?9:0;
   L=min(L,671-y-42*rand(i+27));
   const bend=sin(i*2.734),end=x+a*(36+50*rand(i+20))+23*bend;
   const strand='M'+x+' '+y+'C'+(x+68*a)+' '+(y-125+start)+' '+(x+87*a)+' '+(y+149)+' '+(x+56*a+16*bend)+' '+(y+.65*L)+' Q'+(end-33*bend)+' '+(y+.81*L)+' '+end+' '+(y+L);
   p('M'+end+' '+(y+L-10)+'q'+(23*bend)+' '+(25+i%9)+' '+(17*bend)+' '+(48+i%20),null,'#161811',1.7+i%3);
   p(strand,null,['#060b0b','#16201e','#111811','#171916','#29322a'][i%5],1.5+rand(i+83)*10);
   if(i%2)p(strand,null,'#7888776b',.5+1.1*rand(i))
  }
 });
}
function ghoulFace(x,y,size,t,pose,moving){
 const phase=clock*5.7,u=sin(phase),anger=smooth(.32,.82,t)*(1-smooth(1.04,1.25,t));
 const gap=32+62*anger+31*pose+4*u;
 c.save();c.lineCap="round";c.translate(x,y);c.rotate(-.061+.036*sin(clock*2.6)+.144*pose);
 c.scale(size/670,size/670);
 c.drawImage(art.mane,-295,-213,590,670);
 c.drawImage(art.crown,-361,-375,722,486);
 // Broken strands hanging off each horn swing out as the head accelerates.
 for(let s of [-1,1])for(let i=0;i<5;i++){
  const ax=s*(222+rand(i+s*19)*31),ay=-105-rand(i)*23+s*26;
  const length=75+rand(i+17)*162,curl=24*sin(i+phase*.62)-35*pose;
  c.beginPath();c.moveTo(ax,ay);c.bezierCurveTo(ax+13*s,ay+29,ax-8*s,ay+length*.62,ax+curl,ay+length);
  c.strokeStyle=i%2?'#17291c':'#0c1513';c.lineWidth=i%2?6:3;c.stroke();
  if(i%2===0)oval(ax+curl,ay+length,2,6,'#91dbdfbb')
 }
 // Dark sides of the throat stretch between the stationary palate and chin.
 c.save();c.translate(-206,-168);
 const jaw=320+gap;
 const mouth=new Path2D('M103 286C85 398 134 '+(jaw+49)+' 206 '+(jaw+45)+'Q304 '+(jaw+4)+' 306 284Z');
 c.fillStyle='#090909';c.fill(mouth);
 for(let i=-1;i<=1;i+=2){
  c.beginPath();c.moveTo(206+i*91,298);c.quadraticCurveTo(206+i*96,339+gap*.47,206+i*72,jaw+12);
  c.lineWidth=13;c.strokeStyle='#382a21';c.stroke();
  c.lineWidth=2.3;c.strokeStyle='#8b7359';c.stroke()
 }
 c.drawImage(art.jaw,0,jaw-75,412,172);
 c.drawImage(art.beast,0,0);
 for(let j=0;j<6;j++){
  let s=j%2?1:-1,dx=206+s*(57+5*j);
  c.beginPath();c.moveTo(dx,330);
  c.quadraticCurveTo(dx+9*sin(phase+j),363+gap*.41,dx-s*6,jaw-10);
  c.lineWidth=.84+j%2*.7;c.strokeStyle='#d9e7d3a8';c.stroke()
 }
 for(let s of [-1,1]){
  let eye=206+s*68,ey=159+s*3;
  eye+=5*(1-anger)+2*pose;
  shine(eye,ey,44+18*pose,'#ff4100ad',.81);
  shine(eye,ey,26+18*anger,'#ff6b0be0',.39);
  const lid=.96-.87*pow(max(0,sin(clock*3.11)),63);
  oval(eye,ey,13.6,10.6*lid,'#f56711');oval(eye,ey,9.2,8.75*lid,'#ffef99');
  oval(eye+1,ey,2.3,8.5*lid,'#171108');oval(eye+1,ey-1,1.6,1.5*lid,'#fff');
  for(let i=0;i<29;i++){
   const startX=206+s*(126+rand(i*81)*56),startY=44+rand(i)*150;
   const length=rand(i+244)*162+89;
   c.beginPath();c.moveTo(startX,startY);
   const dx=(12+rand(i+43)*42)*s;
   c.bezierCurveTo(startX+dx,startY+74,startX+dx*.25,startY+166,startX+dx*.8+sin(i+clock*3)*13-42*pose,startY+length);
   c.lineWidth=1.1+rand(i+41)*7;c.strokeStyle=i%5?'#071719dd':'#365554e3';c.stroke()
  }
 }
 for(let j=0;j<21;j++){
  const s=j%2?1:-1,u=(rand(j+41)+clock*(.74+rand(j*62)*.61))%1;
  c.globalAlpha=moving*(1-u)*.7;
  oval(206+s*(68+rand(j+12)*98)-56*pose*u,jaw+24+u*u*186,1.45,2+u*7,'#e0fff2')
 }
 c.restore();c.restore()
}
