(() => {
'use strict';
const root=document.documentElement;
const $=(q,e=document)=>e.querySelector(q);
const all=(q,e=document)=>Array.from(e.querySelectorAll(q));
const save=(key,value)=>{try{localStorage.setItem('ah:'+key,value)}catch{}};
const stored=key=>{try{return localStorage.getItem('ah:'+key)}catch{return null}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const moving=()=>root.dataset.motion==='on'||(!reduced.matches && root.dataset.motion!=='off');
const en=()=>root.lang==='en';
const pick=(a,b)=>en()?b:a;
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
const shell=$('#shell'),drawer=$('#drawer'),player=$('#player'),tabs=all('.spine');
const dialogues=all('dialog');
let audio,gain,sound=false;
const texts=all('[data-en]').map(el=>[el,el.innerHTML]);
const labels=all('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baghdad',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const clock=()=>{$('#clock').textContent=timeFormat.format(new Date())};
clock();
setInterval(()=>{if(!document.hidden)clock()},20000);
function controls(){
  pressed('#theme',root.dataset.theme==='dark');
  pressed('#motion',moving());pressed('#sound',sound);pressed('#listen',sound);
  pressed('#menu-motion',moving());
  $('#menu-motion span').textContent=moving()?pick('إيقاف الحركة','Motion off'):pick('تفعيل الحركة','Motion on');
  $('#motion span').textContent=pick('الحركة','Motion');
  for(const b of all('button[aria-label]'))b.title=b.getAttribute('aria-label');
  $('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--paper').trim();
}
function translate(lang){
  root.lang=lang;root.dir=en()?'ltr':'rtl';
  for(const [el,ar] of texts){
    if(en())el.textContent=el.dataset.en;else el.innerHTML=ar;
  }
  for(const [el,ar] of labels)el.setAttribute('aria-label',pick(ar,el.dataset.label));
  const btn=$('#lang');btn.textContent=pick('EN','عربي');btn.lang=pick('en','ar');
  btn.setAttribute('aria-label',pick('English','العربية'));
  $('.cover img').alt=pick('رسم لأبوالحسن عبدالهادي','Illustration of Abu Al-Hassan Abdulhadi');
  $('.photo img').alt=pick('أبوالحسن عبدالهادي بنجمتين ذهبيتين على عينيه','Abu Al-Hassan Abdulhadi with gold stars over his eyes');
  const alts=pick(['البئر قبل المطر','البئر بعد المطر','درج منارة لعبة صعود'],['The well before rain','The well after rain','The lighthouse staircase in Ascent']);
  all('.shot img').forEach((im,i)=>im.alt=alts[i]);
  $('#cli').placeholder=pick('ابحث أو اكتب help','Search or type help');
  document.title=pick('أبوالحسن عبدالهادي — مبرمج من ميسان','Abu Al-Hassan Abdulhadi — Programmer from Maysan');
  controls();
}
function language(){
  translate(pick('en','ar'));save('lang',root.lang);
  printFace(root.lang,moving());
  if(moving())play($('.signature'),[{opacity:0,clipPath:'inset(0 0 0 100%)'},{opacity:1,clipPath:'inset(0)'}],640);
}
function theme(){
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  save('theme',root.dataset.theme);controls();if($('.photo.is-code'))drawASCII();
}
function motion(){
  root.dataset.motion=moving()?'off':'on';save('motion',root.dataset.motion);controls();
  if(moving()){
    if(drawer.open)drawer.close();
    intro();
  }else{
    endIntro(false);cancelClips();stopNudge();followCover();
    if(drawer.open)drawer.close();
  }
}
$('#theme').onclick=theme;$('#lang').onclick=language;$('#motion').onclick=$('#menu-motion').onclick=motion;
const onPreference=()=>{controls();if(!moving()){endIntro(false);cancelClips();stopNudge()}};
if(reduced.addEventListener)reduced.addEventListener('change',onPreference);else reduced.addListener(onPreference);
translate(stored('lang')==='en'?'en':'ar');
function status(text){
  $('#status').textContent=text;
  setTimeout(()=>$('#status').textContent='',2500);
}

// Only render the alternate portrait on request. No idle drawing loop.
const photo=$('.photo img'),canvas=$('#ascii'),original=new Image();
function drawASCII(){
  const size=1560,cols=156,rows=104;
  const sample=document.createElement('canvas');
  sample.width=cols;sample.height=rows;
  const sampler=sample.getContext('2d');
  sampler.drawImage(original,0,0,cols,rows);
  const pixels=sampler.getImageData(0,0,cols,rows).data;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),glyphs=' .:;/+x%#8@';
  ctx.fillStyle=getComputedStyle(root).getPropertyValue('--ink').trim();
  ctx.font='bold 16px monospace';ctx.textBaseline='top';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const lum=pixels[4*(y*cols+x)];
    if(lum>230)continue;
    ctx.fillText(glyphs[Math.ceil((255-lum)/255*(glyphs.length-1))],x*10,y*15);
  }
}
$('#print').onclick=async()=>{
  const on=!$('.photo').classList.contains('is-code');
  try{
    if(on){
      // Sample the light background of the original photograph for a crisp character portrait.
      if(!original.naturalWidth){original.src='sea/abu-alhassan.jpg';await original.decode()}
      drawASCII();
    }
    $('.photo').classList.toggle('is-code',on);
    pressed('#print',on);$('#print span').textContent=on?'ART':'ASCII';
    if(moving()&&(on||root.dataset.theme!=='dark'))(on?canvas:photo).animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],{duration:390,easing:'cubic-bezier(.25,.8,.3,1)'});
  }catch{status(pick('تعذّر عرض الصورة بالحروف','ASCII is unavailable'))}
};

