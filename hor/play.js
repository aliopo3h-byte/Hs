'use strict';
// Units along the channel are metres, never animation frames.
const hangTime=.646, strikeLead=42, sight=53, duskEnd=1440, firstLight=2240, finishLine=2700, rushLife=2.5, freeGap=32;
let countdown=0;
let ready=false,prev=0,focusLane=0,vx=0,down=null,buttonFn,hintUntil=0;
let jumpT=-1,queuedJump=false,checkpoint=0,totalBefore=0,stageAge=0,missed=0;
let landing=0, attack=null, dodgeCount=0, firstUnresolved=0;
let lastRead='',lastView='',mustPaint=true,slow=0,marketFrame=0;
const setVisible=(id,b)=>{const el=$(id);if(el.hidden===b)el.hidden=!b};
const setText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const reaches=[
 {at:0,name:'هور ميسان',line:'صيد ٦ ورا بعض واندفع'},
 {at:420,name:'درب القصب',line:'اتبع السمچ بين الشباچ'},
 {at:900,name:'شطّ البردي',line:'غربت الشمس، دير بالك عالجذوع'},
 {at:duskEnd,name:'تل حفيظ',line:'راوغ المخالب واتبع السمچ'},
 {at:2040,name:'العاصفة',line:'الهجمات أسرع، راقب الضفّتين'}
];
let gateRun=0,cleanDodges=0,zone=0,launchZone=0,bankedDodges=0;
const place=()=>meters>=firstLight?'درب المضيف':reaches[zone].name;
const cruise=()=>(12.45+14.1*meters/finishLine)*(1+kit.sail*.05)+min(3,(lap-1)*1.25);
const danger=()=>clamp((meters-duskEnd)/(firstLight-duskEnd));
const distance=()=>max(0,Math.floor(totalBefore+meters-(kind==='challenge'?duskEnd:0)));
const stats=()=>numbers(distance())+' م  ·  '+numbers(catchCount)+' سمچة  ·  '+numbers(profit)+' عملة';
function view(s){
 state=s;down=null;$('stage').scrollTop=0;
 syncSong();muteUI();
 setVisible('departure',s==='run'&&countdown>0);
 setVisible('detail',s==='paused'||s==='help');
 qualityLabel();
 const market=s==='shop';
 let game=!['menu','help','shop'].includes(s);
 if(s!=='run'){stopScore(s==='paused');if(unwritten)persist()}
 setVisible('shop',market);setVisible('trade',s==='end');
 statusGear();
 document.body.classList.toggle('travel',game);
 document.body.classList.toggle('haunted',!!mode&&game);
 $('menu').inert=game||s==='help'||market;
 const dialog=['end','paused','help'].includes(s);
 setVisible('modal',dialog);setVisible('hud',game&&s!=='end');
 setVisible('help',s==='menu');setVisible('audio',!dialog&&!market);
 setVisible('hold',s==='run');setVisible('hint',s==='run'&&age<hintUntil);
 if(bass&&s!=='run')bass.gain.setTargetAtTime(.0001,audioCtx.currentTime,.35);
 $('cue').classList.toggle('on',(s==='run'||s==='home')&&age<cueUntil);
 if(dialog){$('modal').querySelector?.('section')?.scrollTo?.(0,0);$('okay').focus({preventScroll:true})}
 mustPaint=true
}
function card(s,k,h,m,r,a,fn,extra='',other=null){
 setText('kicker',k);setText('heading',h);$('message').innerHTML=m;setText('record',r);setText('okay',a);
 buttonFn=fn;setText('extra',extra);setVisible('extra',!!other);$('extra').onclick=other;view(s)
}
function announce(a,b,seconds){
 setText('cueName',a);setText('cueLine',b);$('cue').classList.add('on');cueUntil=age+seconds
}
function hint(t,seconds){
 setText('hint',t);hintUntil=age+seconds;setVisible('hint',true)
}
function readings(force=false){
 statusGear();
 const total=distance(),g=Math.ceil(gap);
 const hash=total+'|'+g+'|'+health+'|'+zone+'|'+catchCount+'|'+chain+'|'+(boost>0);
 if(force||hash!==lastRead){
  lastRead=hash;
  setVisible('health',!mode);setVisible('gap',!!mode);setText('place',place());
  setText('count',numbers(catchCount));setText('behind',numbers(g)+' م');
  setText('distance',numbers(total)+' م');
  $('gap').classList.toggle('near',g<12);
  $('gap').setAttribute('aria-label','الجن على بُعد '+numbers(g)+' متر');
  [...$('health').children].forEach((h,i)=>h.classList.toggle('lost',i>=health));$('health').setAttribute('aria-label',['ما بقى أي قلب','قلب واحد','قلبين','ثلاث قلوب'][health]);
  $('meter').style.color=mode?'#79f7d9':'#ffd481';
  setVisible('fast',boost>0);$('power').classList.toggle('lit',boost>0);
  [...$('streak').children].forEach((h,i)=>h.classList.toggle('charged',boost>0||i<chain));
  $('streak').setAttribute('aria-label',boost>0?'اندفاع':numbers(chain)+' من ٦')
 }
 if(boost>0)$('streak').style.transform='scaleX('+(boost/rushLife)+')';else $('streak').style.transform='';
  const base=kind==='trip'?0:duskEnd;
 const progress=clamp((meters-base)/(finishLine-base));
 $('fill').style.transform='scaleX('+progress+')';
 $('current').style.right=(100*progress)+'%'
}
function milestones(){
 const base=kind==='trip'?0:duskEnd;
 $('marks').innerHTML=reaches.filter(r=>r.at>base).map(r=>'<i style="right:'+100*(r.at-base)/(finishLine-base)+'%"></i>').join('');
 $('meter').setAttribute('aria-label','مسافة الجولة '+numbers(finishLine-base)+' متر')
}
function instructions(){
 const body='<p>المشحوف يمشي وحده. اسحب للجانبين أو المس المسار. انقز لفوگ فوق الجذوع والشباچ وحزم القصب. <b>الجاموس والسدّة</b> لازم تلتفّ عليهم.</p>'+
 '<p>صيد ٦ ورا بعض حتى تندفع. كل سمچة بعملة والقصبة الذهبية بـ١٠. طوّر مشحوفك من السوق.</p>'+
 '<p><b>بعد ١٢ صيدة</b> اسحب لجوه أو اضغط الشبچة حتى تصيد بكل المسارات وتاخذ ضعف العملات لـ٤ ثواني. انقز للفانوس حتى تحمي نفسك من ضربة.</p>'+
 '<p>الرحلة ٢٧٠٠ متر بخمس مناطق. عند ١٤٤٠ متر يطاردك جنّ تل حفيظ. <b>ابتعد عن الماي الأحمر</b> واتبع السمچ حتى تفلت. كل ٣ مراوغات متتالية تربح ٥ عملات، وبأوّل ضو يختفي الجن. اعبر ٣ فتحات قصب ورا بعض حتى تندفع صوب المضيف.</p>'+
 '<p><a href="credits.html" target="_blank" rel="noopener" style="color:#b0f5e5;text-decoration:underline">مصادر المشحوف والتضاريس</a></p>';
 card('help','طر الهور','شلون ألعب؟',body,'بالأسهم تتحرّك، سهم لتحت للشبچة، و P للتوقف.','يلا نجدّف',()=>depart())
}
// Plan an adjacent path first. Obstacles are only placed after all safe lanes are known.
function route(){
 const a=[];
 let bank=random()<.5?-1:1;
 for(let part=zone;part<reaches.length;part++){
  const from=max(meters,reaches[part].at),end=reaches[part+1]?.at??finishLine;
  const rows=[];
  let nextAttack=part===3?3:part===4?3:Infinity;
  for(let at=from+(part?25:20);at<end-(part===4?66:18);){
   let n=rows.length;
   let r={at};
   if(n===nextAttack&&at+20<min(end,firstLight)){
    r.side=bank; r.lane=-bank;
    rows[n-1].lane=-bank;
    rows[n-2].lane=0;
    bank=-bank;nextAttack+=3
   }
   rows.push(r);
   // As speed increases the available time per bend falls from 2.3 s to about 0.8 s.
   at+=max(20.75,29-10.1*at/finishLine+random()*2.6-1.3)
  }
  let last=0;
  rows.forEach((r,n)=>{
   const next=rows[n+1],prior=rows[n-1],at=r.at;
   const lane=r.lane??(n===0?0:last?0:random()<.5?-1:1);
   last=lane;
   if(r.side){
    a.push({type:'ambush',side:r.side,safe:lane,at:at+4,lane:0})
   }else if(n>=(part?1:2)){
    // Keep the escape bank open before and after each lunge, including during the warning.
    const avoid=next?.side?-next.side:prior?.side?-prior.side:rows[n+2]?.side?-rows[n+2].side:null;
    const options=[-1,0,1].filter(v=>v!==lane&&v!==avoid&&(!next?.side||v!==0));
    if(random()<.5)options.reverse();
    const double=clamp(.17+.91*at/finishLine+.075*(lap-1),0,.92);
    // At sunrise the chase gives way to slalom runs. The lane of
    // fish always threads the two walls, even at full sail.
    const sprint=at>firstLight+46;
    const passage=sprint?n%5<3:part<3&&n>=4&&(n%5===4||(part===2&&n%5===0));
    const count=passage?2:options.length>1&&random()<double?2:1;
    for(const [index,unsafe] of options.slice(0,count).entries()){
     let type=['net','log','bundle'][(n+part+index)%3];
     if(passage)type='wall';
     else if(index===0&&(n%4===3||part===4&&n%3===1))type='buffalo';
     // Stagger the second obstacle in each gate without closing the fish lane.
     const stagger=index&&!passage&&part>0&&type!=='buffalo'?3.3:0;
     a.push({at:at+4+stagger,lane:unsafe,type,opening:lane,gate:sprint&&passage&&index===0})
    }
   }
   for(let k=0;k<3;k++){
    const gold=n%4===1&&k===2;
    a.push({at:at+4.85*k,lane,type:gold?'gold':'fish'})
   }
   // A lantern on a marked buoy is optional. Never put one inside the strike or its cue.
   if((part<3&&n%7===5||part>=3&&n===0)&&at+20<end){
    a.push({at:at+15,lane,type:'lamp'})
   }
  })
 }
 const lastStrike=a.filter(e=>e.type==='ambush').pop();
 if(lastStrike)lastStrike.final=true;
 return a.sort((a,b)=>a.at-b.at)
}
function reset(){
 track.length=0;countdown=0;cleanDodges=gateRun=0;
 zone=0;scene=chaseMix=0;netTime=shields=shieldPulse=0;attack=null;landing=0;dodgeCount=0;age=cueUntil=hintUntil=0;mode=0;kind='trip';hero=0;focusLane=player=vx=tilt=0;
 course=[];fx=[];lap=1;catchCount=meters=totalBefore=0;
 boost=chain=pressure=lift=glide=cast=loss=ghost=0;jumpT=-1;queuedJump=false;
 view('menu')
}
function begin(part,morning=false){
 track.length=0;countdown=0;cleanDodges=gateRun=0;
 profit=0;armBoat();zone=launchZone=part;meters=morning?firstLight:reaches[part].at;mode=+(part>=3&&meters<firstLight);
 scene=part;chaseMix=+mode;attack=null;dodgeCount=bankedDodges;firstUnresolved=0;
 age=stageAge=loss=cast=glide=escapeTime=pressure=landing=0;
 jumpT=-1;queuedJump=false;
 health=3;gap=freeGap;ghost=0;focusLane=player=tilt=vx=0;
 boost=chain=lift=missed=0;fx=[];hero=0;
 cueUntil=hintUntil=0;pace=cruise();course=route();
 milestones();view('run');readings(true);prev=performance.now();soundSetup();
 melody(mode?'chase':'start');
 announce(lap>1&&meters===(kind==='trip'?0:duskEnd)?'الجولة '+numbers(lap):place(),morning?'راوغ بين فتحات القصب':reaches[part].line,2.15);
 hint(mode?'ابتعد عن الماي الأحمر':morning?'اتبع السمچ للمضيف':'اسحب يمين ويسار حتى تصيد',2.8)
}
function start(trip=true){
 if(!ready)return;
 kind=trip?'trip':'challenge';lap=1;totalBefore=catchCount=checkpoint=bankedDodges=0;begin(trip?0:3)
}
function depart(trip=true){
 if(!ready)return;
 start(trip);countdown=3;
 setText('seconds','٣');setVisible('departure',true);
 $('departure').style.setProperty('--count','1');
 $('cue').classList.remove('on');setVisible('hint',false)
}
function go(){
 countdown=0;setVisible('departure',false);
 if(state==='run'){
  $('cue').classList.toggle('on',age<cueUntil);setVisible('hint',age<hintUntil)
 }
}
$('departure').onclick=go;
function qualityLabel(){
 setText('detail',simpleMode?'الرسوم · خفيفة':marshView?.available?'الرسوم · ثلاثية الأبعاد':'الرسوم · محسّنة');
 $('detail').setAttribute('aria-pressed',String(!simpleMode))
}
$('detail').onclick=()=>{
 simpleMode=!simpleMode;
 if(!simpleMode)prepareWater();
 qualityLabel();
 save.set('simple',+simpleMode);mustPaint=true
};
function advance(){
 totalBefore+=kind==='trip'?finishLine:finishLine-duskEnd;
 lap++;checkpoint=catchCount;bankedDodges=0;begin(kind==='challenge'?3:0)
}
function enterReach(){
 zone++;stageAge=0;checkpoint=catchCount;bankedDodges=dodgeCount;
 mode=+(zone>=3);document.body.classList.toggle('haunted',!!mode);
 if(mode){
  gap=zone===3?freeGap:min(freeGap,gap+8);melody('chase');
  if(zone===3)hint('اسحب بعيد عن الجهة الحمرة',2.6)
 }else{
  health=min(3,health+1);melody('start')
 }
 announce(place(),reaches[zone].line,2.18)
}
function pause(){
 if(state!=='run')return;
 card('paused',place(),'استراحة',mode?'<p>الجن يهجم من الضفّتين. روح لمسار السمچ وابتعد عن الماي الأحمر.</p>':'<p>اسحب يمين ويسار حتى تغيّر المسار، ولفوگ حتى تنقز.</p>',stats(),'كمّل',resume)
}
function resume(){
 if(state!=='paused')return;
 soundSetup();prev=performance.now();view('run');
 if(countdown>0){$('cue').classList.remove('on');setVisible('hint',false)}
}
function retry(){
 catchCount=checkpoint;begin(zone,meters>=firstLight)
}
function end(win){
 const key=kind==='trip'?'routeBest':'escapeBest';
 const best=save.get(key),points=distance()+catchCount*10;
 if(points>best)save.set(key,points);
 const record=(dodgeCount||mode?'مراوغات '+numbers(dodgeCount)+'  ·  ':'')+'النقاط '+numbers(points)+'  ·  أعلى نتيجة '+numbers(max(best,points));
 let title=win?'نجيت من الجن!':mode?'لحقوك الجن!':'تكسّر المشحوف!';
 const desc=win?'وصلت للمضيف ويا شروق الشمس. تگدر تكمّل بجولة أسرع وتجمع نقاط أكثر.':mode?'راوغ المخالب بسحبة للجهة الثانية. القفز يفيدك فوق الجذوع والشباچ.':'انقز فوق الشباچ والجذوع. لفّ على الجاموس وسدّات القصب.';
 card('end','الجولة '+numbers(lap),title,'<p><b>'+stats()+'</b></p><p>'+desc+'</p>',record,
  win?'جولة أسرع':zone?'كمّل من '+place():'جرّب مرّة ثانية',win?advance:retry,
  win||zone?'رحلة جديدة':'',win||zone?()=>start(true):null)
}
function steer(lane){
 if(state!=='run'||countdown>0)return;
 const next=clamp(round(lane),-1,1);
 if(focusLane!==next){focusLane=next;splash(.075)}
}
function jump(){
 if(state!=='run'||countdown>0)return;
 if(jumpT<0){
  jumpT=0;queuedJump=false;landing=0;melody('breach');spray('launch',player,.25)
 }else if(hangTime-jumpT<.166)queuedJump=true
}
function spray(type,lane,life=.43){fx.push({type,lane,life,age:0})}
function hurt(damage,lane){
 if(loss>0||shieldPulse>0)return;
 cleanDodges=gateRun=0;
 if(shields>0){
  shields--;shieldPulse=.65;spray('dodge',player,.48);note(645,.39,.11,0,224,'triangle');
  if(!attack)hint('الدرع صدّ الضربة',1.15);
  return
 }
 chain=0;loss=.76;spray('hit',lane);melody('lost');
 if(mode)gap=max(0,gap-damage);else health=max(0,health-1);
 if(navigator.vibrate&&!easeLess)navigator.vibrate(32)
}
function sunriseRun(){
 // A single boundary controls logic, rendering, sound, HUD and retries.
 mode=0;attack=null;pressure=ghost=chaseMix=0;cleanDodges=gateRun=0;
 gap=freeGap;health=3;loss=0;stageAge=0;
 checkpoint=catchCount;bankedDodges=dodgeCount;
 document.body.classList.remove('haunted');
 stopScore();if(bass)bass.gain.setTargetAtTime(.0001,audioCtx.currentTime,.035);
 cueUntil=hintUntil=0;
 announce('طلع الصبح!','غاص الجن بالماي، كمّل للمضيف',1.72);
 hint('اعبر ٣ فتحات ورا بعض للاندفاع',2.32);
 spray('dodge',player,.69);melody('start')
}
function beginAmbush(e){
 if(!mode||e.at>=firstLight){e.done=true;return}
 attack=e;e.warned=true;
 warnFrom(e.side);
 const turn=e.safe<0?'روح لليسار!':'روح لليمين!';
 announce(turn,H<=525?turn:e.final?'آخر هجمة قبل الصبح!':'ابتعد عن الماي الأحمر',min(1.5,33/pace));
 hintUntil=0
}
function checkAmbush(e){
 // A lateral move started just before the sweep gets credit on low-FPS devices.
 const escaped=player*e.safe>.49||(focusLane===e.safe&&player*e.safe>.12&&vx*e.safe>2);
 e.done=true;e.escaped=escaped;cueUntil=age;
 splash(.39);
 if(escaped){
  dodgeCount++;
  if(++cleanDodges===3){
   cleanDodges=0;earn(5);hint('٣ مراوغات متتالية! ربحت ٥ عملات',1.15);
   spray('gold',e.safe,.59);fx[fx.length-1].value=5
  }
  gap=min(freeGap,gap+1.45);spray('dodge',e.safe,.48);
  note(660,.21,.045,0,880);note(988,.31,.047,.08)
 }else{
  hurt(12+round(3*danger()),player);note(189,.44,.22,0,35,'triangle')
 }
}
function resolve(e){
 if(e.done)return;
 if(e.type==='ambush'){if(mode&&meters<firstLight)checkAmbush(e);else e.done=true;return}
 const gold=e.type==='gold',aligned=abs(e.lane-player);
 if(e.type==='lamp'){
  if(lift>.19&&aligned<.59){
   shields=min(kit.guard+1,shields+1);e.done=e.taken=true;spray('dodge',player,.62);
   note(587,.45,.08);note(880,.9,.085,.08);hint('الفانوس يحميك من ضربة',1.26)
  }else if(meters-e.at>1.75)e.done=true;
  return
 }
 if(e.type==='fish'||gold){
  if(aligned<reach()){
   e.done=e.taken=true;
   if(!gold)catchCount++;
   const value=(gold?10:1)*(netTime>0?2:1);
   earn(value);cast=.34;
   if(!netTime&&netCharge<netFull){
    netCharge++;
    if(netCharge===netFull&&!attack)hint('الشبچة جاهزة! اسحب لجوه',1.72)
   }
   if(gold){spray('gold',e.lane,.68);fx[fx.length-1].value=value;note(1318,.32,.058,.09,1760)}
   if(mode)gap=min(freeGap,gap+.68);
   if(boost<=0)chain++;
   if(!gold)spray('fish',e.lane,.36);
   melody('catch');
   if(chain>=6){
    chain=0;boost=rushLife;gap=min(freeGap,gap+5);
    spray('burst',player,.54);melody('rush');
    if(!attack&&age>hintUntil&&age>cueUntil)hint('اندفاع! اكسر الجذوع والشباچ',1.52)
   }
  }else if(meters-e.at>1.45){
   e.done=true;chain=0;missed++
  }
 }else{
  e.done=true;
  if(e.gate){
   if(abs(player-e.opening)<.48){
    gateRun++;
    spray('pass',e.opening,.39);fx[fx.length-1].value=gateRun;note(490+145*gateRun,.19,.07,0,900+130*gateRun);
    if(gateRun===3){
     gateRun=0;boost=max(boost,rushLife);chain=0;spray('burst',player,.55);
     hint('٣ فتحات نظيفة! اندفاع',1.23);melody('rush')
    }
   }else gateRun=0
  }
  const solid=e.type==='wall'||e.type==='buffalo';
  if(aligned>=(solid?.48:.415)||!solid&&jumpT>=0)return;
  e.taken=true;
  if(boost>0&&!solid){spray('burst',e.lane);splash(.28);return}
  hurt(11,e.lane)
 }
}
function travel(dt){
 stageAge+=dt;netTime=max(0,netTime-dt);shieldPulse=max(0,shieldPulse-dt);
 if(jumpT>=0){
  jumpT+=dt;
  const u=clamp(jumpT/hangTime);
  lift=4*u*(1-u);
  if(u>=1){
   lift=0;jumpT=-1;landing=.215;splash(.24);spray('land',player,.345);
   if(queuedJump)jump()
  }
 }
 boost=max(0,boost-dt);
 let paceTarget=cruise()+5.2*glide-4*loss;
 pace=lerp(pace,paceTarget,1-Math.exp(-dt*6));
 const old=meters;meters=min(finishLine,meters+dt*pace);
 if(reaches[zone+1]&&meters>=reaches[zone+1].at)enterReach();
 if(old<firstLight&&meters>=firstLight)sunriseRun();
 if(!mode&&old<80&&meters>=80&&lap===1)hint('لفّ على الجاموس، لا تنقز',1.74);
 if(!mode&&old<115&&meters>=115&&lap===1)hint('اتبع السمچ وعدّي من الفتحة',1.71);
 if(!mode&&old<48&&meters>=48&&lap===1)hint('اسحب لفوگ حتى تنقز فوق الحاجز',2.12);
 if(old<finishLine-100&&meters>=finishLine-100&&!attack)hint('باقي ١٠٠ متر للمضيف!',1.4);
 if(!mode&&old<duskEnd-85&&meters>=duskEnd-85)announce('دير بالك…','قربنا على تل حفيظ',1.82);
 if(mode){
  gap=max(0,gap-dt*(.68+1.21*danger()+min(.3,(lap-1)*.056)));
  pressure=lerp(pressure,1-gap/freeGap,1-Math.exp(-dt*5.7))
 }
 if(attack&&meters>attack.at+14&&!attack.final)attack=null;
 for(let i=firstUnresolved;i<course.length;i++){
  const e=course[i];
  if(e.at>meters+strikeLead)break;
  if(e.done)continue;
  if(e.type==='ambush'&&!e.warned)beginAmbush(e);
  if(e.type==='lamp'&&!e.warned&&e.at-meters<pace*1.32){
   e.warned=true;if(!attack)hint('انقز وخذ الفانوس!',1.38)
  }
  if(e.at<=meters)resolve(e)
 }
 while(firstUnresolved<course.length&&course[firstUnresolved].done)firstUnresolved++
 if((mode&&gap<=.0001)||(!mode&&health<1)){
  escapeTime=0;hintUntil=cueUntil=0;view('lost');melody('lost')
 }else if(meters>=finishLine){
  escapeTime=0;hintUntil=0;view('home');announce('وصلنا للمضيف!','عبرت تل حفيظ بسلام',1.33);melody('win')
 }
}


