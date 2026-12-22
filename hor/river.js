'use strict';
const $=id=>document.getElementById(id),cv=$('water'),c=cv.getContext('2d',{alpha:false});
const TAU=Math.PI*2,{sin,cos,min,max,abs,round,pow,random,PI}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function numbers(n){return String(n).replace(/[0-9]/g,q=>'٠١٢٣٤٥٦٧٨٩'[q])}
function rand(n){const f=sin(n*52.11+22.26)*48600.13;return f-Math.floor(f)}
const art={},readImage=name=>new Promise((ok,no)=>{let im=new Image();im.onload=()=>{art[name]=im;ok()};im.onerror=no;im.src=name+'.webp'});
let W,H,ratio,scale,pitch,slim,shallow,pixelBudget=1460000;
function fit(){
 W=innerWidth;H=innerHeight;
 ratio=min(devicePixelRatio||1,2.25,Math.sqrt(pixelBudget/(W*H)));cv.width=round(W*ratio);cv.height=round(H*ratio);
 c.setTransform(cv.width/W,0,0,cv.height/H,0,0);
 pitch=min(W*.306,H*.386);scale=min(W/456,H/785);slim=W/H<.82;shallow=H<=630
}
fit();window.addEventListener('resize',fit);
const easeLess=matchMedia('(prefers-reduced-motion:reduce)').matches;
let state='menu',kind='trip',age=0,clock=0,night=0,mode=0,tilt=0,player=0,health=3;
let forward=0,cinema=0,loss=0,row=0,hero=0,fx=[],cueUntil=0;
let meters=0,pace=0,lap=1,catchCount=0,chain=0,boost=0,pressure=0,ghost=0,gap=0,lift=0,cast=0,glide=0;
let course=[],escapeTime=0;
const save={get(k){try{return +localStorage.getItem('maysan.'+k)||0}catch{return 0}},set(k,v){try{localStorage.setItem('maysan.'+k,v)}catch{}}};
let silent=!!save.get('mute'),audioCtx,master,air,swell,bass,lastNote=-1,lastStep=-1;
let scoreBuffer,scoreNode,scoreVolume,scoreMix=-1,scoreRate=1,scoreStart=0,scoreOffset=0,scoreReady=false;
function loadScore(){
 const ac=audioCtx;
 scoreVolume=ac.createGain();scoreVolume.gain.value=0;scoreVolume.connect(master);
 fetch('tell.mp3').then(r=>{if(!r.ok)throw Error('score');return r.arrayBuffer()})
 .then(b=>ac.decodeAudioData(b)).then(buf=>{scoreBuffer=buf;scoreReady=true})
 .catch(()=>{scoreReady=false}) // the live drum and string part also works offline
}
function stopScore(preserve=false){
 if(scoreNode){
  const now=audioCtx.currentTime;
  scoreOffset=(scoreOffset+(now-scoreStart)*scoreRate)%scoreBuffer.duration;
  scoreVolume.gain.setTargetAtTime(0,now,.025);
  scoreNode.stop(now+.14);scoreNode=null
 }
 if(!preserve)scoreOffset=0;
 scoreMix=-1
}
function mixScore(tension){
 if(!scoreReady)return;
 const ac=audioCtx,t=ac.currentTime;
 if(!scoreNode&&tension>.001){
  scoreNode=ac.createBufferSource();scoreNode.buffer=scoreBuffer;scoreNode.loop=true;
  scoreNode.connect(scoreVolume);scoreNode.start(t,scoreOffset);scoreStart=t;scoreRate=1;scoreMix=-1
 }
 if(!scoreNode)return;
 const next=round(tension*(.61+.135*pressure)*((attack&&!attack.done)?.71:1)*80)/80;
 if(next!==scoreMix){
  scoreVolume.gain.setTargetAtTime(next,t,attack ? .08 : .19);scoreMix=next
 }
 const rate=1+round((.097*storm+.057*pressure)*50)/50;
 if(rate!==scoreRate){
  scoreOffset=(scoreOffset+(t-scoreStart)*scoreRate)%scoreBuffer.duration;scoreStart=t;
  scoreNode.playbackRate.setTargetAtTime(rate,t,.36);scoreRate=rate
 }
}
// The menu and the daylight route share one looping performance and playhead.
let songBuffer,songNode,songBus,songStart=0,songOffset=0,songMix=-1,songFailed=false;
function loadSong(ac){
 fetch('mashhoof.mp3',{priority:'high'}).then(r=>{if(!r.ok)throw Error('song');return r.arrayBuffer()})
 .then(b=>ac.decodeAudioData(b)).then(buf=>{
  if(ac!==audioCtx)return;
  songBuffer=buf;syncSong()
 }).catch(()=>{songFailed=true})
}
function stopSong(preserve){
 if(songNode){
  const t=audioCtx.currentTime;
  songOffset=(songOffset+max(0,t-songStart))%songBuffer.duration;
  songBus.gain.setTargetAtTime(0,t,.018);
  songNode.stop(t+.1);songNode=null;songBus=null;songMix=-1
 }
 if(!preserve)songOffset=0
}
function syncSong(){
 if(!audioCtx||!songBuffer)return;
 const menu=state==='menu'||state==='help'||(state==='shop'&&returnState==='menu');
 const day=state==='run'&&!mode&&meters<duskEnd-58;
 if(!menu&&!day){stopSong(state==='paused');return}
 if(silent){stopSong(true);return}
 const ac=audioCtx,t=ac.currentTime;
 if(!songNode){
  songNode=ac.createBufferSource();songNode.buffer=songBuffer;songNode.loop=true;
  songBus=ac.createGain();songBus.gain.value=0;
  songNode.connect(songBus).connect(master);
  songNode.start(t,songOffset);songStart=t
 }
 const level=menu?.8:.2*(1-smooth(duskEnd-110,duskEnd-58,meters));
 if(level!==songMix){
  songBus.gain.setTargetAtTime(level,t,menu?.28:meters>duskEnd-110?.055:.14);
  songMix=level
 }
}
function soundSetup(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(silent||!AC||document.hidden)return;
 if(audioCtx){
  if(audioCtx.state==='suspended'||audioCtx.state==='interrupted')audioCtx.resume().then(muteUI).catch(muteUI);
  syncSong();return
 }
 try{
 audioCtx=new AC();const ac=audioCtx;
 master=ac.createGain();master.gain.value=.56;master.connect(ac.destination);loadSong(ac);loadScore();
 ac.onstatechange=muteUI;muteUI();
 if(ac.state==='suspended')ac.resume().then(muteUI).catch(muteUI);
 let length=ac.sampleRate*3;air=ac.createBuffer(1,length,ac.sampleRate);let data=air.getChannelData(0);
 for(let i=0;i<length;i++)data[i]=random()*2-1;
 let n=ac.createBufferSource();n.buffer=air;n.loop=true;swell=ac.createBiquadFilter();swell.frequency.value=800;swell.type="lowpass";
 let bed=ac.createGain();bed.gain.value=.085;n.connect(swell).connect(bed).connect(master);n.start();
 bass=ac.createGain();bass.gain.value=.0001;bass.connect(master);
 for(let f of [73.42,110.1,146.23]){
 let o=ac.createOscillator();o.frequency.value=f;o.connect(bass);o.start()}
 }catch{audioCtx=null}
}
function note(f,d,g=.1,delay=0,end=f,wave='sine'){
 if(!audioCtx||silent)return;let a=audioCtx,t=a.currentTime+delay,o=a.createOscillator(),v=a.createGain();o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.017);v.gain.exponentialRampToValueAtTime(.0001,t+d+.02);o.connect(v).connect(master);o.start(t);o.stop(t+d+.04)
}
function splash(g=.18){
 if(!audioCtx||silent)return;let a=audioCtx,t=a.currentTime,n=a.createBufferSource(),b=a.createBiquadFilter(),v=a.createGain();
 n.buffer=air;b.type='bandpass';b.Q.value=.59;b.frequency.setValueAtTime(1550,t);b.frequency.exponentialRampToValueAtTime(340,t+.46);
 v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.055);v.gain.exponentialRampToValueAtTime(.0001,t+.57);
 n.connect(b).connect(v).connect(master);n.start(t,random()*2,.6)
}
// The low rush comes from the attacking bank. Fall back to mono on older browsers.
function warnFrom(side){
 if(!audioCtx||silent)return;
 let a=audioCtx,t=a.currentTime,v=a.createGain(),n=a.createBufferSource(),f=a.createBiquadFilter();
 if(a.createStereoPanner){
  let pan=a.createStereoPanner();pan.pan.value=side*.86;v.connect(pan).connect(master)
 }else v.connect(master);
 n.buffer=air;f.type='bandpass';f.Q.value=1.28;
 f.frequency.setValueAtTime(83,t);f.frequency.exponentialRampToValueAtTime(720,t+.78);
 f.frequency.exponentialRampToValueAtTime(104,t+1.52);
 v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(.5,t+.4);v.gain.exponentialRampToValueAtTime(.001,t+1.54);
 n.connect(f).connect(v);n.start(t,0,1.56);
 note(78,1.25,.17,0,39,'triangle');note(123,.94,.07,.13,54,'triangle')
}
const airSong=[293.66,0,440,466.16,440,0,349.23,0,329.63,293.66,0,220,0,0,0,0,293.66,0,349.23,440,587.33,0,523.25,0,440,349.23,0,329.63,293.66,0,0,0];
function music(){
 if(!audioCtx||silent||state!=='run')return;
 syncSong();
 const dark=smooth(duskEnd-55,duskEnd,meters);
 mixScore(dark);
 const beat=Math.floor(clock/.5);
 if(beat!==lastNote){
  lastNote=beat;
  swell.frequency.setTargetAtTime(550+220*sin(clock)+280*glide+150*night+890*storm,audioCtx.currentTime,.16);
  bass.gain.setTargetAtTime(.027*dark+.0001,audioCtx.currentTime,.4);
  if(songFailed&&dark<.99){
   const f=airSong[beat%airSong.length];
   if(f){note(f,1.15,.07*(1-dark),0,f*.999,'triangle');note(f*2,.59,.031*(1-dark));note(f,.9,.016*(1-dark),.217)}
   if(beat%4===0)note(146.83,2,.09*(1-dark))
  }
  if(dark>.08&&!scoreReady){
   const f=[146.83,0,155.56,110,0,0,103.83,0,146.83,0,0,155.56,0,185,0,110][beat%16];
   if(f){note(f,2.73,.11*dark,0,f*.958,'triangle');note(f*2.012,1.73,.055*dark,.12,f*2)}
  }
  if(storm>.25&&beat%13===1)note(67,2.4,storm*.135,0,26,'triangle');
  if(ghost>.3&&(pressure>.62||beat%2===0)){note(105,.17,.12+.14*pressure,0,42);note(82,.13,.09,.177,43)}
 }
 if(Math.floor(row/TAU)!==lastStep){lastStep=Math.floor(row/TAU);splash(.115)}
}
function melody(which){
 if(which==='lost'){splash(.32);note(157,.73,.28,0,49,'triangle');note(98,.87,.15,.12,48);return}
 if(which==='catch'){
  const f=[523,587,659,784,880,1047][(chain+5)%6];
  note(f,.29,mode?.039:.094,0,f*1.03);note(f*2,.13,mode?.016:.04,.037);splash(.057);return
 }
 if(which==='chase'){note(112,2.2,.32,0,36,'triangle');note(174,1.8,.08,.23,46);splash(.34);return}
 if(which==='breach'){note(290,.26,.08,0,760);splash(.23);return}
 const notes=which==='win'?[293.66,440,587.33,698.46,880,1174.66]:which==='rush'?[440,659.25,880,1318]:[293.66,440];
 notes.forEach((f,i)=>{note(f,.86,.12,i*.105);note(f*2,.53,.03,i*.105)})
}
function needsTap(){
 return !silent&&(!audioCtx||audioCtx.state==='suspended'||audioCtx.state==='interrupted')
}
function muteUI(){
 const locked=needsTap();
 document.body.classList.toggle('muted',silent||locked);
 $('audio').setAttribute('aria-label',silent||locked?'تشغيل الصوت':'كتم الصوت');
 $('audio').setAttribute('aria-pressed',String(!silent&&!locked))
}
// Try audio immediately. A browser can defer resume() until a trusted gesture.
// Listen in capture phase so the original button, swipe or key still works.
function enableOnInput(event){
 if(!needsTap()||document.hidden||event.repeat)return;
 // Sound toggles itself. The shortcut switches to the night mix before resuming.
 if(event.target?.closest?.('#audio, #challenge'))return;
 soundSetup()
}
for(const input of ['pointerdown','pointerup','touchend','click','keydown']){
 window.addEventListener(input,enableOnInput,{capture:true,passive:true})
}
$('audio').onclick=()=>{
 if(needsTap()){soundSetup();return}
 silent=!silent;save.set('mute',+silent);muteUI();
 if(silent){stopScore(true);stopSong(true)}
 else soundSetup();
 if(master)master.gain.setTargetAtTime(silent?0:.56,audioCtx.currentTime,.025);
 if(!silent&&state==='run')music()
};
muteUI();
function oval(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill()}
function ring(x,y,rx,ry,col,l=1,start=0,end=TAU){c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
function streak(x1,y1,x2,y2,col,width){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function shine(x,y,r,col,flat=1){
 c.save();c.translate(x,y);c.scale(1,flat);let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
let scene=0,storm=0,mound=0,daybreak=1,sunY;
let horiz,heroY,boatSize,by,sw,sy,sx,sunX,riverLight,ax;
function camera(){
 let p=cinema;
 let h=lerp(slim?.423:.455,slim?.307:.333,p);
 horiz=H*h;
 heroY=H*lerp(shallow?.633:slim?.607:.593,.724-.018*ghost,p);
 boatSize=min(W*.67,H*lerp(shallow?.319:slim?.321:.353,slim?.241:.282,p));
 if(W/H<.43)boatSize=min(H*lerp(.3,.236,p),W*.7);
 const grove=clamp(1-abs(scene-1))*(1-hero);
 sw=max(W*1.023,horiz*(3.38+.94*grove));ax=sw/1983;
 const lo=Math.floor(scene),hi=min(lo+1,4),t=scene-lo;
 const mix=key=>lerp(reaches[lo][key],reaches[hi][key],t);
 daybreak=(1-smooth(0,1,scene))*(1-hero)+hero;
 mound=clamp(1-abs(scene-3))*(1-hero);
 storm=clamp(scene-3)*(1-hero);
 const dawnLook=.69-.16*smooth(30,390,meters)+.014*(1-cinema)*sin(.23*clock);
 let focus=lerp(mix('focus')+(dawnLook-reaches[0].focus)*clamp(1-scene),.31,hero);
 focus+=.004*sin(clock*.48);
 sx=clamp(W/2-sw*focus-player*W*.023*cinema,W-sw,0);
 const light=lerp(mix('light'),reaches[0].light,hero);
 sunX=sx+sw*light;
 sy=min(ax,horiz*1.54/584);by=horiz-584*sy;
 sunY=lerp(by+459*sy,horiz-238*min(ax,horiz*1.54/545),daybreak);
 riverLight=night>.5?'#62fff2':'#ffdc87'
}
function sceneLayer(region,alpha){
 if(alpha<=0)return;
 const img=art[region.image],line=region.water,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 c.globalAlpha=alpha;
 const h=max(horiz+1,min(ax*line,horiz*1.54));
 c.drawImage(img,0,0,iw,line+1,sx,horiz-h,sw,h+1);
 // Draw the water separately so its reflections breathe around a fixed horizon.
 const depth=H-horiz,bands=pixelBudget<850000?24:40;
 // Refract the reflection along the current. The depth mapping keeps more
 // detail near the viewer even with a tall phone viewport.
 const originX=max(0,(-sx-15)/sw*iw),srcW=min(iw-originX,(W+30)/sw*iw);
 const sizeX=srcW*sw/iw,baseX=sx+originX*sw/iw;
 for(let n=0;n<bands;n++){
  const u=n/bands,v=u*(.62+u*.38),q=(n+1)/bands,edge=q*(.62+q*.38);
  const yo=line+v*(ih-line-1),ye=line+edge*(ih-line-1);
  const dx=scale*(.28+v)*(1+storm*.48)*(2.65*sin(.61*n-clock*2.21)+1.35*sin(n+clock*1.57));
  const wave=(1.3*sin(n*.86+clock*1.46)+.72*sin(n*1.76-clock*2.35))*v;
  c.drawImage(img,originX,yo+wave,srcW,ye-yo,baseX+dx,horiz+v*depth-.64,sizeX,(edge-v)*depth+1.22)
 }
 c.globalAlpha=1
}
function tempest(){
 if(storm<.002)return;
 c.save();
 // Diffuse flashes are confined to clouds high above the boat.
 if(!easeLess){
  const t=clock%6.7;
  let flash=Math.exp(-((t-2.1)**2)*9)+.32*Math.exp(-((t-2.64)**2)*25);
  if(flash>.01){
   c.globalAlpha=storm*flash;
   shine(sx+.65*sw,.43*horiz,sw*.27,'#c6cfff90',.39);
   shine(sx+.39*sw,.51*horiz,sw*.19,'#7f87f85a',.42)
  }
 }
 for(let j=0;j<2;j++){
  c.globalAlpha=storm*(j?.32:.18)*(easeLess?.36:1);
  c.beginPath();
  const v=clock*(j?1.32:.81);
  for(let i=0;i<(j?58:90);i++){
   let x=((1000+rand(i+j*151)-v*.17)%1)*W;
   let y=(rand(i+381)+v*(1+.076*rand(i)))%1*H;
   let d=scale*(j?15:7)*(.5+rand(i+70));
   c.moveTo(x,y);c.lineTo(x-d*.25,y+d)
  }
  c.lineWidth=max(.7,scale*(j?1.27:.83));c.strokeStyle='#c1e5ff';c.stroke()
 }
 for(let i=0;i<22;i++){
  const p=(clock*1.87+rand(i))%1;
  const q=rand(321+i),y=horiz+(.067+.93*q)*(H-horiz),r=scale*(3+8*q);
  c.globalAlpha=.47*storm*(1-p);
  ring(rand(i+720)*W,y,p*r,p*r*.33,'#badfff',max(.66,scale))
 }
 c.restore()
}
function landscape(){
 camera();c.fillStyle='#0d3543';c.fillRect(0,0,W,H);
  const floor=Math.floor(scene);
 if(hero<1)sceneLayer(reaches[floor],1);
 if(scene>floor)sceneLayer(reaches[floor+1],scene-floor);
 if(hero>0)sceneLayer(reaches[0],hero);
 const T=clock,depth=H-horiz;
 skyLight();
 // Slow high mist, moving sun path, and specks of light above the mound.
 if(!easeLess){
  c.globalAlpha=.21*(1-night)*(1-clamp(1-abs(scene-1)));
  shine(sunX,sunY,(189+7*cos(T*1.7))*sy,'#ffdc72bb');
  for(let j=0;j<7;j++){
   const x=((rand(430+j)+clock*(.009+.003*rand(707+j)))%1.6-.3)*W;
   const y=horiz*(.19+.56*rand(j+43))+.012*horiz*cos(T*.3+j*2.1);
   c.globalAlpha=.07+.034*cos(T*.91+j*.3);
   shine(x,y,W*.32,night>.6?'#4ddfdd':'#fff4d4',.062)
  }
  c.globalAlpha=1
 }
 let wash=c.createLinearGradient(0,horiz,0,H);wash.addColorStop(0,'#042b3000');wash.addColorStop(.48,'#06363c24');wash.addColorStop(1,'#021621a1');c.fillStyle=wash;c.fillRect(0,horiz,W,H-horiz);
 if(night>.001){
 for(let j=0;j<41;j++){
  const sparkle=(.5+.5*cos(j+clock*(1.4+rand(j)*2.3)))**4;
  c.globalAlpha=sparkle*mound*.75;
  oval(W*rand(458+j),horiz*rand(57+j)*.64,scale,scale,'#bcfcff')
 }
 c.globalAlpha=mound;
 let tx=sx+1397*ax,ty=by+463*sy;
 shine(tx,ty,119*sy,'rgba(66,255,215,'+(.28+.13*sin(T*2))+')');
 for(let i=0;i<23;i++){let v=(rand(i)*.99+T*.19)%1,x=tx+sy*(sin(i*31+v*6)*(20+42*v)+25*v),y=ty-v*193*sy;c.globalAlpha=mound*sin(PI*v);oval(x,y,1.4*sy,2*sy,'#72ffdd')}
 for(let [ix,iy] of [[1238,220],[1497,119],[1651,233]]){
  c.globalAlpha=mound*(.7+.3*sin(T*2.5+ix));
  shine(sx+ix*ax,by+iy*sy,28*sy,'#1afbd978',.45);
 }
 for(let i=0;i<8;i++){const v=(rand(12+i)*1.5+T*.012)%1.5-.25;
 c.globalAlpha=night*(.2+.09*sin(T+i));shine(v*W,horiz+depth*(.05+rand(255+i)*.29),W*.29,'#b0e6d5ab',.07+rand(i)*.1)}
 c.globalAlpha=1
  }
 c.globalAlpha=1;
 birds();
 movingWater();
}
function lilies(){
 for(let i=0;i<26;i++){
 let u=(rand(i+12)+.116*forward)%1,v=u*u,y=horiz+(H-horiz)*(.14+v*.92),side=i%2?1:-1,w=(5+14*rand(i*17))*scale*(.19+1.8*v),x=W/2+side*((.31+v*1.01)*pitch+rand(23+i)*W*.8);
 c.globalAlpha=smooth(.03,.29,u)*(1-smooth(.92,1,u));oval(x,y,w,.31*w,night>.65?'#1f625c':'#526939');ring(x,y,w,.33*w,night>.65?'#96d2b977':'#edc655a6',.95,PI,TAU);streak(x,y,x+w,y-w*.08,'#0c393c',w*.08);
 if(i%4===0){for(let j=0;j<5;j++)oval(x+cos(j*1.38)*w*.18,y-w*.23+sin(j*1.38)*w*.12,w*.128,w*.1,'#ffebbb')}
 }
 c.globalAlpha=1;
}


// Bake fine blades, reed heads, and the corresponding night palette only once.
// The individual clumps then move at different speeds along the riverbanks.
function banks(){
 art.clumps=[];
 for(let n=0;n<4;n++){
  const width=536,height=286;
  const im=document.createElement('canvas');im.width=width;im.height=height;
  let b=im.getContext('2d');
  b.drawImage(art.reeds,-10,50,545,235);
  if(n%2)b.drawImage(art.reeds,-38,78,408,190);
  for(let i=0;i<171;i++){
   let id=i+n*1821;
   const x=14+439*rand(id),y=261+rand(id+423)*14;
   const weight=(1-.68*x/width);
   const tall=i%11===1;
   const h=weight*(tall?220+rand(id+74)*57:(39+rand(id+1)*175));
   const wind=(rand(id+919)-.34)*h*(tall?.27:1.03);
   const r=tall?2.8:1.6+4*rand(id+911);
   const endX=x+wind,endY=y-h;
   const color=i%4;
   b.beginPath();b.moveTo(x-r,y);
   b.quadraticCurveTo(x+wind*.29-r*1.8,endY+h*.069,endX,endY);
   b.quadraticCurveTo(x+wind*.28+r*1.3,endY+h*.088,x+r,y);
   b.fillStyle=['#7a8437','#3e551f','#233b21','#9d8c38'][color];
   b.fill();
   b.beginPath();b.moveTo(x+r*.56,y);b.quadraticCurveTo(x+wind*.26+r,endY+h*.08,endX,endY);
   b.lineWidth=.93;b.strokeStyle=color===3?'#ffd689':'#c5bb61';b.stroke();
   if(tall){
    b.save();b.translate(endX,endY);b.rotate(wind/h*.93);
    b.fillStyle='#542910';b.beginPath();b.ellipse(0,0,3.9,h*.079,0,0,TAU);b.fill();
    b.strokeStyle='#db8b3d';b.lineWidth=1.35;b.stroke();b.restore()
   }
  }
  b.drawImage(art.reeds,76,139,452,143);
  // Taller edge stalks hide the hard corner of each clump.
  for(let i=0;i<17;i++){
   let x=414+rand(i+244*n)*83,h=22+rand(i+785)*116,dx=(rand(i+n*11)-.6)*61;
   const c1=i%3?'#4a582c':'#ad903d';
   b.beginPath();b.moveTo(x-3,270);b.quadraticCurveTo(x-dx*.42,270-h*.74,x+dx,270-h);
   b.quadraticCurveTo(x-dx*.36+2,270-h*.68,x+2,270);b.fillStyle=c1;b.fill();
   if(i%3===0){
    b.beginPath();b.ellipse(x+dx,270-h,2.4,h*.087,dx/h,0,TAU);b.fillStyle='#823e1e';b.fill();
    b.lineWidth=.84;b.strokeStyle='#f2c872';b.stroke()
   }
  }
  if(n===2||n===3){
   b.clearRect(0,0,width,height);
   if(n===2)b.drawImage(art.sedge,0,0,width,height);
   else{
    b.drawImage(art.sedge,-75,5,522,275);
    b.drawImage(art.reeds,40,88,482,198);
   }
  }
  let shade=b.createLinearGradient(0,0,0,height);
  shade.addColorStop(0,'#ff9d3000');shade.addColorStop(.54,'#212f1c12');shade.addColorStop(1,'#02222bc0');
  b.globalCompositeOperation='source-atop';b.fillStyle=shade;b.fillRect(0,0,width,height);
  b.globalCompositeOperation='source-over';
  const cold=tint(im,'#03333499',width);
  const nc=cold.getContext('2d');
  let light=nc.createLinearGradient(0,0,0,height);light.addColorStop(0,'#47938c45');light.addColorStop(.64,'#08273388');light.addColorStop(1,'#031d26c4');
  nc.globalCompositeOperation='source-atop';nc.fillStyle=light;nc.fillRect(0,0,width,height);
  art.clumps.push([im,cold])
 }
}
function shore(){
 const half=W*.5,deep=H-horiz,margin=min(W*.421,pitch*1.42);
 const grove=clamp(1-abs(scene-1));
 for(const side of [-1,1]){
  for(let layer=0;layer<2;layer++){
   const N=layer?9:8;
   const f=(forward*(layer?.102:.081)+(side>0?.035:0)+layer*.047)*N;
   const tick=Math.floor(f),phase=f-tick;
   for(let j=0;j<N;j++){
    const id=(j-tick+360000+layer*173+side*83)&255;
    const u=clamp((j+phase+.58*(rand(id+161)-.5))/N),z=u*u*1.23;
    let y=horiz+deep*(.018+z);
    const drift=.04*cos(id*1.35)+.12*rand(id+321);
    let x=margin*(.31+1.08*z+.19*u+drift)+player*side*scale*6*(1-z);
    let size=(.21+.34*u+.77*z)*(layer?.59:.86)*min(W,H*1.12);
    if(!layer)x+=size*.13;
    if(slim)x=min(x,W*(.347+.095*rand(id+533)+.045*(1-layer)-.052*smooth(.68,1,u)));
    if(!slim&&layer)x=min(x,pitch*1.6+W*.051+rand(id)*scale*47);
    size=max(size,(half-x)*(layer?1.12:1.28)+3*scale);
    const height=min(H*.415,size*(.39+.29*rand(id+432))*(layer?.93:.74))*(slim?1:.76)*(1+.22*grove)*(slim?.57+.43*smooth(0,.55,u):.31+.69*smooth(0,.65,u));
    const a=smooth(0,.16,u)*(1-smooth(.86,1,u))*(layer?1:.88);
    if(a<.008||x>half+size*.04||y>H+height)continue;
    const images=art.clumps[layer?(rand(id+125)>.49?2:id%2?3:1):id%2];
    c.save();c.translate(half+x*side,y);c.scale(-side,1);
    const bend=easeLess?0:(.042+.024*z+.067*storm)*sin(clock*1.92+id+storm*sin(clock*4));
    c.transform(1,0,bend,1,0,0);
    // Crop invisible portions of enlarged foreground sprites on narrow displays.
    const visible=clamp((half-x+height*.095)/size,.04,1),sourceW=images[0].width*visible;
    const sourceX=images[0].width-sourceW,drawW=size*visible;
    if(layer&&y<H){
     c.save();c.scale(1,-.29);c.globalAlpha=.23*a;c.drawImage(images[night>.57?1:0],sourceX,0,sourceW,images[0].height,-drawW,-height*.97,drawW,height);c.restore();
     ring(-size*.53,1,size*.5,height*.039,night>.5?'#65b5ac70':'#efce846b',1.1,0,PI)
    }
    if(night<1){c.globalAlpha=a;c.drawImage(images[0],sourceX,0,sourceW,images[0].height,-drawW,-height*.976,drawW,height)}
    if(night>.001){c.globalAlpha=a*night;c.drawImage(images[1],sourceX,0,sourceW,images[0].height,-drawW,-height*.976,drawW,height)}
    c.restore()
   }
  }
 }
 lilies()
}