// Keep vertical scrolling native. Newsprint panels move only when they cross the viewport.
const sheet=$('#sheet'),veil=$('#transition'),sections=all('main>section'),links=all('#drawer nav a');
const cut='cubic-bezier(.73,.02,.21,1)',out='cubic-bezier(.18,.77,.22,1)';
const clips=new Map();
function play(el,frames,ms=700,delay=0,easing=out){
  if(!el?.animate)return;
  clips.get(el)?.cancel();
  const run=el.animate(frames,{duration:ms,delay,fill:'backwards',easing});
  clips.set(el,run);
  run.onfinish=run.oncancel=()=>{if(clips.get(el)===run)clips.delete(el)};
  return run;
}
function cancelClips(){for(const clip of clips.values())clip.cancel();clips.clear()}
const lettering=$('#lettering');
function printFace(face,transition){
  const old=lettering.dataset.face;
  lettering.dataset.face=face;
  const [latin,arabic]=all('svg',lettering);
  for(const el of [latin,arabic])clips.get(el)?.cancel();
  if(!transition||old===face)return;
  const [from,to]=face==='ar'?[latin,arabic]:[arabic,latin];
  play(from,[{visibility:'visible',transform:'translateY(0)'},{visibility:'visible',transform:'translateY(-120%) skewY(-6deg)'}],656,0,cut);
  play(to,[{transform:'translateY(125%) skewY(-6deg)'},{transform:'translateY(0)'}],747,45,cut);
}
lettering.onclick=()=>printFace(lettering.dataset.face==='ar'?'en':'ar',moving());

let introWatch,faceTimer,slideTimer,slideFrame,scrollLocked=false,fastForward=false;
const leadStrip=$('#top .strip');
function stopNudge(){
  clearTimeout(slideTimer);
  cancelAnimationFrame(slideFrame);
  if(scrollLocked){scrollLocked=false;leadStrip.classList.remove('dragging')}
}
function slideStrip(){
  if(!moving()||scrollY>12||drawer.open||document.hidden||leadStrip.classList.contains('dragging'))return;
  const unit=leadStrip.clientWidth/3,origin=leadStrip.scrollLeft;
  if(Math.abs(origin-unit)>5)return;
  scrollLocked=true;leadStrip.classList.add('dragging');
  const start=performance.now();
  const ease=x=>x*x*(3-2*x);
  const tick=now=>{
    const t=Math.min(1,(now-start)/2180);
    const amount=t<.36?ease(t/.36):t>.64?ease((1-t)/.36):1;
    leadStrip.scrollLeft=origin+unit*amount;
    if(t<1)slideFrame=requestAnimationFrame(tick);
    else stopNudge();
  };
  slideFrame=requestAnimationFrame(tick);
}
function endIntro(complete=true){
  const active=root.classList.contains('entering');
  clearTimeout(introWatch);
  root.classList.remove('entering','preflight');
  if(!active)return;
  scrollTo(0,0);followCover();
  if(!complete){printFace(root.lang,false);return}
  faceTimer=setTimeout(()=>printFace(root.lang,true),240);
  if(moving()&&!fastForward)slideTimer=setTimeout(slideStrip,1280);
}
function intro(){
  fastForward=false;
  clearTimeout(faceTimer);stopNudge();cancelClips();
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  scrollTo(0,0);
  printFace('en',false);
  leadStrip.scrollLeft=leadStrip.clientWidth/3;
  root.classList.remove('entering');
  void sheet.offsetWidth;
  root.classList.add('entering');
  root.classList.remove('preflight');
  clearTimeout(introWatch);
  introWatch=setTimeout(()=>endIntro(),2400);
}
sheet.addEventListener('animationend',event=>{if(event.animationName==='arrival'&&event.target===sheet)endIntro()});
$('#replay').onclick=()=>intro();
function interact(event){
  if(scrollLocked||slideTimer){stopNudge();slideTimer=0}
  if(!root.classList.contains('entering'))return;
  if(event.key==='Escape'||event.key==='Tab'){endIntro(false);return}
  if(!fastForward&&(event.type==='wheel'||event.type==='touchmove')){
    const opening=sheet.getAnimations?.().find(a=>a.animationName==='arrival');
    if(opening){opening.playbackRate=2.2;fastForward=true}
  }
}
for(const name of ['touchmove','wheel','keydown','pointerdown'])addEventListener(name,interact,{passive:true});
lettering.addEventListener('click',()=>clearTimeout(faceTimer));