cv.addEventListener('pointerdown',e=>{
 if(state!=='run'||countdown>0||down||e.button>0)return;
 down={id:e.pointerId,x:e.clientX,y:e.clientY,dir:0,moved:false,jumped:false};
 cv.setPointerCapture?.(e.pointerId)
});
function gesture(e){
 if(!down||e.pointerId!==down.id)return;
 let dx=e.clientX-down.x,dy=e.clientY-down.y,dir=Math.sign(dx);
 if(!down.jumped&&dy>clamp(.034*H,18,32)&&dy>abs(dx)*.93){
  useNet();down.jumped=down.moved=true;down.x=e.clientX;down.y=e.clientY;return
 }
 if(!down.jumped&&dy< -clamp(.024*H,14,23)&&-dy>abs(dx)*.82){
  jump();down.jumped=down.moved=true;down.x=e.clientX;down.y=e.clientY;return
 }
 const threshold=down.dir===dir?clamp(pitch*.63,45,96):clamp(pitch*.117,11,20);
 if(!down.jumped&&abs(dy)>abs(dx)*.92)return;
 if(abs(dx)>=threshold){
  steer(focusLane+dir);
  down.dir=dir;down.x=e.clientX;down.y=e.clientY;down.moved=true
 }
}
cv.addEventListener('pointermove',gesture);
cv.addEventListener('pointerup',e=>{
 if(!down||e.pointerId!==down.id)return;
 gesture(e);
 if(!down.moved)steer((e.clientX-W/2)/pitch);
 down=null
});
function release(e){if(down?.id===e.pointerId)down=null}
cv.addEventListener('pointercancel',release);cv.addEventListener('lostpointercapture',release);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(countdown>0&&state==='run'&&['Space','Enter','ArrowUp','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW'].includes(e.code)){
  e.preventDefault();if(!e.repeat)go();return
 }
 if(e.code==='Escape'||e.code==='KeyP'){
  if(e.repeat)return;
  if(state==='shop'){exitShop();return}
  if(state==='paused')resume();else if(state==='run')pause();else if(state==='help'||state==='end')reset();return
 }
 if(state==='run'){
  if(['ArrowRight','KeyD','ArrowLeft','KeyA','ArrowDown','KeyS','Space','ArrowUp','KeyW'].includes(e.code)){
   e.preventDefault();if(e.repeat)return;
   if(['ArrowDown','KeyS'].includes(e.code))useNet();
   else if(['Space','ArrowUp','KeyW'].includes(e.code))jump();
   else steer(focusLane+(['ArrowRight','KeyD'].includes(e.code)?1:-1))
  }
 }else if(!e.repeat&&document.activeElement?.tagName!=='BUTTON'&&['Enter','Space'].includes(e.code)){
  e.preventDefault();if(state==='menu')depart();else if(['paused','end','help'].includes(state))buttonFn?.()
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();if(audioCtx)audioCtx.suspend().catch(()=>{})}
 else{prev=performance.now();soundSetup()}
});
$('play').onclick=()=>depart();$('challenge').onclick=()=>depart(false);$('help').onclick=instructions;
$('hold').onclick=pause;$('back').onclick=reset;$('okay').onclick=()=>buttonFn?.();

