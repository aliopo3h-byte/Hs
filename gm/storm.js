// The prologue runs on its own clock. It never spends a life or advances the timer.
window.createPrologue = function({muted,reduced,sound,rumble,tone,thunder,ready}){
  const $=id=>document.getElementById(id);
  const scene=$('scene'),stage=$('start'),video=$('salute'),audio=$('words'),skip=$('skip'),carry=$('carry');
  const portrait=$('portrait'),siege=$('siege'),fury=$('fury'),capt=$('caption'),ticker=$('ticker');
  const screen=$('rain'),ctx=screen.getContext('2d');
  let open=false,blocked=false,media=null,raf=0,phase=-1,elapsed=0,last=0,wait=0,clock=0,failed=false;
  function volume(){video.muted=audio.muted=muted()}
  function ensurePlay(o){
    if(!open||blocked||o!==media)return;
    o.play().catch(()=>{
      if(!open||blocked||media!==o)return;
      if(o===video)backup();else failed=true;
    });
  }
  function backup(){
    if(media!==video)return;
    video.pause();video.hidden=true;portrait.hidden=false;
    media=audio;wait=0;
    try{audio.currentTime=clock}catch{}
    ensurePlay(media);
  }
  function setShot(n){
    if(phase===n)return;
    phase=n;
    video.hidden=n!==0||media!==video;portrait.hidden=n!==0||media!==audio;
    siege.hidden=n!==1;fury.hidden=n!==2;
    if(n===0){tone('sine',91,47,4,.09);tone('sine',134,66,3,.035)}
    if(n===1){
      if(media)media.pause();media=null;
      thunder(0);tone('sine',110,38,2.7,.35);
      rumble('lowpass',380,1.3,.4);
    }
    if(n===2){
      rumble('bandpass',500,.64,.45);tone('triangle',103,29,1.3,.26);
    }
  }
  function weather(t){
    const W=screen.width,H=screen.height;
    ctx.clearRect(0,0,W,H);
    if(reduced)return;
    ctx.strokeStyle='rgba(205,236,255,.28)';ctx.lineWidth=.85;ctx.beginPath();
    for(let i=0;i<112;i++){
      const d=1+(i%5)*.35;
      const y=(t*.61*d+i*.7413)%1;
      const x=((i*.6191-y*.14+1)%1)*W;
      ctx.moveTo(x,y*H);ctx.lineTo(x+d*1.4,y*H-d*6);
    }
    ctx.stroke();
    for(const [a,power] of [[4.53,.46],[6.38,.32],[7.27,.61]]){
      if(t>a&&t<a+.34){ctx.fillStyle='rgba(218,243,255,'+power*Math.exp(-(t-a)*12)+')';ctx.fillRect(0,0,W,H)}
    }
    if(t>7.15){
      const a=t-7.15;
      for(let i=0;i<56;i++){
        const x=W*(.3+Math.sin(i*11)*a*1.11),y=H*(.48+Math.cos(i*3.8)*a+.9*a*a);
        ctx.fillStyle=i%3?'#0b171c':'#f99442';
        ctx.fillRect(x,y,2+i%6,i%3?6:2);
      }
    }
  }
  function tick(now){
    if(!open||blocked)return;
    const dt=Math.max(0,(now-last)/1000);last=now;elapsed+=dt;
    if(media){
      if(media.currentTime>clock+.002){
        clock=media.currentTime;wait=0;
      }else wait+=dt;
      if(media.ended||clock>=4.47){clock=4.5;setShot(1)}
      else if(wait>1.5&&media===video)backup();
      else if(failed||wait>1.65){failed=true;clock+=dt;if(clock>=4.5){clock=4.5;setShot(1)}}
    }else clock+=dt;
    if(clock>=7.74){stop(false);return}
    if(clock>6.32)setShot(2);
    const sub=clock<.2?'':clock<1.95?'السلام عليكم':clock<2.18?'':clock<4.5?'ساعدني أصعد المنارة':clock<6.35?'إله العاصفة يقترب…':'';
    if(capt.textContent!==sub)capt.textContent=sub;
    ticker.style.transform='scaleX('+Math.min(1,clock/7.74)+')';
    weather(clock);
    raf=requestAnimationFrame(tick);
  }
  function stop(skipped){
    if(!open)return;
    open=false;cancelAnimationFrame(raf);
    video.pause();audio.pause();media=null;capt.textContent='';
    carry.hidden=true;scene.hidden=true;
    ready(skipped);
  }
  function hold(){
    if(!open||blocked)return;
    blocked=true;cancelAnimationFrame(raf);media?.pause();carry.hidden=false;carry.focus();
  }
  function resume(){
    if(!open||!blocked)return;
    blocked=false;carry.hidden=true;sound();last=performance.now();
    if(media)ensurePlay(media);
    skip.focus();raf=requestAnimationFrame(tick);
  }
  function start(){
    if(open)return;
    open=true;blocked=failed=false;
    stage.inert=true;stage.classList.add('hide');scene.hidden=false;
    clock=wait=elapsed=0;phase=-1;media=video;volume();
    try{video.currentTime=0;audio.currentTime=0}catch{}
    screen.width=Math.min(1200,innerWidth);screen.height=Math.min(900,innerHeight);
    setShot(0);skip.focus();last=performance.now();
    // Prime the player on the same trusted tap, especially on iOS.
    ensurePlay(media);raf=requestAnimationFrame(tick);
  }
  video.addEventListener('error',()=>{if(open&&phase===0)backup()});
  skip.onclick=()=>stop(true);carry.onclick=resume;
  document.addEventListener('visibilitychange',()=>{if(open&&document.hidden)hold()});
  window.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.preventDefault();stop(true)}});
  return {start,volume,get active(){return open}};
};