function reveal(el){
  if(!moving()||!el.animate)return;
  const fx=el.dataset.effect;
  if(fx==='print'){
    play(el,[{clipPath:'inset(0 96% 0 0)'},{clipPath:'inset(0)'}],820,0,cut);
    play($('img',el),[{scale:'1.16'},{scale:'1'}],1130);
  }else if(fx==='split'){
    play(el,[{clipPath:'inset(46% 0 46% 0)'},{clipPath:'inset(0)'}],790,0,cut);
    play($('.studio-face',el),[{transform:'translateX(48%)'},{transform:'translateX(0)'}],760,30,cut);
    play($('.presscut',el),[{transform:'translateX(-48%)'},{transform:'translateX(0)'}],780,145,cut);
  }else if(fx==='banner'){
    play($('.block',el),[{transform:'translateX(-104%)'},{transform:'none'}],875,0,cut);
    play($('.stamp',el),[{transform:'translate(30%,25%) rotate(-32deg) scale(2.2)',opacity:0},{transform:'rotate(2deg) scale(.91)',opacity:1,offset:.73},{transform:'rotate(4deg) scale(1)',opacity:1}],590,465);
  }else if(fx==='fold'){
    if(folio.classList.contains('reading'))return;
    play($('.front',el),[{transform:'translateY(56px)',opacity:0},{transform:'none',opacity:1}],680);
    tabs.forEach((tab,i)=>play(tab,[{transform:innerWidth>700?'translateX(38vw)':'translateY(28vh)'},{transform:'none'}],720,95*i,cut));
  }else if(fx==='line'){
    play($('.type',el),[{transform:'translateY(115%) skewY(4deg)'},{transform:'translateY(0)'}],690,0,'cubic-bezier(.33,.02,.15,1)');
  }else if(fx==='row'){
    for(const [index,item] of all(':scope > .type',el).entries())
      play(item,[{transform:'translateX(-45%)',opacity:0},{transform:'none',opacity:1}],785,index*95);
  }else{
    play(el,[{clipPath:'inset(0 0 96% 0)',transform:'translateY(32px)'},{clipPath:'inset(0)',transform:'none'}],770,0,'cubic-bezier(.46,.02,.13,1)');
  }
}
function observePages(){
  if(!('IntersectionObserver' in window))return;
  const shown=new WeakSet();
  const enter=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting||shown.has(entry.target))continue;
      shown.add(entry.target);
      if(!root.matches('.entering,.preflight'))reveal(entry.target);
    }
  },{rootMargin:'0px 0px -4% 0px',threshold:0});
  const leave=new IntersectionObserver(entries=>{
    for(const e of entries)if(!e.isIntersecting)shown.delete(e.target);
  },{rootMargin:'95px 0px'});
  const editorial=[
    ['.cover, .sidecut, .photo','print'],['.collage','split'],
    ['.lines>div, .final-line','line'],['.banner','banner'],
    ['.lab, .copy>div:first-child','row'],['.folio','fold'],
    ['#journey,.sidebar,#services,.oval,#contact .strip,.channels','cut']
  ];
  for(const [query,effect] of editorial)for(const el of all(query)){
    el.dataset.effect=effect;enter.observe(el);leave.observe(el);
  }
}


