(() => {
'use strict';
const root=document.documentElement;
const $=(q,e=document)=>e.querySelector(q);
const all=(q,e=document)=>Array.from(e.querySelectorAll(q));
const save=(key,value)=>{try{localStorage.setItem('ah:'+key,value)}catch{}};
const stored=key=>{try{return localStorage.getItem('ah:'+key)}catch{return null}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const moving=()=>!reduced.matches && root.dataset.motion!=='off';
const en=()=>root.lang==='en';
const pick=(a,b)=>en()?b:a;
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
const shell=$('#shell'),drawer=$('#drawer'),player=$('#player'),tabs=all('[role=tab]');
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
  pressed('#motion',moving());pressed('#sound',sound);
  $('#motion').disabled=reduced.matches;
  $('#motion span').textContent=reduced.matches?pick('الحركة مخفّضة','Reduced motion'):pick('الحركة','Motion');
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
  $('.photo img').alt=$('.signature').getAttribute('aria-label');
  const alts=pick(['البئر قبل المطر','البئر بعد المطر','درج منارة لعبة صعود'],['The well before rain','The well after rain','The lighthouse staircase in Ascent']);
  all('.shot img').forEach((im,i)=>im.alt=alts[i]);
  $('#cli').placeholder=pick('ابحث أو اكتب help','Search or type help');
  document.title=pick('أبوالحسن عبدالهادي — مبرمج من ميسان','Abu Al-Hassan Abdulhadi — Programmer from Maysan');
  controls();
}
function language(){translate(pick('en','ar'));save('lang',root.lang)}
function theme(){
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  save('theme',root.dataset.theme);controls();if($('.photo.is-code'))drawASCII();
}
function motion(){
  if(reduced.matches)return;
  root.dataset.motion=moving()?'off':'on';save('motion',root.dataset.motion);controls();
}
$('#theme').onclick=theme;$('#lang').onclick=language;$('#motion').onclick=motion;
reduced.addEventListener('change',controls);
translate(stored('lang')==='en'?'en':'ar');
function status(text){
  $('#status').textContent=text;
  setTimeout(()=>$('#status').textContent='',2500);
}

// Only render the alternate portrait on request. No idle drawing loop.
const photo=$('.photo img'),canvas=$('#ascii');
function drawASCII(){
  const size=1560,cols=156,rows=104;
  const sample=document.createElement('canvas');
  sample.width=cols;sample.height=rows;
  const sampler=sample.getContext('2d');
  sampler.drawImage(photo,0,0,cols,rows);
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
    if(on){if(!photo.naturalWidth)await photo.decode();drawASCII()}
    $('.photo').classList.toggle('is-code',on);
    pressed('#print',on);$('#print span').textContent=on?'JPG':'ASCII';
    if(moving()&&(on||root.dataset.theme!=='dark'))(on?canvas:photo).animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],{duration:390,easing:'cubic-bezier(.25,.8,.3,1)'});
  }catch{status(pick('تعذّر عرض الصورة بالحروف','ASCII is unavailable'))}
};