function tick(dt){
 if(['paused','end','help','shop'].includes(state))return;
 if(countdown>0&&state==='run'){
  clock+=dt;row+=dt*.91;cinema=lerp(cinema,1,1-Math.exp(-dt*1.55));
  countdown=max(0,countdown-dt);if(countdown<1e-7)countdown=0;
  if(countdown===0)go();
  else{
   setText('seconds',numbers(Math.ceil(countdown)));
   $('departure').style.setProperty('--count',String(countdown%1))
  }
  return
 }
 age+=dt;clock+=dt;
 const running=state==='run',home=state==='home',lost=state==='lost',menu=state==='menu';
 if(running)travel(dt);
 // Keep the scene at its fractional position during pauses and losses.
 // A 160 metre crossfade straddles each milestone, including in the continuous chase.
 if(running){
  let target=zone;
  if(zone<4)target+=smooth(-87,73,meters-reaches[zone+1].at);
  if(zone>launchZone&&meters<reaches[zone].at+73)
   target=zone-1+smooth(-87,73,meters-reaches[zone].at);
  scene=target
 }
 let targetChase=smooth(2,3,scene)*(1-smooth(firstLight-45,firstLight,meters));
 if(home||lost){
  escapeTime+=dt;
  if(home){
   targetChase=0;hero=smooth(.1,2.74,escapeTime);
   focusLane=0;
   if(escapeTime>2.84){end(true);return}
  }else{
   pressure=lerp(pressure,1,1-Math.exp(-dt*7));
   if(escapeTime>.88){end(false);return}
  }
  lift=max(0,lift-dt*4);pace=max(0,pace-dt*(lost?29:8));boost=0
 }
 if(menu){hero=0;focusLane=0;targetChase=0}
 const drift=(a,b,s)=>a+(b-a)*(1-Math.exp(-s*dt));
 chaseMix=drift(chaseMix,targetChase,menu?4:6);
 if(abs(chaseMix-targetChase)<.0005)chaseMix=targetChase;
 cinema=drift(cinema,menu?0:1,4);
 glide=drift(glide,boost>0?1:0,9);
 // Exact critically damped steering preserves momentum when the player reverses.
 const freq=31,dx=player-focusLane,z=(vx+dx*freq)*dt,atten=Math.exp(-freq*dt);
 player=focusLane+(dx+z)*atten;vx=(vx-z*freq)*atten;
 tilt=drift(tilt,clamp(vx*.107,-1,1),18);
 if(menu){player=.044*sin(clock*.83);tilt=0;vx=0}
 let velocity=menu?.268:pace*.118;
 forward+=dt*velocity;row+=dt*(menu?2.16:3.35+.19*pace);
 landing=max(0,landing-dt);loss=max(0,loss-dt);cast=max(0,cast-dt);
 for(let i=fx.length-1;i>=0;i--){if((fx[i].age+=dt)>=fx[i].life)fx.splice(i,1)}
 if(menu)return;
 ghost=drift(ghost,mode&&!home?smooth(.3,2.09,stageAge):0,home?3.5:5);
 if(running||home)music()
}
function animate(dt){
 const steps=countdown>0&&dt<=countdown?1:Math.ceil(dt*90);
 for(let i=0;i<steps;i++)tick(dt/steps);
 if(state==='run'||state==='home'||state==='lost'){
  if(age>=cueUntil)$('cue').classList.remove('on');
  if(age>=hintUntil)setVisible('hint',false);
  readings()
 }
}
addEventListener('resize',()=>mustPaint=true);
function draw(time){
 if(state==='shop'&&!easeLess&&time-marketFrame>49){shopCanvas(time*.001);marketFrame=time}
 const elapsed=prev?max(0,(time-prev)/1000):0;
 const dt=countdown>0?min(countdown,elapsed):min(.13,elapsed);
 const idle=state==='end'||state==='paused'||state==='help'||state==='shop';
 if(state==='menu'&&!mustPaint&&dt<.028){requestAnimationFrame(draw);return}
 prev=time;
 if(!idle||lastView!==state||mustPaint){
  if(state==='run'&&dt>.036)slow++;else slow=max(0,slow-1);
  if(slow>16){
   marshView?.reduce();
   if(cv.width*cv.height>565000){pixelBudget=max(535000,round(cv.width*cv.height*.76));fit()}
   slow=0
  }
  animate(dt);paint();mustPaint=false;lastView=state
 }
 requestAnimationFrame(draw)
}
// Begin the soundtrack before any of the scenery finishes loading.
if(!document.hidden)soundSetup();
window.addEventListener('pageshow',event=>{
 if(event.persisted&&!document.hidden)soundSetup()
});
// BOOT
const portrait=new Image();
portrait.src='farmer.webp';
Promise.all([document.fonts.ready,portrait.decode().then(()=>{
 art.originalRower=sheet(384,420,g=>g.drawImage(portrait,0,0,384,420))
}).catch(()=>{})]).then(()=>{
 prep();prepareWater();ready=true;view('menu');setText('startTxt','ابدأ الرحلة');$('play').disabled=false;$('challenge').disabled=false;$('marketBtn').disabled=false;requestAnimationFrame(draw)
}).catch(err=>{console.error(err);setText('startTxt','أعد التحميل');$('play').disabled=false;$('play').onclick=()=>location.reload()})