const ticker=$('.ticker');
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>ticker.classList.toggle('running',entry.isIntersecting),{rootMargin:'100px'});
  observer.observe(ticker);
}else ticker.classList.add('running');
const strips=all('.strip');
for(const strip of strips){
  const center=()=>{strip.scrollLeft=strip.clientWidth/3};
  center();
  let startX=0,left=0,held=false,dragged=false;
  strip.addEventListener('pointerdown',e=>{
    stopNudge();
    dragged=false;
    if(e.pointerType!=='mouse'||e.button!==0)return;
    held=true;startX=e.clientX;left=strip.scrollLeft;
  });
  strip.addEventListener('pointermove',e=>{
    if(!held||!e.buttons)return;
    const dx=e.clientX-startX;
    if(!dragged&&Math.abs(dx)<5)return;
    if(!dragged){strip.setPointerCapture(e.pointerId);strip.classList.add('dragging');dragged=true}
    strip.scrollLeft=left-dx;
  });
  function release(){
    if(!held)return;
    held=false;
    if(!dragged)return;
    const step=strip.clientWidth/3;
    const dest=Math.round(strip.scrollLeft/step)*step;
    strip.classList.remove('dragging');strip.scrollTo({left:dest,behavior:moving()?'smooth':'instant'});
  }
  strip.addEventListener('pointerup',release);
  strip.addEventListener('pointercancel',release);
  strip.addEventListener('click',e=>{
    if(dragged&&e.detail){e.preventDefault();e.stopPropagation();dragged=false}
  },true);
}
const folio=$('.folio');
function select(tab){
  folio.classList.toggle('reading',!!tab);
  for(const t of tabs){
    const on=tab===t;
    const panel=document.getElementById(t.getAttribute('aria-controls'));
    t.setAttribute('aria-expanded',String(on));panel.hidden=!on;
    if(on&&moving()){
      play(panel,[{clipPath:innerWidth<=700?'inset(0 0 100% 0)':'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],705,0,cut);
      play($('figure',panel),[{transform:'scale(1.18)'},{transform:'scale(1)'}],820);
      play($('.words',panel),[{transform:'translateY(45px)',opacity:0},{transform:'none',opacity:1}],570,260);
    }
  }
}
const panelButton=id=>tabs.find(t=>t.getAttribute('aria-controls')===id);
function atTarget(target,record){
  if(record&&location.hash!=='#'+target.id)history.pushState(null,'','#'+target.id);
  const button=panelButton(target.id);
  if(button||target.id==='projects'){select(button);target=$('#projects')}
  if(target.tagName==='DETAILS')target.open=true;
  if(target.id==='top')scrollTo(0,0);
  else (button&&innerWidth<=700?button:target).scrollIntoView({block:'start'});
  const focus=button||(target.tagName==='DETAILS'?$('summary',target):target);
  if(!focus.hasAttribute('tabindex'))focus.setAttribute('tabindex','-1');
  focus.focus({preventScroll:true});
  return target;
}
const jump=atTarget;
for(const t of tabs)t.onclick=()=>{
  const opened=t.getAttribute('aria-expanded')==='true';
  const id=opened?'projects':t.getAttribute('aria-controls');
  if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
  select(opened?null:t);
  if(innerWidth<=700||Math.abs(folio.getBoundingClientRect().top-$('.bar').offsetHeight)>15){
    (innerWidth<=700&&!opened?t:folio).scrollIntoView({block:'start',behavior:moving()?'smooth':'instant'});
  }
};
const sun=$('#sun');
$('#sunset').oninput=e=>{
  const n=e.target.valueAsNumber/100;
  sun.setAttribute('cy',String(128-83*n));
  sun.setAttribute('cx',String(91+n*87));
  $('#light').style.setProperty('--sky','hsl('+(12+31*n)+' 60% '+(37+n*48)+'%)');
};
let serial=0;
const animate=(el,frames,duration,easing=cut,delay=0)=>el.animate(frames,{duration,easing,delay,fill:'backwards'}).finished.catch(()=>{});
const rise=[{transform:'translateY(-125%)'},{transform:'translateY(0)'}];
const paper=$('.menu-paper');
const stop=el=>el.getAnimations({subtree:true}).forEach(anim=>anim.cancel());
function openMenu(){
  stopNudge();++serial;stop(veil);veil.style.display='none';stop(drawer);
  const active=scrollY<$('#about').offsetTop-innerHeight*.2?'top':scrollY<$('#projects').offsetTop-innerHeight*.35?'about':'projects';
  for(const a of links)if(a.hash==='#'+active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  show(drawer);
  if(!moving())return;
  animate(paper,rise,610);
  links.forEach((a,i)=>animate(a,[{transform:'translateY(56%)',opacity:0},{transform:'none',opacity:1}],580,out,250+i*74));
}
async function closeMenu(target){
  const id=++serial;
  stop(drawer);
  if(moving()){
    const layer=$('#drawer nav');
    if(target){
      paper.classList.add('leaving');
      await animate(layer,[{opacity:1},{opacity:0,transform:'translateY(-10%)'}],125,out);
      if(id!==serial)return;
      layer.style.opacity="0";
    }
    await animate(paper,rise.slice().reverse(),505);
  }
  if(id!==serial)return;
  paper.classList.remove('leaving');
  $("#drawer nav").style.opacity="";
  drawer.close();
  if(target){
    const section=atTarget(target,true);
    if(moving())animate(section,[{opacity:0},{opacity:1}],395,out,115);
  }
}
async function go(target,record=true){
  endIntro(false);stopNudge();
  if(drawer.open){closeMenu(target);return}
  const id=++serial;
  stop(veil);veil.style.display='none';
  if(!moving()){atTarget(target,record);return}
  veil.style.display='flex';
  await animate(veil,rise,455);
  if(id!==serial)return;
  const section=atTarget(target,record);
  animate(section,[{opacity:.15},{opacity:1}],455,out,175);
  await animate(veil,rise.slice().reverse(),510);
  if(id===serial)veil.style.display='none';
}
all('a[href^="#"]').forEach(link=>link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const target=document.getElementById(link.hash.slice(1));
  if(!target)return;e.preventDefault();go(target);
});
function direct(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('details,.project,#projects'))atTarget(target,false);
}
addEventListener('hashchange',direct);direct();
$('#menu').onclick=openMenu;
drawer.oncancel=e=>{e.preventDefault();closeMenu()};
drawer.onclose=()=>{paper.classList.remove('leaving');$('#drawer nav').style.opacity=''};


$('#rain').oninput=e=>$('.compare').style.setProperty('--x',e.target.value+'%');
all('details').forEach(d=>d.ontoggle=()=>{if(d.open)all('details').forEach(o=>{if(o!==d)o.open=false})});
function show(dialog){if(!dialog.open)dialog.showModal()}
for(const d of dialogues){
  $('.close',d).onclick=()=>d===drawer?closeMenu():d.close();
  d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()};
}
all('.launch').forEach(link=>link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!player.showModal)return;
  e.preventDefault();
  const name=$('h3',link.closest('.project')).textContent;
  const frame=document.createElement('iframe');frame.src=link.getAttribute('href');frame.title=name;
  $('#project-name').textContent=name;$('#full').href=link.href;
  player.append(frame);show(player);if(moving())play(player,[{clipPath:'inset(49% 0)',transform:'scale(.93)'},{clipPath:'inset(0)',transform:'none'}],610,0,cut);
});
player.addEventListener('close',()=>{all('iframe',player).forEach(f=>f.remove())});
async function surf(){
  try{
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
      const src=audio.createBufferSource(),buf=audio.createBuffer(1,4*audio.sampleRate,audio.sampleRate),data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      src.buffer=buf;src.loop=true;
      const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=550;
      const lfo=audio.createOscillator(),wave=audio.createGain();lfo.frequency.value=.142;wave.gain.value=390;
      lfo.connect(wave).connect(low.frequency);src.connect(low).connect(gain);lfo.start();src.start();
    }
    if(!sound)await audio.resume();
    sound=!sound;gain.gain.setTargetAtTime(sound ? .34 : 0,audio.currentTime,.16);
    if(!sound)setTimeout(()=>{if(!sound)audio.suspend()},950);
    controls();
  }catch{sound=false;controls();$('#status').textContent=pick('يتعذر تشغيل الصوت','Audio is unavailable')}
}
$('#listen').onclick=$('#sound').onclick=surf;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)audio?.suspend();else{clock();if(sound)audio?.resume()}
});

