// The media clock drives the cut. The game clock remains stopped until the reel ends.
window.createPrologue = function({muted,sound,ready}){
  const $=id=>document.getElementById(id);
  const scene=$('scene'),stage=$('start'),video=$('salute'),audio=$('words');
  const skip=$('skip'),carry=$('carry'),portrait=$('portrait'),ticker=$('ticker');
  let media=null,blocked=false,raf=0,last=0,progress=0,generation=0;
  function volume(){video.muted=audio.muted=muted()}
  function finish(){
    if(!media)return;
    generation++;
    cancelAnimationFrame(raf);
    media=null;video.pause();audio.pause();
    scene.hidden=carry.hidden=true;
    ready();
  }
  function play(){
    const id=++generation;
    last=performance.now();
    media.play().catch(err=>{
      if(id!==generation||!media||blocked)return;
      if(err.name==='NotAllowedError')hold();
      else fallback();
    });
  }
  function fallback(){
    if(!media||blocked)return;
    if(media===audio){finish();return}
    const pos=video.currentTime;
    video.pause();video.hidden=true;portrait.hidden=false;
    media=audio;
    try{audio.currentTime=pos}catch{}
    play();
  }
  function tick(now){
    if(!media||blocked)return;
    if(media.ended){finish();return}
    const t=media.currentTime;
    if(t!==progress){progress=t;last=now}
    if(now-last>6500)fallback();
    if(!media)return;
    ticker.style.transform='scaleX('+Math.min(1,t/(media.duration||7.833))+')';
    raf=requestAnimationFrame(tick);
  }
  function hold(){
    if(!media||blocked)return;
    blocked=true;cancelAnimationFrame(raf);media.pause();carry.hidden=false;carry.focus();
  }
  function resume(){
    if(!media||!blocked)return;
    blocked=false;carry.hidden=true;sound();play();skip.focus();
    raf=requestAnimationFrame(tick);
  }
  function start(){
    if(media)return;
    stage.inert=true;stage.classList.add('hide');scene.hidden=false;
    video.hidden=blocked=false;portrait.hidden=carry.hidden=true;
    media=video;volume();progress=0;ticker.style.transform='scaleX(0)';
    try{video.currentTime=0;audio.currentTime=0}catch{}
    // Play inline on the initiating tap so Safari can play the original soundtrack.
    skip.focus();play();raf=requestAnimationFrame(tick);
  }
  for(const clip of [video,audio]){
    clip.addEventListener('ended',()=>{if(media===clip&&!blocked)finish()});
    clip.addEventListener('error',()=>{if(media===clip)fallback()});
  }
  skip.onclick=finish;carry.onclick=resume;
  document.addEventListener('visibilitychange',()=>{if(media&&document.hidden)hold()});
  window.addEventListener('keydown',e=>{if(media&&e.key==='Escape'){e.preventDefault();finish()}});
  return {start,volume,get active(){return !!media}};
};
