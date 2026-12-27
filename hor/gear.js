'use strict';
// One local record for the whole fleet. Spending never changes a run's score.
const fleet=[
 {name:'مشحوف الهور',price:0,base:'#a45e28',dark:'#552810',thread:'#ecbb75'},
 {name:'ياقوت العمارة',price:60,base:'#b52f30',dark:'#530f23',thread:'#ffce76'},
 {name:'فيروز دجلة',price:140,base:'#16bdb6',dark:'#04415b',thread:'#ffdf9c'},
 {name:'ليل حفيظ',price:280,base:'#704caf',dark:'#20173f',thread:'#d3e7ff'},
 {name:'شمس ميسان',price:430,base:'#edab29',dark:'#683310',thread:'#fff0a3'}
];
const goods=[
 {key:'sail',name:'سرعة المشحوف',cost:[35,80,165],benefit:['سرعة أعلى ٥٪','سرعة أعلى ١٠٪','سرعة أعلى ١٥٪']},
 {key:'guard',name:'درع الحماية',cost:[45,100,195],benefit:['يصدّ ضربة','يصدّ ضربتين','يصدّ ٣ ضربات']},
 {key:'pull',name:'مغناطيس الصيد',cost:[55,115,240],benefit:['يجذب من المسار المجاور','مدى أوسع أثناء الحركة','يجذب من كل المسارات']}
];
const profileKey='maysan.fleet.v1';
function loadProfile(){
 const p={wallet:0,owned:1,equipped:0,sail:0,guard:0,pull:0};
 try{
  const x=JSON.parse(localStorage.getItem(profileKey)||'{}');
  for(const key in p)if(Number.isSafeInteger(x[key])&&x[key]>=0)p[key]=x[key];
  for(const g of goods)p[g.key]=min(3,p[g.key]);
  p.owned=(p.owned&31)|1;
  if(p.equipped>=fleet.length||!(p.owned&(1<<p.equipped)))p.equipped=0
 }catch{}
 return p
}
const kit=loadProfile();
let storeOK=true,unwritten=0,chosen=0,returnState='menu',returnFocus;
let profit=0,shields=0,netCharge=0,netTime=0,shieldPulse=0;
const netFull=12,netLife=4;
let previousNetState='';
function persist(){
 try{localStorage.setItem(profileKey,JSON.stringify(kit));storeOK=true;unwritten=0}
 catch{storeOK=false}
}
function earn(n){
 profit+=n;kit.wallet+=n;
 if(++unwritten>=8||n>1)persist()
}
window.addEventListener('pagehide',()=>{if(unwritten)persist()});
function useNet(){
 if(state!=='run'||netCharge<netFull||netTime>0)return;
 netCharge=0;netTime=netLife;
 spray('dodge',player,.65);splash(.44);
 [294,440,587].forEach((f,i)=>note(f,.37,.08,.078*i));
 if(!attack)hint('كل المسارات وضعف العملات!',1.66)
}
function armBoat(){
 shields=kit.guard;netTime=netCharge=shieldPulse=0
}
function reach(){
 return netTime>0?2.1:[.55,1.04,1.45,2.1][kit.pull]
}
function statusGear(){
 const active=state==='run';
 setVisible('loot',active);setVisible('castNet',active);
 if(!active)return;
 setText('purse',numbers(kit.wallet));setVisible('guardBadge',shields>0);setText('plates',numbers(shields));
 const b=$('castNet'),can=netCharge===netFull;
 b.classList.toggle('full',can);b.classList.toggle('out',netTime>0);
 const netState=can?'full':netTime>0?Math.ceil(netTime*20)+'s':String(netCharge);
 if(netState===previousNetState)return;
 previousNetState=netState;
 const label=can?'ارمِ':netTime>0?numbers(Math.ceil(netTime))+' ث':numbers(netCharge)+' / ١٢';
 setText('netLabel',label);
 b.setAttribute('aria-label',can?'ارمِ الشبچة':netTime>0?'الشبچة مفتوحة':'شحن الشبچة '+label);
 b.style.background='conic-gradient('+(netTime>0?'#ffd271':'#74ead7')+' '+100*(netTime>0?netTime/netLife:netCharge/netFull)+'%,#154147c9 0)'
}
$('castNet').onclick=()=>{
 if(countdown>0)return;
 if(netCharge>=netFull)useNet();
 else if(state==='run'&&!attack&&!netTime)hint('صيد '+numbers(netFull-netCharge)+' بعد حتى تشحن الشبچة',1.28)
};
// Painted gunwales, brass studs and woven diamond, star, chevron and palm motifs.
function buildFleet(){
 art.hulls=fleet.map((v,index)=>{
  if(!index)return art.mashoof;
  const panel=tint(art.mashoof,null,328),b=panel.getContext('2d');
  b.save();b.scale(panel.width/100,panel.height/300);b.translate(50,150);
  b.globalCompositeOperation='source-atop';
  b.fillStyle=v.dark+'75';b.fillRect(-50,-150,100,300);
  for(const sign of [-1,1]){
   b.save();b.scale(1,sign);
   const col=b.createLinearGradient(-41,0,41,0);
   for(const [d,k] of [[0,v.dark],[.2,v.base],[.42,v.dark],[.66,v.base],[1,v.dark]])col.addColorStop(d,k);
   b.fillStyle=col;b.fillRect(-49,90,98,61);
   for(const s of [-1,1]){
    b.save();b.scale(s,1);
    const line=new Path2D('M33 -2 Q32 67 0 143');
    b.lineCap='round';
    for(let [ink,width] of [[v.dark,14],[v.thread,10.5],[v.base,8],[v.dark,3]]){
     b.strokeStyle=ink;b.lineWidth=width;b.stroke(line)
    }
    for(let i=0;i<14;i++){
     let u=i/14,x=33*(1-u)*(1-u)+64*u*(1-u),y=-2*(1-u)**2+134*u*(1-u)+143*u*u;
     b.save();b.translate(x,y);b.rotate(.785+.48*u);b.fillStyle=v.thread;
     if(index===2){b.fillRect(-1.25,-3.6,2.5,7.2);b.fillRect(-3.6,-1.25,7.2,2.5)}
     else if(index===3){b.fillRect(-2,-2,5,1.8);b.fillRect(-2,-2,1.8,5)}
     else{b.fillRect(-2.12,-2.12,4.24,4.24);b.fillStyle=v.dark;b.fillRect(-1,-1,2,2)}
     b.restore()
    }
    b.restore()
   }
   b.strokeStyle=v.thread;b.lineWidth=1.5;b.fillStyle=v.dark;
   b.fillRect(-23,88,46,4);b.fillRect(-23,95,46,1);
   b.beginPath();b.moveTo(0,98);b.lineTo(8,111);b.lineTo(0,127);b.lineTo(-8,111);b.closePath();b.fill();b.stroke();
   b.translate(0,111);b.fillStyle=v.thread;
   if(index===4){
    for(let i=0;i<8;i++){b.rotate(Math.PI/4);b.fillRect(-.7,2,1.4,4)}
   }else{
    b.rotate(.785);b.fillRect(-3.1,-3.1,6.2,6.2);b.fillStyle=v.base;b.fillRect(-1.7,-1.7,3.4,3.4)
   }
   b.restore()
  }
  b.restore();return panel
 })
}
function shopCanvas(time=0){
 const sc=$('showBoat'),b=sc.getContext('2d');
 b.clearRect(0,0,960,292);b.save();
 for(let i=0;i<72;i++){
  const x=(rand(317+i)*1000-time*32%1000+1000)%1000-40,y=rand(i+281)*287;
  b.fillStyle=i%3?'#9affec28':'#ffdf842b';b.fillRect(x,y,rand(i)*60,2)
 }
 b.translate(480+sin(time)*9,146+sin(time*1.8)*4);b.rotate(Math.PI*.5+sin(time*.97)*.022);
 b.shadowColor='#00131df0';b.shadowBlur=29;b.shadowOffsetY=18;
 b.drawImage(art.hulls[chosen],-125,-385,250,770);b.restore()
}
const coinIcon='<svg aria-hidden="true"><use href="#coin"/></svg>';
const owns=i=>!!(kit.owned&(1<<i));
function updateShop(message=''){
 const f=fleet[chosen],used=kit.equipped===chosen;
 setText('balance',numbers(kit.wallet));setText('modelName',f.name);
 $('buyBoat').innerHTML=used?'مجهّز':owns(chosen)?'جهّز':('شراء '+numbers(f.price)+coinIcon);
 $('buyBoat').disabled=used;
 $('choices').innerHTML=fleet.map((item,i)=>'<button aria-label="'+item.name+'" aria-pressed="'+(chosen===i)+'" data-skin="'+i+'" style="--wood:'+item.base+';--edge:'+item.dark+'"><i>'+(owns(i)?'✓':'')+'</i></button>').join('');
 $('upgrades').innerHTML=goods.map((g,i)=>{
  const n=kit[g.key],full=n===3;
  return '<div class="upgrade"><svg><use href="#'+g.key+'"/></svg><div><strong>'+g.name+'</strong><div class="level" aria-label="مستوى '+numbers(n)+' من ٣">'+[1,2,3].map(j=>'<i class="'+(j<=n?'on':'')+'"></i>').join('')+'</div><small>'+(full?'': 'التالي • ')+g.benefit[min(n,2)]+'</small></div><button aria-label="تطوير '+g.name+' '+(full?'مكتمل':numbers(g.cost[n])+' عملة')+'" data-up="'+i+'" '+(full?'disabled':'')+'>'+(full?'مكتمل':numbers(g.cost[n])+coinIcon)+'</button></div>'
 }).join('');
 setText('feedback',!storeOK?'الحفظ متوقف بهالمتصفح. مشترياتك تبقى لهالجلسة.':message);
 shopCanvas()
}
function spend(cost,apply){
 if(kit.wallet<cost){setText('feedback','تحتاج '+numbers(cost-kit.wallet)+' عملة بعد');return}
 kit.wallet-=cost;const msg=apply();persist();updateShop(msg);mustPaint=true;
 soundSetup();note(587,.33,.068);note(880,.49,.08,.095)
}
function buyItem(i){
 const g=goods[i];if(!g||kit[g.key]===3)return;
 spend(g.cost[kit[g.key]],()=>{kit[g.key]++;return 'طوّرت '+g.name+' للمستوى '+numbers(kit[g.key])})
}
$('choices').onclick=e=>{
 const b=e.target.closest('[data-skin]');if(b){chosen=+b.dataset.skin;updateShop();$('choices').children[chosen].focus({preventScroll:true})}
};
$('upgrades').onclick=e=>{const b=e.target.closest('[data-up]');if(b)buyItem(+b.dataset.up)};
$('buyBoat').onclick=()=>{
 if(kit.equipped===chosen)return;
 spend(owns(chosen)?0:fleet[chosen].price,()=>{
  kit.owned|=1<<chosen;kit.equipped=chosen;return 'جهّزت '+fleet[chosen].name
 })
};
function openShop(){
 if(!ready||!['menu','end'].includes(state))return;
 returnFocus=document.activeElement;returnState=state;chosen=kit.equipped;
 view('shop');updateShop();$('shop').scrollTop=0;
 setText('sailNow',returnState==='menu'?'ابدأ الرحلة':$('okay').textContent);
 $('closeShop').focus({preventScroll:true})
}
function exitShop(){
 view(returnState);returnFocus?.focus?.({preventScroll:true})
}
$('marketBtn').onclick=$('trade').onclick=openShop;
$('closeShop').onclick=exitShop;
$('sailNow').onclick=()=>{exitShop();if(returnState==='end')buttonFn();else depart()};