// A small local command palette. It only runs the actions registered below.
const input=$('#cli'),choices=$('#choices'),log=$('#log');
function print(text){
  const line=document.createElement('div');line.dir='auto';line.textContent=text;log.append(line);
  if(log.childElementCount>15)log.firstChild.remove();
  log.scrollTop=log.scrollHeight;
}
const commands={
  help:()=>print(Object.keys(commands).join(' · ')),
  whoami:()=>print($('#journey').textContent),
  services:()=>print(all('summary').map(s=>s.textContent).join(' / ')),
  projects:()=>print(all('.project h3').map(s=>s.textContent).join(' / ')),
  contact:()=>print(all('.channels a').map(a=>$('span',a).textContent+'  '+$('bdi',a).textContent).join('\n')),
  theme,lang:language,motion,sound:surf,clear:()=>log.replaceChildren(),
  ascii(){shell.close();jump($('#printshop'),true);$('#print').click()}
};
function list(){
  choices.replaceChildren();
  const q=input.value.toLowerCase().trim();
  const add=(label,code,act)=>{
    if(q&&!(label+' '+code).toLowerCase().includes(q))return;
    const btn=document.createElement('button'),key=document.createElement('small');
    btn.textContent=label;key.textContent=code;btn.append(key);
    btn.onclick=()=>{shell.close();act()};choices.append(btn);
  };
  for(const el of sections)add(el.id==='top'?pick('البداية','Home'):$('h2',el).textContent,el.id,()=>go(el));
  tabs.forEach((tab,i)=>add($('b',tab).textContent,['Quran','gm','Maysan'][i],()=>go(document.getElementById(tab.getAttribute('aria-controls')))));
  for(const d of all('details'))add($('summary',d).textContent,d.id,()=>go(d));
  for(const a of all('.channels a'))add($('span',a).textContent,$('bdi',a).textContent,()=>a.click());
  add(pick('تبديل المظهر','Switch theme'),'theme',theme);
  add(pick('العرض بالحروف','Character portrait'),'ascii',commands.ascii);
  add(pick('اللغة','Language'),'lang',language);
  add($('#motion span').textContent,'motion',motion);
  add($('#sound span').textContent,'sound',surf);
}
function terminal(){
  if(player.open)return;
  if(shell.open){shell.close();return}
  drawer.close();input.value='';list();show(shell);input.focus();
}
$('#prompt').onsubmit=e=>{
  e.preventDefault();const q=input.value.toLowerCase().trim();
  if(q&&Object.hasOwn(commands,q)){print('$ '+q);commands[q]()}
  else if(choices.firstElementChild)choices.firstElementChild.click();
  else print(pick('جرّب help لعرض الأوامر.','Try help for a list of commands.'));
  input.value='';list();if(shell.open)input.focus();
};
input.oninput=list;
$('#command').onclick=$('#mobile-search').onclick=terminal;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();terminal();return}
  if(shell.open&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();const items=[input,...all('button',choices)];
    const index=items.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1);
    items[(index+items.length)%items.length].focus();return;
  }
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.toLowerCase()==='r'&&!dialogues.some(d=>d.open))intro();
  if(e.key==='/'&&!dialogues.some(d=>d.open)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();terminal()}
});
// Initial paint waits for the browser to show the page, including background tabs.
function start(){
  const onCover=(!location.hash||location.hash==='#top')&&(scrollY<12||performance.getEntriesByType('navigation')[0]?.type==='reload');
  if(onCover&&moving())intro();
  else{endIntro(false);printFace(root.lang,false)}
  observePages();
}
if(document.visibilityState==='hidden'){
  document.addEventListener('visibilitychange',function ready(){
    if(!document.hidden){document.removeEventListener('visibilitychange',ready);start()}
  });
}else start();
addEventListener('pageshow',e=>{
  if(e.persisted&&moving()&&scrollY<12&&(!location.hash||location.hash==='#top'))intro();
});

// The top headline rolls out of the frame at the reader's own pace.
const plate=$('#name');
let coverBottom=0,scheduled=false,painted=false;
function followCover(){
  scheduled=false;
  const y=Math.max(0,scrollY);
  if(!moving()||!y||y>=coverBottom||root.classList.contains('entering')){
    if(painted){lettering.style.removeProperty('transform');painted=false}
    return;
  }
  const amount=Math.min(1,y/coverBottom);
  lettering.style.transform='translate3d(0,'+(amount*26)+'%,0) scale('+(1+.21*amount)+')';
  painted=true;
}
function scrollCover(){
  if(scheduled||(!painted&&scrollY>=coverBottom))return;
  scheduled=true;
  requestAnimationFrame(followCover);
}
function measureCover(){coverBottom=plate.offsetTop+plate.offsetHeight;scrollCover()}
measureCover();
if('ResizeObserver' in window)new ResizeObserver(measureCover).observe($('#top'));
else addEventListener('resize',measureCover);
addEventListener('scroll',scrollCover,{passive:true});

})();
