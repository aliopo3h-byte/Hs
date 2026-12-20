// The prologue shares the traveller, sea and light with the live game.
window.createPrologue = function({muted, sound, ready}){
  const $=id=>document.getElementById(id);
  const scene=$('scene'), startMenu=$('start'), audio=$('words'), words=$('whisper');
  const skip=$('skip'), carry=$('carry'), ticker=$('ticker');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let draw=null, active=false, blocked=false, last=0, elapsed=0, raf=0;
  function volume(){ audio.muted=muted() }
  function finish(){
    if(!active)return;
    active=false;audio.pause();cancelAnimationFrame(raf);
    scene.hidden=carry.hidden=true;
    // Release the introduction buffer and its cached sky while the climb is active.
    draw=null;$('reelCanvas').width=1;$('reelCanvas').height=1;
    ready();
  }
  function tick(now){
    if(!active||blocked)return;
    elapsed+=Math.min(.24,Math.max(0,now-last)/1000);
    last=now;
    const t=Math.max(elapsed,audio.currentTime||0);
    if(t>=7.85 || audio.ended){finish();return}
    draw({intro:t/7.85, time:t, p:0, st:0, jump:0, duck:0, spd:0, raise:0,
      attack:-1, flash:0, strike:100, shake:0, lit:true, things:[], finish:792,
      env:{chapter:0,rain:0,snow:0}, beacon:0});
    ticker.style.transform='scaleX('+t/7.85+')';
    words.classList.toggle('speak',t>1.65&&t<6.7);
    raf=requestAnimationFrame(tick);
  }
  function play(){
    last=performance.now();skip.focus();
    audio.play().catch(()=>{}); // The caption and scene also work without sound.
    raf=requestAnimationFrame(tick);
  }
  function start(){
    if(active)return;
    active=true;blocked=false;elapsed=0;
    startMenu.inert=true;startMenu.classList.add('hide');scene.hidden=false;
    carry.hidden=true;words.textContent='ساعدني أصعد المنارة…';
    words.classList.remove('speak');
    if(!draw)draw=window.lanternScene($('reelCanvas'),()=>false,reduced);
    try{audio.currentTime=0}catch{}
    volume();play();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active&&!blocked){
      blocked=true;cancelAnimationFrame(raf);audio.pause();carry.hidden=false;
    }
  });
  skip.onclick=finish;
  carry.onclick=()=>{if(active&&blocked){carry.hidden=true;blocked=false;sound();play()}};
  window.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish()}});
  return {start,volume,get active(){return active}};
};