// Native scrolling with one fast, interruptible ink wipe on explicit navigation.
const veil=$('#transition'), sections=all('main>section'),menuLinks=all('.bar nav a');
let trip=0,scrollPending=false;
function position(){
  scrollPending=false;$('.bar').classList.toggle('scrolled',scrollY>5);
  const last=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  let active='top';
  for(const el of sections)if(el.getBoundingClientRect().top<=innerHeight*.38)active=el.id;
  if(last)active='contact';
  for(const el of menuLinks){
    if(el.hash==='#'+active)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current');
  }
}
addEventListener('scroll',()=>{if(!scrollPending){scrollPending=true;requestAnimationFrame(position)}},{passive:true});
position();
function jump(target,record){
  if(target.tagName==='DETAILS')target.open=true;
  if(record&&location.hash!=='#'+target.id)history.pushState(null,'','#'+target.id);
  if(target.id==='top')scrollTo(0,0);else target.scrollIntoView({block:'start'});
  const focus=target.tagName==='DETAILS'?$('summary',target):target;
  if(!focus.hasAttribute('tabindex'))focus.setAttribute('tabindex','-1');
  focus.focus({preventScroll:true});
}
function go(target,record=true){
  const id=++trip;
  for(const a of veil.getAnimations({subtree:true}))a.cancel();
  veil.style.display='none';
  if(!moving()||Math.abs(target.getBoundingClientRect().top-$('.bar').offsetHeight)<3){jump(target,record);return}
  const side=target.getBoundingClientRect().top>0?1:-1;
  const at=p=>'translate3d(0,'+(side*p)+'%,0)';
  veil.style.display='block';
  const layers=all('div',veil);
  const sweep=(el,delay,start,end,ms)=>el.animate([{transform:at(start)},{transform:at(end)}],{delay,duration:ms,easing:'cubic-bezier(.72,.02,.24,1)',fill:'both'});
  sweep(layers[0],0,102,0,235);
  const cover=sweep(layers[1],60,102,0,228);
  cover.onfinish=()=>{
    if(id!==trip)return;
    jump(target,record);
    const finish=sweep(layers[0],70,0,-102,293);
    sweep(layers[1],0,0,-102,288);
    const clear=()=>{if(id===trip){veil.style.display='none';for(const a of veil.getAnimations({subtree:true}))a.cancel()}};
    finish.onfinish=clear;
  };
}
all('a[href^="#"]').forEach(link=>link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const target=document.getElementById(link.hash.slice(1));
  if(!target)return;e.preventDefault();drawer.close();go(target);
});
function direct(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('details')){target.open=true;target.scrollIntoView()}
}
addEventListener('hashchange',direct);direct();
if('IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      reveal.unobserve(entry.target);
      if(!moving())continue;
      const el=entry.target;
      if(el.matches('figure'))el.animate([{clipPath:'inset(0 0 65% 0)'},{clipPath:'inset(0)'}],{duration:660,easing:'cubic-bezier(.19,.84,.18,1)'});
      else el.animate([{transform:'translateY(35px)',opacity:.12},{transform:'none',opacity:1}],{duration:560,easing:'cubic-bezier(.16,.89,.23,1)'});
    }
  },{threshold:.08});
  all('.work-head,#drops figure,.letter,#services,#hello,.channels').forEach(el=>reveal.observe(el));
}

function select(tab){
  for(const t of tabs){
    const on=t===tab;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
    const panel=document.getElementById(t.getAttribute('aria-controls'));
    panel.hidden=!on;panel.classList.toggle('changed',on&&moving());
  }
}
tabs.forEach((t,i)=>{
  t.onclick=()=>select(t);
  t.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','End','Home'].includes(e.key))return;
    e.preventDefault();
    const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:1-i;
    tabs[n].focus();select(tabs[n]);
  };
});
$('#rain').oninput=e=>$('.compare').style.setProperty('--x',e.target.value+'%');
all('details').forEach(d=>d.ontoggle=()=>{if(d.open)all('details').forEach(o=>{if(o!==d)o.open=false})});
function show(dialog){if(!dialog.open)dialog.showModal()}
for(const d of dialogues){
  $('.close',d).onclick=()=>d.close();
  d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()};
}
$('#menu').onclick=()=>show(drawer);
all('.launch').forEach(link=>link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!player.showModal)return;
  e.preventDefault();
  const name=$('h3',link.closest('.project')).textContent;
  const frame=document.createElement('iframe');frame.src=link.getAttribute('href');frame.title=name;
  $('#project-name').textContent=name;$('#full').href=link.href;
  player.append(frame);show(player);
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
$('#sound').onclick=surf;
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
  ascii(){shell.close();jump($('#top'),true);$('#print').click()}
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
  tabs.forEach((tab,i)=>add(tab.textContent,i?'gm':'Quran',()=>{select(tab);go($('#projects'))}));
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
  if(e.key==='/'&&!dialogues.some(d=>d.open)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();terminal()}
});
})();
