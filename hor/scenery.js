'use strict';
const beacon=['#ffb14a','#52f5dc','#ff8051','#ffd65b','#61dbff','#f57a76'];
function buildScenery(){
 art.palm=sheet(512,720,(g,p,l,e,b)=>{
  p('M235 720Q301 362 242 245L269 229Q328 509 290 720Z',b(246,500,300,480,'#132025','#443322','#1b201c'));
  for(let k=0;k<43;k++){
   let y=708-k*10.6,x=262+29*sin((y-240)/453*PI),r=21-k*.22;
   p('M'+(x-r)+' '+y+'l'+r+' 9 '+r+' -17 -4 12 -19 12Z',k%2?'#101c20':'#59412a')
  }
  for(let i=0;i<32;i++){
   let s=i%2?1:-1,q=i/32,r=113+rand(i)*113,h=(q-.46)*326;
   const pt=t=>[255+s*r*t*(1-.47*abs(h/170)),243-164*sin(t*2.8)*(.48+rand(i+55)*.52)+t*h];
   const color=['#314b33','#244236','#182e27','#527040'][i%4];
   for(let j=0;j<37;j++){
    let t=j/37,[x,y]=pt(t),[X,Y]=pt(t+.03);l(x,y,X,Y,color,4-3*t);
    for(let a of [-1,1]){
     const len=(.21+sin(PI*t))*(29+rand(j+i*31)*29);
     p('M'+x+' '+y+'q'+s*len*.25+' '+len*a*.26+' '+s*len*.66+' '+len*(a*.6+.4)+'Q'+X+' '+Y+' '+(x-s*3)+' '+y,color)
    }
   }
  }
  for(let j=0;j<7;j++)e(255+sin(j*3)*30,253+rand(j)*28,5,17,'#613f23',sin(j)*.3)
 });
 // Four skies share cloud contours, so the light can change without a cut.
 art.skies=[
  ['#156aab','#4fa8d9','#acdce8','#ffdf9e'],
  ['#3c276a','#a24665','#ff7139','#ffd687'],
  ['#060e27','#0d1b3c','#163557','#3c6980'],
  ['#223271','#656399','#f38769','#ffdb90']
 ].map((tones,j)=>sheet(1536,512,(g,p,l,e,b)=>{
  g.fillStyle=b(0,0,0,512,...tones);g.fillRect(0,0,1536,512);
 }));
 const frames=art.skies.map(im=>im.getContext('2d').getImageData(0,0,1536,512));
 const vals=Float32Array.from({length:65536},(_,i)=>rand(i+4));
 function sample(x,y){
  let X=x|0,Y=y|0,i=X+Y*256,a=smooth(0,1,x-X),b=smooth(0,1,y-Y);
  return lerp(lerp(vals[i&65535],vals[(i+1)&65535],a),lerp(vals[(i+256)&65535],vals[(i+257)&65535],a),b)
 }
 const cloud=[[233,237,239],[98,56,83],[58,91,130],[91,98,133]];
 for(let y=0;y<512;y++)for(let x=0;x<1536;x++){
  let value=0,k=4*(x+y*1536),z=y/512;
  for(let f=1;f<=64;f*=2)value+=sample(x*f/179,(y*.011+y*y*.00003)*f)/Math.pow(f,.8);
  let w=smooth(1.02,1.57,value)*(.48+.36*z),edge=smooth(1.12,1.39,value)-smooth(1.45,1.78,value);
  for(let a=0;a<4;a++){
   const pix=frames[a].data;
   for(let j=0;j<3;j++)pix[k+j]=lerp(pix[k+j],cloud[a][j],w*(a===2?.42:1))
      +edge*(a===0?27:a===2?6:(3-j)*14*z)
  }
 }
 for(let n=0;n<4;n++){
  const g=art.skies[n].getContext('2d');g.putImageData(frames[n],0,0);
  if(n===2){
   for(let i=0;i<1390;i++){
    let x=rand(i*24)*1536,y=rand(i+132)*440,r=.35+rand(i+34)**6*1.75;
    g.globalAlpha=(.29+.65*rand(i+789))*(1-y/588);
    g.fillStyle=i%4?'#dcf4ff':'#ffdeb2';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    if(r>1.7){g.fillRect(x-4,y-.44,8,.88);g.fillRect(x-.44,y-4,.88,8)}
   }
   // Low earthen tell with eroded terraces, a veil of mist at the waterline.
   g.globalAlpha=.89;g.beginPath();g.moveTo(470,512);
   for(let x=470;x<1070;x++){
    let u=x-768,profile=87*Math.exp(-((u/127)**2))+17*Math.exp(-(((u+125)/78)**2));
    let h=profile*(.97+.042*cos(x*.083))+.74*sin(x*.5)+rand(x+489)*3;
    g.lineTo(x,512-h)
   }
   g.lineTo(1070,512);g.fillStyle='#10243a';g.fill();
   let mist=g.createLinearGradient(0,460,0,512);mist.addColorStop(0,'#82d9ea00');mist.addColorStop(1,'#80cee487');
   g.fillStyle=mist;g.fillRect(400,460,800,52)
  }
  for(let j=0;j<3;j++){
   g.globalAlpha=.42+.23*j;
   g.fillStyle=['#456454','#703840','#071b2c','#493d54'][n];
   for(let i=0;i<1150;i++){
    let x=i*1.35,h=3+rand(i*13+j)*7+(21-6*j)*(.86+.46*sin(x*.021+j)+.37*sin(x*.054)+.29*cos(x*.17))*(.35+.65*min(1,abs(x-768)/230));
    g.fillRect(x,512-h,1.8,h);
    if(n!==2&&rand(i+j*197)>.995){let a=13+rand(i+20)*31;g.drawImage(art.palm,x-a*.37,516-a-h*.28,a*.74,a)}
   }
  }
  g.globalAlpha=1
 }
 art.sky=art.skies[0];
 art.moon=sheet(320,320,(g,p,l,e,b)=>{
  const halo=g.createRadialGradient(160,160,12,160,160,159);
  for(let [r,col] of [[0,'#b2e8ffbf'],[.29,'#76bcff49'],[1,'#6aa2eb00']])halo.addColorStop(r,col);
  e(160,160,159,159,halo);e(160,160,28,28,b(150,135,173,189,'#ffffff','#d4f6ff','#89bfdb'));
  for(let i=0;i<57;i++){
   const a=rand(i+1)*TAU,d=21*rand(i+912);
   e(160+cos(a)*d,160+sin(a)*d,1+rand(i)*5,1+rand(i+44)*4,'#517ba531')
  }
 });
 buildGrass();terrainTiles();
 art.sun=sheet(384,384,(g,p,l,e)=>{
  const glow=g.createRadialGradient(192,192,0,192,192,192);
  for(let [i,k] of [[0,'#fffdf3'],[.086,'#fffdf4ed'],[.1,'#fff4c8a7'],[.35,'#fff7c347'],[1,'#fff9f500']])glow.addColorStop(i,k);
  e(192,192,192,192,glow)
 });
 art.glints=beacon.map(col=>sheet(128,128,(g,p,l,e)=>{
  let k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'#fff6c8');k.addColorStop(.08,col+'de');k.addColorStop(.39,col+'50');k.addColorStop(1,col+'00');e(64,64,64,64,k)
 }));
 art.hut=sheet(648,480,(g,p,l,e,b)=>{
  const body='M34 429Q42 117 308 41Q567 102 593 425Z';
  p(body,b(310,69,310,421,'#bc8246','#78502e','#2f2421','#986338'),'#171822',8);g.save();g.clip(new Path2D(body));
  for(let i=0;i<202;i++)l(i*3.1,30,i*3.1-3,430,i%2?'#fac46d66':'#301a1399',1+rand(i)*2);
  for(let i=0;i<29;i++)l(0,25+i*14,626,25+i*14,'#221d1d77',3);
  for(let j=0;j<6;j++){
   g.save();g.translate(310,428);g.scale(1-j*.05,1-j*.053);g.translate(-310,-428);p(body,null,'#2b1a18',14);p(body,null,j%2?'#cb8a46':'#926236',8);g.restore()
  }
  for(let i of [-1,0,1]){
   let x=310+129*i,y=i?295:218,w=i?86:119,h=i?81:201;
   g.fillStyle='#29191a';g.fillRect(x-w*.5-8,y-10,w+16,h+19);
   g.fillStyle=b(x,y,x,y+h,'#131c1d','#352d23','#755334','#9d7148');g.fillRect(x-w*.5,y,w,h);
   for(let q=1;q<6;q++)l(x-w*.5+w*q/6,y,x-w*.5+w*q/6,y+h,'#261c11',4);
   for(let q=1;q<4;q++)l(x-w*.5,y+h*q/4,x+w*.5,y+h*q/4,'#342512',5);
  }
  g.restore();for(let x of [24,96,217,422,559,604])l(x,383,x,480,'#231c1f',16);
  for(let i=0;i<5;i++)l(0,420+i*7,642,420+i*7,i%2?'#312020':'#9a6745',8);
 });
 art.river=document.createElement("canvas");
}
// All plants share a single atlas. Its irregular islands, seed heads, branches
// and ribbons are generated only once. The two renderers use the same feet.
function buildGrass(){
 art.grass=sheet(2048,768,(g,path,line,oval,band)=>{
  for(let n=0;n<8;n++){
   g.save();g.translate((n%4)*512,(n>>2)*384);
   g.beginPath();g.rect(4,4,504,377);g.clip();
   if(n===7)g.drawImage(art.palm,116,3,277,375);
   if(n===4){
    // A flooded willow snag with broken, thinning branch tips.
    function split(x,y,angle,len,r,depth,k){
     for(let j=0;j<4;j++){
      angle+=.32*(rand(k+j)-.49);
      const X=x+len*.25*sin(angle),Y=y-len*.25*cos(angle);
      line(x,y,X,Y,'#18252a',r);line(x-r*.27,y,X-r*.27,Y,'#756346',r*.23);
      if(j===2&&depth>0)split(X,Y,angle+(k%2?-.74:.75),len*(.43+.37*rand(k+21)),r*.49,depth-1,k*7+3);
      x=X;y=Y;r*=.92
     }
     if(depth>0)split(x,y,angle+(rand(k+1)-.5)*1.46,len*.72,r*.7,depth-1,k*3+8)
    }
    g.lineCap='round';split(271,377,-.38,125,27,5,25);split(243,301,.62,106,16,5,19);
    split(258,358,-.94,104,14,4,37);
   }
   const colors=[
    ['#243b24','#516e2e','#8da543','#d6d966'],
    ['#142d20','#366031','#698632','#c5b950'],
    ['#523920','#8c632b','#c39243','#fae396'],
    ['#1b442c','#487836','#95b640','#d4e579'],
    ['#283529','#425442','#726f44','#a18b50'],
    ['#193c32','#295b2d','#638d2f','#b4c75b'],
    ['#363c22','#7b7c37','#abb045','#e8d880'],
    ['#1d3525','#446020','#8f8d39','#e3db73']
   ][n];
   const gold=n===2,low=n===4||n===7;
   for(let i=0;i<76;i++){
    const x=53+400*rand(i+n*114);
    oval(x,369-rand(i+11)*5,12+rand(i)*19,3+rand(i+17)*6,i%3?'#1c3025':'#59452c')
   }
   for(let j=0;j<3;j++)for(let i=0;i<156;i++){
    const k=i+200*j+741*n,v=rand(k+641),x=49+412*v;
    const clump=.65+.18*sin(v*17+n*23)+.13*sin(v*42)+.08*cos(v*68);
    const shape=.38+.62*sin(PI*v);
    const y=359+5*j+rand(k+772)*7;
    const h=(low?64:360)*clump*shape*(.5+.58*rand(k+814))*(1-.28*j);
    let wind=(v-.5)*74+sin(k)*18+(n===6?-.24:-.036)*h;
    let top=x+wind,Y=y-h;
    const color=rand(k+61)>.36?colors[j]:colors[j+1];
    const w=(1.8+rand(k+310)*4.6)*(n===5?2:1);
    g.beginPath();g.moveTo(x-w*.55,y);g.quadraticCurveTo(x-w,y-h*.68,top,Y);
    g.quadraticCurveTo(x+w,y-h*.67,x+w*.63,y);g.fillStyle=color;g.fill();
    if(low)continue;
    if(i%3===0||n===5){
     for(let s of [-1,1]){
      let d=s*(19+rand(k*s+23)*44),ty=y-h*(.22+.42*rand(k*s+9)),cx=x+wind*.23;
      g.beginPath();g.moveTo(cx,ty+h*.27);g.quadraticCurveTo(cx+d*.19,ty-h*.12,cx+d,ty);
      g.quadraticCurveTo(cx+d*.27,ty+(n===5?15:2),cx,ty+h*.30);g.fillStyle=i%2?color:colors[j+1];g.fill()
     }
    }
    if(j===0&&i%(n===1||gold?3:8)===0&&h>88){
     const d=wind*.16;line(top,Y,top+d,Y-22,colors[2],1.8);
     if(n===1||n===6){
      oval(top+d,Y-21,3.58,15,'#573217',wind*.003);oval(top+d-1.6,Y-23,.98,11,'#bda161',wind*.003)
     }else{
      for(let r=0;r<11;r++){
       const dx=sin(k+r)*(.5+r*.5);
       oval(top+d+dx,Y-16-r*1.8,1.5,4+rand(r)*4,r%3?'#ecdb9d':'#ad915f',dx*.1)
      }
     }
    }
    if(n===3&&i%4===0&&j===1)oval(top,Y,3,5,i%3?'#e4b3e0':'#fff3aa',-.1)
   }
   g.restore()
  }
 });
 // Keep only the atlas for the GPU. Generate smaller, separate tiles
 // on demand for the low-power renderer to avoid repeated large copies.
 art.grassTiles=[[],[]];
 art.skyStrip=sheet(224,112,()=>{});
}
const patches=[];
function layoutBanks(){
 let count=0;
 const add=(s,z,x,w,h,n,k,face=1)=>{
  if(h<.05||z<2.2||z>101||x-w*.54>z*.51*W/field+.2*h)return;
  const item=patches[count]||(patches[count]={});count++;
  const sway=n===4||n===7?0:light.breeze*(.024*sin(k+clock*1.91)+.014*cos(clock*3.12+k*.8)+.039*storm);
  Object.assign(item,{x:s*x,z,w,h,n,face,sway,alpha:1-smooth(60,101,z)})
 };
 const front=Math.floor(journey/4.95);
 const {night,narrowing,reedGold,arrival}=light;
 for(let s of [-1,1])for(let j=0;j<22;j++){
  const i=front+j,k=i*39+s*319,seed=rand(k);
  const z=i*4.95-journey+rand(k+77)*3.4;
  const curve=.54*sin(i*.51+s*4)+.37*sin(i*.91+s);
  const inlet=1.12+curve+1.42*rand(k+213);
  const edge=channelWidth*(.81+.038*sin(i*.79))+
   inlet*(1-.83*narrowing-.57*night)+.6*reedGold+.57*storm;
  const w=5.2+3.54*seed+.56*narrowing;
  const tall=1.44+rand(k+9)*1.76+narrowing*2.75+.98*night+.44*arrival;
  // Outer beds merge into an undulating shore. Tussocks and
  // individual islands taper towards the safe, open navigation channel.
  const dir=rand(k+78)<.5?1:-1;
  if(seed>.23&&z<76){
   const span=4.8+2.44*seed;
   add(s,z-1.38,max(.828*channelWidth+.463*span,edge+.156*span),span,
     (.78+.29*seed+.28*reedGold+.22*arrival)*(1-.29*storm),8+Math.floor(6*rand(k+57)),k,dir)
  }
  add(s,z+2.3,edge+6,10.4,tall*1.28+.58,seed>.51?1:0,k,dir);
  add(s,z,edge+.41*w,w,tall,seed>.59?0:seed>.24?1:6,k+19,-dir);
  add(s,z-.92,edge+1.26,4.27+rand(k+22),.74+rand(k+8)*1.35+.65*narrowing,i%2?3:5,k+7,dir);
  add(s,z-1.64,edge+2.14,w*.89,(.4+rand(k+67)*.8)*(3.57*reedGold+2.8*storm),reedGold>.0?2:6,k+13,dir);
  if(seed>.39)add(s,z+1.1,edge+2.48,5.12,(4.33+seed)*mound,4,k,dir);
  if(seed>.82)add(s,z+2.81,edge+5.67,8.45,(5.38+seed*2.1)*(1-mound)*(1-.81*narrowing),7,k,dir);
  if(i%3!==0)add(s,z-.35,edge+.1,2.8+seed,.46+seed*.88,seed>.48?5:3,k+55,-dir)
 }
 patches.length=count;patches.sort((a,b)=>b.z-a.z)
}
function paintSky(g,w,h){
 const span=max(w*1.05,h*3),ox=.5*(w-span)-player*span*.009;
 const {day,evening,night,dawn}=light;
 // Only neighbouring skies overlap. Start with the earlier full-strength sky.
 let base=false;
 for(let [j,a] of [[0,day],[1,evening],[2,night],[3,dawn]]){
  if(a<=0)continue;
  g.globalAlpha=base?a:1;g.drawImage(art.skies[j],ox,0,span,h+1);base=true
 }
 g.globalAlpha=1;
 if(storm>.001){g.fillStyle='rgba(26,48,72,'+.49*storm+')';g.fillRect(0,0,w,h)}
 const mx=sunX*w/W,my=sunY*h/horiz,r=min(.5*h,.42*w);
 g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
 if(light.sun>.001){
  g.globalCompositeOperation='lighter';g.globalAlpha=light.sun*(.66-.46*storm);
  g.drawImage(art.sun,mx-r,my-r,2*r,2*r);
  g.globalCompositeOperation='source-over';g.globalAlpha=light.sun*(1-.85*storm);
  g.fillStyle='#fff9cd';g.beginPath();g.arc(mx,my,r*(.087+.054*evening),0,TAU);g.fill()
 }
 if(light.moon>.001){
  g.globalAlpha=light.moon*(1-.83*storm);g.drawImage(art.moon,w*.673-r*.78,h*.468-r*.78,r*1.56,r*1.56)
 }
 g.restore()
}
function skyTone(day,evening,night,dawn){
 let out=[0,0,0];
 for(let i=0;i<3;i++)out[i]=round(day[i]*light.day+evening[i]*light.evening+night[i]*light.night+dawn[i]*light.dawn);
 return 'rgb('+out.join(',')+')'
}
function paintLowlands(){
 const R=art.river,pr=min(1.55,ratio),w=round(W*pr),h=round(H*pr);
 if(R.width!==w||R.height!==h){R.width=w;R.height=h}
 const g=R.getContext('2d');g.setTransform(w/W,0,0,h/H,0,0);
 g.clearRect(0,0,W,H);paintSky(g,W,horiz);
 const {day,evening,night,dawn,dock}=light;
 const deep=skyTone([4,53,62],[45,19,51],[3,12,29],[21,31,68]);
 const water=skyTone([36,132,139],[187,75,55],[16,51,83],[89,79,134]);
 const glint=skyTone([219,249,240],[255,204,132],[121,193,213],[238,200,173]);
 c.fillStyle=water;c.fillRect(0,0,W,H);
 c.save();c.translate(0,horiz*2);c.scale(1,-1);
 const strip=art.skyStrip;
 strip.getContext('2d').drawImage(R,0,0,w,horiz*h/H,0,0,strip.width,strip.height);
 const step=simpleMode?5:2;
 for(let j=0;j<horiz;j+=step){
  let v=j/horiz,b=(3+v*18)*scale*(.8+.61*storm),dx=b*(sin(j*.76+clock*2.1)+.55*sin(j*.31-clock*1.55));
  c.globalAlpha=.74*(1-smooth(.59,1,v));
  let y=max(0,horiz-j-step+b*.37*sin(j+clock));
  c.drawImage(strip,0,y*strip.height/horiz,strip.width,step*strip.height/horiz,-b*2+dx,horiz-j-step,W+4*b,step+.52)
 }
 c.restore();
 let grad=c.createLinearGradient(0,horiz,0,H);
 grad.addColorStop(0,'#043c5900');grad.addColorStop(1,deep);
 c.fillStyle=grad;c.fillRect(0,horiz,W,H-horiz);
 const shade=night+.37*evening+.55*dawn+.06*storm;
 const island=(x,y,w,h,n,flip,bend,opacity,mirror)=>{
  let ctx=mirror?c:g;
  if(y>H+h||y<0)return;
  ctx.save();ctx.translate(x,y);
  ctx.transform(flip,0,bend,mirror?-.74:1,0,0);
  const draw=(dark,amount)=>{
   const tiles=art.grassTiles[dark];
   if(!tiles[n])tiles[n]=sheet(320,239,b=>{
    b.drawImage(art.grass,n%4*512+3,(n>>2)*384+3,506,378,0,0,320,239);
    if(dark){
     b.globalCompositeOperation='source-atop';b.fillStyle='#061734ce';b.fillRect(0,0,320,239)
    }
   });
   ctx.globalAlpha=opacity*amount;
   ctx.drawImage(tiles[n],-.5*w,-.977*h,w,h)
  };
  if(shade<.999)draw(0,1);
  if(shade>.001)draw(1,min(1,shade));
  ctx.restore()
 };
 let showDock=dock<95;
 function pier(){
  const a=field/dock,x=W*.5,y=horiz+waterline*a;
  const fade=1-smooth(55,95,dock);
  g.save();g.globalAlpha=fade;
  g.drawImage(art.hut,x-3.29*a,y-4.65*a,6.85*a,4.79*a);
  for(let i=0;i<9;i++){
   g.fillStyle=i%2?'#644227':'#9b6a39';g.fillRect(x-(1.33+i*.04)*a,y+i*.047*a,(2.66+i*.08)*a,.049*a)
  }
  g.restore();
  c.save();c.translate(x,y);
  for(let j=0;j<38;j++){
   let t=j/38;
   c.globalAlpha=.56*fade*(1-t);
   const drift=(.047+.24*t)*sin(clock*2+j*1.8);
   c.drawImage(art.hut,0,(37-j)*480/38,648,480/38,(-3.29+drift)*a,t*3*a,6.85*a,3.15*a/38+.7)
  }
  c.restore();
  showDock=false
 }
 for(let {x,z,w,h,n,face,sway,alpha} of patches){
  if(showDock&&z<dock)pier();
  const a=field/z,u=W/2+a*x,y=horiz+a*waterline;
  const opacity=alpha*(1-.81*smooth(15,101,z));
  if(n>=8){
   const tile=art.shore[n-8],size=w*a,height=h*a*1.82;
   g.save();g.translate(u,y);g.scale(face,1);g.globalAlpha=opacity;
   if(shade<.99)g.drawImage(tile.baked,-size*.5,-height*.71,size,height);
   if(shade>.01){g.globalAlpha=opacity*min(1,shade);g.drawImage(tile.dark,-size*.5,-height*.71,size,height)}
   g.restore();
   c.globalAlpha=opacity*.53;oval(u,y+height*.124,size*.38,height*.126,'#051d22');
   continue
  }
  island(u,y,w*a,h*a,n,face,sway,opacity,false);
  if(z>70||y>H||opacity<.05)continue;
  island(u,y,w*a,h*a,n,face,sway+.055*sin(clock*2.33+z),opacity*.45,true);
  c.globalAlpha=opacity*.75;oval(u,y,w*a*.37,.047*a,'#0a2929');
  if(z<33){
   c.globalAlpha=.48*opacity;
   for(let j=0;j<4;j++){
    const r=sin(4.6*j+x+clock)*.29*w;
    streak(u+a*r,y+a*(j+1)*.054,u+a*(r+.16+j*.09),y+a*(j+1)*.054,glint,max(.45,.011*a))
   }
  }
 }
 if(showDock)pier();
 for(let i=0;i<1030;i++){
  let t=(rand(i+166)+forward*.074)%1,j=t*t,x=rand(i+74)*W,y=horiz+j*(H-horiz),d=(.34+j)*scale;
  c.globalAlpha=(.34+.32*cos(i+clock*3))*(.1+.42*t);
  streak(x,y,x+(4+rand(i+27)*52)*d,y+sin(i+clock)*d,i%3?glint:'#071b22',max(.61,d*1.55))
 }
 c.globalCompositeOperation='lighter';
 for(let [x,power] of [[sunX,light.sun],[W*.673,light.moon]]){
  if(power<.01)continue;
  for(let i=0;i<117;i++){
   const v=(rand(i*32)+clock*.14)%1,X=x+pitch*(rand(i)-.5)*(.21+.78*v)+pitch*.08*cos(i*3+clock*2.9);
   c.globalAlpha=power*(1-v)*(.44+.27*cos(i+.9*clock))*(1-.86*storm);
   oval(X,horiz+v*(H-horiz)*.86,pitch*(.017+.11*rand(i+21)),.4+scale*v*1.4,glint)
  }
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(R,0,0,W,H);
}
function boostPlume(){
 if(glide<.01)return;
 c.save();c.globalAlpha=glide;c.globalCompositeOperation='lighter';
 for(let s of [-1,1]){
  for(let i=0;i<18;i++){
   const t=i/18,r=(1-t)*16,u=(11+t*24)*s,y=105+(90+13*sin(clock*37))*t;
   shine(u,y,r*1.55,'#138dfa58',1.67);oval(u+sin(i*.7+clock*20)*2,y,r*.72,r*.96,i<8?'#dffbff':'#00aaff94')
  }
 }c.restore()
}
function boatExtras(){
 let x=W*.5+player*pitch,y=lerp(heroY,horiz,.28*hero);
 c.save();c.translate(x,y);c.scale(boatSize*(1-.28*hero)/300,boatSize*(1-.28*hero)/300);
 if(shields||shieldPulse){let r=shieldPulse/.65;ring(0,-lift*110,69+39*r,153+45*r,'#85f9ffce',2.7);shine(0,-lift*110,96,'#19e0f42a',1.6)}
 if(cast){let t=sin(PI*clamp(cast/.34));streak(0,-44,-63*t,-44-83*t,'#ffd38e',4);ring(-63*t,-44-83*t,23,18,'#ffe7aa',3)}
 if(loss){c.globalAlpha=loss;shine(0,-110*lift,82,'#ff442380',2)}
 if(landing>0)ring(0,0,86-landing*100,124-landing*135,'#d6fffa',2);
 c.restore()
}

// Samples are shared by the indexed 3D shoals and by the orthographic
// low-power rendering. Their shoreline falls through Y=0 at irregular edges.
const shoreNx=37,shoreNz=23;
function terrainTiles(){
 art.shore=[];
 for(let kind=0;kind<6;kind++){
  const heights=[],colors=[],verts=[],tri=[];
  const sample=(i,j,k)=>shoreRelief[3*((i%96)+96*(j%96))+k]/255;
  for(let j=0;j<shoreNz;j++)for(let i=0;i<shoreNx;i++){
   const u=i/(shoreNx-1)-.5,v=j/(shoreNz-1)-.5;
   let x=i*2+kind*25,z=j*3+kind*18;
   let grass=sample(x,z,0),mud=sample(x,z,1),rock=sample(x,z,2);
   let wet=clamp(.45+v+.44*(mud-.55)),green=clamp(.37+.52*grass-v*1.18-.19*(kind%3));
   let crag=.23+.42*rock+.19*mud+.21*grass;
   const slope=1-4*u*u-4*v*v;
   const y=crag*slope+.33*(rock-.5)+.16*(mud-.5)+.21*(grass-.5)-.118;
   const tint=clamp(.74+rock*.33+grass*.24-.19*wet,.34,1.23);
   const tone=[lerp(79+rock*58,123,green),lerp(49+rock*51,137,green),lerp(31+rock*49,48,green)];
   colors.push(tone.map(c=>round(c*tint)));heights.push(y);
   verts.push([u,y,v]);
   if(i&&j){const k=i+j*shoreNx;tri.push(k-1,k-shoreNx,k,k-1,k-1-shoreNx,k-shoreNx)}
  }
  const baked=sheet(372,146,g=>{
   for(let j=1;j<shoreNz-1;j++)for(let i=1;i<shoreNx-1;i++){
    const k=j*shoreNx+i,u=verts[k][0],v=verts[k][2],h=heights[k];if(h<0)continue;
    const sun=clamp(.73+1.18*(heights[k-1]-heights[k+1])+.77*(heights[k+shoreNx]-heights[k-shoreNx]),.41,1.32);
    const color=colors[k].map(c=>round(c*sun*(.56+.44*smooth(0,.26,h))));
    let x=186+u*353,y=102+v*59-68*h;
    g.fillStyle='rgb('+color.join(',')+')';g.fillRect(x-5.6,y,11.35,69*h+3);
    for(let n=0;n<10;n++){
     const a=rand(k*7+n),b=rand(k*12+n);
     g.fillStyle=n%2?'#fff0bc66':'#20180d87';g.fillRect(x-5.5+10*a,y+b*6,1+a*1.4,1+b*2)
    }
   }
  });
  art.shore.push({verts,colors,tri,baked,dark:tint(baked,'#081937b8',372)})
 }
}
