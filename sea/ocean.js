'use strict';
(() => {
const $ = (s, within=document) => within.querySelector(s);
const all = (s, within=document) => Array.from(within.querySelectorAll(s));
const root=document.documentElement, main=$('main'), scenes=all('.scene');
const drawer=$('#drawer'), shell=$('#shell'), meter=$('#meter'), next=$('#next');
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const clamp=(x,max=1)=>Math.max(0,Math.min(max,x));
const depths=scenes.map(s=>Number(s.dataset.m));
let page=0, step=0, flow=false, trip=null, light=false, sound=false;
let live=get('hs-motion')===null?!prefersStill.matches:get('hs-motion')==='on';
let english=['#ar','#en'].includes(location.hash)?location.hash==='#en':get('lang')==='en';
const en={
  skip:'Skip navigation',homeLabel:'Abu Al-Hassan, home',brand:'Abu Al-Hassan',nav:'Sections',
  home:'Home',bio:'About',spec:'Expertise',work:'Work',reach:'Contact',terminal:'Terminal',
  role:'Programmer & cybersecurity specialist',first:'Abu Al-Hassan',last:'Abdulhadi',
  lead:'I build web apps and Telegram bots, and look for flaws before someone else finds them.',
  explore:'Explore my work',talk:'Get in touch',from:'It started in',to:'Maysan.',
  story:'I wrote my first line of code in 2017 in Maysan, Iraq. I started with websites, then moved into Telegram bots and application security.',
  idea:'I test each feature from two angles. Can people get things done easily? What happens when someone uses it in a way I never intended?',
  start:'First line of code',years:'Years of coding',build:'I build.',protect:'I test.',
  web:'Web development',webDesc:'I connect mobile-friendly interfaces to servers and databases, then test the whole journey from the first page to the final order.',
  bot:'Telegram bots',botDesc:'I turn repetitive tasks into short conversations. My bots take requests, store them in a database and notify your team.',
  security:'Cybersecurity & penetration testing',secDesc:'With permission, I test web apps, document the impact of each finding and deliver a prioritized plan for fixing it.',
  try:'Try it',yourself:'yourself.',drops:'A Hundred Drops',experience:'Interactive experience',
  dropsDesc:'Each prayer for forgiveness brings rain. In a hundred drops, dry land grows into a garden.',openDrops:'Open A Hundred Drops in a new tab',
  game:'Browser game',ascent:'Ascent',ascentDesc:'One flame, six levels. Climb the spiral stairs to light the beacon.',openGame:'Play Ascent in a new tab',
  question:'Have an',concept:'idea?',brief:'Tell me what you want to build and who will use it. We can figure out the first step together.',
  tg:'Telegram',wa:'WhatsApp',ig:'Instagram',menu:'Menu',close:'Close',diveNav:'Diving stops',
  sound:'Ocean sound',hint:'Enter a command or find a section. Try sonar to explore the depths.',search:'Command or search',run:'Run'
};
const labels=all('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
const phrases=all('[data-t]').map(el=>[el,el.textContent]);
const pick=(ar,en)=>english?en:ar;
const ids=scenes.map(s=>'#'+s.id), services=all('details');
const names=()=>all('#chapters a').map(a=>a.textContent);
const zones=()=>pick(['السطح','الشفق','التيارات','الأعماق','القاع'],['Surface','Twilight','Currents','Depths','Seabed']);
$('#age').textContent=Math.max(1,new Date().getFullYear()-2017)+'+';
const label=(el,s)=>{el.setAttribute('aria-label',s);el.title=s};
function controls(){
  label($('#theme'),light?pick('الوضع الليلي','Dark theme'):pick('الوضع النهاري','Light theme'));
  $('#theme use').setAttribute('href',light?'#moon':'#sun');
  label($('#motion'),live?pick('إيقاف الحركة','Turn off motion'):pick('تشغيل الحركة','Turn on motion'));
  $('#motion use').setAttribute('href',live?'#pause':'#play');
  $('#motion').setAttribute('aria-pressed',String(live));
  label($('#sound'),sound?pick('كتم صوت البحر','Mute the sea'):pick('تشغيل صوت البحر','Play ocean sound'));
  $('#sound').setAttribute('aria-pressed',String(sound));
}
function translate(){
  root.lang=english?'en':'ar';root.dir=english?'ltr':'rtl';
  phrases.forEach(([el,ar])=>el.textContent=english?en[el.dataset.t]:ar);
  labels.forEach(([el,ar])=>el.setAttribute('aria-label',english?en[el.dataset.label]:ar));
  document.title=pick('أبوالحسن عبدالهادي | البرمجة والأمن السيبراني','Abu Al-Hassan Abdulhadi | Programming & Cybersecurity');
  $('#lang').textContent=pick('EN','ع');$('#lang').lang=pick('en','ar');
  label($('#lang'),pick('English','العربية'));
  $('.scope img').alt=pick('أبوالحسن عبدالهادي','Abu Al-Hassan Abdulhadi');
  $('#drawer nav').replaceChildren(...all('#chapters a').map(a=>a.cloneNode(true)));
  controls();indicate(page);
}
function language(){
  stopTrip();english=!english;save('lang',english?'en':'ar');translate();
  if(/^#(ar|en)$/.test(location.hash))anchor(page);
  requestAnimationFrame(measure);
}
function palette(nightOff){
  light=nightOff;root.toggleAttribute('data-light',light);controls();
  $('meta[name=theme-color]').content=light?'#e4f6ff':'#020b16';
}
function theme(){
  const apply=()=>{palette(!light);save('theme',light?'light':'dark')};
  if(!document.startViewTransition||!live||trip){apply();return}
  document.startViewTransition(apply).ready.then(()=>{
    const r=$('#theme').getBoundingClientRect();
    root.animate({clipPath:['circle(0 at '+(r.x+20)+'px '+(r.y+20)+'px)','circle(150vmax at '+(r.x+20)+'px '+(r.y+20)+'px)']},
      {duration:580,easing:'cubic-bezier(.6,0,.2,1)',pseudoElement:'::view-transition-new(root)'});
  }).catch(()=>{});
}
function motion(value){
  live=value;root.classList.toggle('live',live);root.classList.toggle('paused',!live);
  if(!live)stopTrip();controls();
}
function toggleMotion(){motion(!live);save('hs-motion',live?'on':'off')}
$('#motion').onclick=toggleMotion;$('#lang').onclick=language;$('#theme').onclick=theme;
prefersStill.addEventListener('change',e=>motion(!e.matches));
function indicate(n){
  page=n;
  all('#chapters a,#drawer nav a,.soundings a').forEach(a=>{
    if(a.hash===ids[n])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  const back=n===scenes.length-1;
  next.href=ids[back?0:n+1];next.classList.toggle('back',back);
  $('span',next).textContent=back?pick('إلى السطح','Surface'):n===0?pick('اسحب للغوص','Scroll to dive'):names()[n+1];
  $('#zone').textContent=zones()[n];
}
function depth(m){meter.textContent=String(Math.round(m)).padStart(4,'0')}
// Draw the quiet layers once. Their drift runs as a CSS transform, without a render loop.
function paint(){
  const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,1.5);
  function surface(id){
    const c=$(id);c.width=w*d;c.height=h*d;
    const g=c.getContext('2d');g.scale(d,d);return g;
  }
  const p=surface('#particles');
  let seed=1403;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<Math.min(470,w*.32);i++){
    const x=rand()*w,y=rand()*h,r=.34+rand()*.98;
    p.fillStyle='rgba(132,227,255,'+(.1+rand()*.51)+')';
    if(i%12===0){p.font='10px monospace';p.fillText(rand()>.5?'1':'0',x,y)}
    else{p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.fill()}
  }
  const g=surface('#terrain');
  for(let i=0;i<54;i++){
    const z=1-i/57;g.beginPath();
    for(let x=-2;x<w+3;x+=4){
      const u=x/w;
      const y=h*(.58+.004*i+.13*Math.sin(u*6+i*.062)+.053*Math.sin(17*u+.05*i)+.15*z);
      g.lineTo(x,y);
      if((x+i*2)%32===0){g.fillStyle='#3bdfff55';g.fillRect(x,y,1.7,1.7)}
    }
    g.strokeStyle='rgba(28,209,255,'+(.05+z*.22)+')';g.lineWidth=.75;g.stroke();
  }
}
// The camera travels through a 3D field of glyphs only while changing chapters.
const canvas=$('#tunnel'), warp=$('.warp'), context=canvas.getContext('2d');
const stars=Array.from({length:350},(_,i)=>{
  const angle=i*2.399963, r=.05+Math.random()*.84;
  return [Math.cos(angle)*r,Math.sin(angle)*r,Math.random()*1.9,['01','{ }','//','<>','10','[]','=>','0x','$_','();'][i%10]];
});
function tunnel(t,sign){
  if(!context)return;
  const g=context,w=canvas.width,h=canvas.height,k=Math.max(w,h),rush=Math.sin(Math.PI*t)**2;
  g.clearRect(0,0,w,h);
  g.save();g.translate(w*.5,h*.5);g.rotate(sign*(t-.5)*.56);
  const phase=sign*t*t*(3-2*t)*2.4;
  g.strokeStyle='#69edff';g.lineWidth=1.25;
  for(let i=0;i<(w>800?350:206);i++){
    const [x,y,z0,s]=stars[i], z=(z0+4-phase)%1.9+.055;
    const X=x*k/z,Y=y*k/z;
    if(Math.abs(X)>w*.8||Math.abs(Y)>h*.8)continue;
    g.globalAlpha=clamp((2-z)*.67+.1)*rush;
    if(i%3===0){
      g.fillStyle=i%2?'#57eeff':'#f0ffff';g.font=(Math.round(Math.min(44,16/z)))+'px monospace';
      g.fillText(s,X,Y);
    }else{
      const m=1-sign*(.04+.35*rush)/(1+z);
      g.beginPath();g.moveTo(X,Y);g.lineTo(X*m,Y*m);g.stroke();
    }
  }
  g.restore();
}
function voyage(time){
  if(!trip)return;
  const {to,sign,start,duration,origin}=trip,t=clamp((time-start)/duration);
  const f=t*t*(3-2*t);
  depth(origin+(depths[to]-origin)*f);
  tunnel(t,sign);if(t<1)trip.frame=requestAnimationFrame(voyage);else stopTrip();
}
function stopTrip(){
  if(!trip)return;
  cancelAnimationFrame(trip.frame);
  trip.effects.forEach(a=>a.cancel());trip=null;
  warp.classList.remove('on');root.classList.remove('moving');
  scenes.forEach(s=>s.classList.remove('exiting'));depth(depths[page]);
}
function transition(to){
  if(to===page)return;
  const origin=Number(meter.textContent),from=page,interrupted=!!trip;
  stopTrip();indicate(to);
  const prev=scenes[from],scene=scenes[to];
  prev.inert=true;prev.classList.remove('active');scene.inert=false;scene.classList.add('active');
  if(!live||flow||document.hidden||!scene.animate){depth(depths[to]);return}
  const sign=to>from?1:-1,duration=interrupted?610:to===4||from===0?1110:960;
  trip={from,to,sign,origin,start:performance.now(),duration,effects:[]};
  const anim=(node,frames,delay,span,easing='cubic-bezier(.18,.79,.19,1)')=>{
    trip.effects.push(node.animate(frames,{duration:span*duration,delay:delay*duration,easing,fill:'both'}));
  };
  const easeIn='cubic-bezier(.58,.01,.94,.6)';
  root.classList.add('moving');prev.classList.add('exiting');warp.classList.add('on');
  const ratio=Math.min(1.35,1400/innerWidth,1300/innerHeight);
  canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;
  try{
    anim(prev,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY('+(-sign*24)+'%) scale('+(sign>0?1.55:.74)+') rotate('+(-sign*4)+'deg)'}],0,.44,easeIn);
    anim(scene,[{opacity:0},{opacity:1}],.29,.25,'linear');
    anim($('.world',scene),[{transformOrigin:'33% 48%',scale:sign>0?'1.6':'.81',translate:'0 '+(sign*22)+'%',rotate:sign*5+'deg'},{transformOrigin:'33% 48%',scale:'1',translate:'0 0',rotate:'0deg'}],.26,.73);
    const art=$('.art',scene);
    if(art)anim(art,[{transform:'perspective(880px) translateZ(-450px) rotateY(65deg)',opacity:0},{transform:'none',opacity:1}],.36,.6);
    all('.beat',scene).forEach((el,i)=>{
      const project=el.classList.contains('project');
      const pose=project?'perspective(980px) translateY(24%) rotateY('+(i%2?42:-42)+'deg) scale(.82)':'translateY('+(sign*65)+'px) skewX('+(-sign*7)+'deg)';
      anim(el,[{opacity:0,transform:pose},{opacity:1,transform:'none'}],.36+i*.037,.45);
    });
    all('i',warp).forEach((line,i)=>{
      const y=sign*65,skew=sign*(to%2?11:-12);
      anim(line,[{transform:'translateY('+y+'vh) rotate('+skew+'deg)'},{transform:'translateY('+(-y)+'vh) rotate('+skew+'deg)'}],.17+.044*i,.48,'cubic-bezier(.6,0,.34,1)');
    });
    pulse(sign);trip.frame=requestAnimationFrame(voyage);
  }catch(e){stopTrip();console.warn(e)}
}

// Native snap positions remain independent of the stage and its animations.
function anchor(n){
  if(location.hash!==ids[n]&&(location.hash||n))try{history.replaceState(null,'',ids[n])}catch{}
}
function adjust(){
  scenes.forEach((s,i)=>{s.inert=!flow&&i!==page;s.classList.toggle('active',i===page)});
}
function go(n){
  if(n<0||n>=scenes.length)return;
  $('dialog[open]')?.close();
  if(flow)scenes[n].scrollIntoView({behavior:live?'smooth':'instant'});
  else {main.scrollTo({top:n*step,behavior:'instant'});transition(n);anchor(n)}
}
function link(hash){
  let n=ids.indexOf(hash);
  const service=services.find(s=>'#'+s.id===hash);
  if(service){services.forEach(s=>s.open=s===service);n=2}
  if(hash==='#journey')n=1;
  if(n>=0){go(n);return true}
  return false;
}
function scrolled(){
  if(flow||!step)return;
  const x=clamp(main.scrollTop/step,4),n=Math.round(x);
  if(n!==page&&Math.abs(x-page)>.54)transition(n);
  if(Math.abs(x-n)<.002)anchor(n);
}
function linearScroll(){
  if(!flow)return;
  let n=0;
  scenes.forEach((el,i)=>{if(el.getBoundingClientRect().top<=innerHeight*.5)n=i});
  if(n!==page){indicate(n);depth(depths[n]);anchor(n)}
}
function measure(){
  const needs=innerHeight<520||all('.layout').some(el=>el.offsetHeight>innerHeight+2);
  const change=flow!==needs;
  if(change){stopTrip();flow=needs;root.classList.toggle('flow',flow);adjust()}
  if(!flow){
    if(step!==main.clientHeight||change){step=main.clientHeight;main.scrollTop=page*step}
  }else if(change)scenes[page].scrollIntoView({behavior:'instant'});
}
let resizeID;
function resize(){
  clearTimeout(resizeID);resizeID=setTimeout(()=>{measure();paint()},105);
}
main.addEventListener('scroll',scrolled,{passive:true});
addEventListener('scroll',linearScroll,{passive:true});
addEventListener('resize',resize);
addEventListener('hashchange',()=>{
  if(/^#(en|ar)$/.test(location.hash)){if(english!==(location.hash==='#en'))language()}
  else link(location.hash);
});
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(link(a.hash))e.preventDefault();
});
services.forEach(s=>s.addEventListener('toggle',()=>{
  if(s.open){
    services.forEach(other=>{if(s!==other)other.open=false});
    if(page===2&&live&&s.animate)$('p',s).animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
  }
  requestAnimationFrame(measure);
}));
// Optional surf: filtered, slowly modulated noise generated on the device.
let audio,gain;
function pulse(sign){
  if(!sound||!gain)return;
  const t=audio.currentTime,osc=audio.createOscillator(),env=audio.createGain();
  osc.frequency.setValueAtTime(sign>0?490:170,t);
  osc.frequency.exponentialRampToValueAtTime(sign>0?98:660,t+.5);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.065,t+.12);
  env.gain.exponentialRampToValueAtTime(.0001,t+.8);
  osc.connect(env).connect(gain);osc.start(t);osc.stop(t+.82);
}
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
  root.classList.toggle('dormant',document.hidden);
  if(document.hidden){stopTrip();audio?.suspend()}else if(sound)audio.resume();
});
// The command palette accepts only the local actions listed here. No evaluation.
function show(d){
  d.showModal();
  if(live&&d.animate)d.animate([{opacity:0,transform:'translateY(14px) scale(.96)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
}
all('dialog').forEach(d=>{
  $('.close',d).onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
});
$('#menu').onclick=()=>show(drawer);
const input=$('#cli'),log=$('#log'),choices=$('#choices');
function print(text,cmd=false){
  const line=document.createElement('div');line.dir=cmd?'ltr':'auto';line.textContent=text;
  if(cmd)line.className='typed';
  log.append(line);while(log.children.length>28)log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;
}
const commands={
  help(){print(Object.keys(commands).join(' · '),true)},
  whoami(){print($('#name').textContent+' — '+$('[data-t=role]').textContent);print($('[data-t=story]').textContent)},
  services(){services.forEach(s=>print($('summary span',s).textContent))},
  projects(){all('.project h3').forEach(h=>print(h.textContent))},
  contact(){all('.channels a').forEach(a=>print($('span',a).textContent+'  \u2066'+$('bdi',a).textContent+'\u2069'))},
  scan(){['443/tcp    web-dev','8443/tcp   telegram-bot','31337/tcp  security'].forEach(s=>print(s+'   open',true))},
  sonar(){depths.forEach((n,i)=>print(String(n).padStart(4,'0')+' m  /  '+names()[i],true))},
  theme,lang:language,motion:toggleMotion,sound:surf,
  clear(){log.replaceChildren()}
};
function run(raw){
  const c=raw.trim().toLowerCase();
  if(!c)return;
  input.value='';
  if(Object.hasOwn(commands,c)){print('$ '+c,true);commands[c]()}
  else if($('button',choices)){$('button',choices).click()}
  else print(pick('أمر غير معروف. جرّب help.','Unknown command. Try help.'));
  list();if(shell.open)input.focus();
}
function action(name,kind,fn){
  const b=document.createElement('button');b.type='button';b.textContent=name;
  if(kind){const k=document.createElement('small');k.textContent=kind;b.append(k)}
  b.onclick=fn;return b;
}
function list(){
  choices.replaceChildren();const q=input.value.trim().toLowerCase();
  function add(name,kind,f,key=''){
    if(!q||(name+' '+key).toLowerCase().includes(q))choices.append(action(name,kind,()=>{shell.close();f()}));
  }
  names().forEach((name,i)=>add(name,String(depths[i])+' m',()=>go(i),scenes[i].id));
  services.forEach(s=>add($('summary span',s).textContent,pick('تخصّص','Service'),()=>link('#'+s.id)));
  all('.project,.channels a').forEach(a=>add($('h3',a)?.textContent||$('span',a).textContent,'↗',()=>a.click()));
  add(pick('تبديل المظهر','Switch theme'),'theme',theme,'theme');
  add(pick('English','العربية'),'lang',language,'lang');
  add($('#motion').title,'motion',toggleMotion,'motion');
  add($('#sound').title,'sound',surf,'sound');
  choices.scrollTop=0;
}
for(const c of ['whoami','services','projects','contact','sonar','help','clear']){
  $('#commands').append(action(c,'',()=>run(c)));
}
$('#prompt').onsubmit=e=>{e.preventDefault();run(input.value)};
input.oninput=list;
function terminal(){
  if(shell.open){shell.close();return}
  drawer.close();input.value='';list();show(shell);input.focus();
}
$('#command').onclick=terminal;
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();terminal();return;
  }
  if(shell.open){
    const bs=all('button',choices),i=bs.indexOf(document.activeElement);
    if(e.key==='ArrowDown'){e.preventDefault();(bs[i+1]||bs[0]||input).focus()}
    if(e.key==='ArrowUp'){e.preventDefault();(bs[i-1]||input).focus()}
    return;
  }
  if(drawer.open||e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||flow)return;
  if(e.key==='/'){e.preventDefault();terminal();return}
  const nav={ArrowDown:page+1,ArrowUp:page-1,PageDown:page+1,PageUp:page-1,Home:0,End:4};
  if(Object.hasOwn(nav,e.key)){e.preventDefault();go(nav[e.key])}
});
const initial=location.hash;
page=initial==='#journey'?1:initial.startsWith('#svc-')?2:Math.max(0,ids.indexOf(initial));
if(initial.startsWith('#svc-'))services.forEach(s=>s.open=initial==='#'+s.id);
palette(get('theme')==='light');motion(live);translate();
root.classList.add('enhanced');adjust();depth(depths[page]);measure();paint();
document.fonts.ready.then(measure);
if('ResizeObserver' in window){
  const observer=new ResizeObserver(()=>requestAnimationFrame(measure));
  all('.layout').forEach(l=>observer.observe(l));
}
if(live&&scenes[page].animate){
  all('.beat',scenes[page]).forEach((el,i)=>el.animate(
    [{opacity:0,transform:'translateY(52px)'},{opacity:1,transform:'none'}],
    {duration:680,delay:i*78,easing:'cubic-bezier(.17,.85,.2,1)',fill:'backwards'}));
}
})();
