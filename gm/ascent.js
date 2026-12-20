(() => {
  'use strict';

  const N=24, SH=4;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- المراحل الست ----------
  // haz: أوزان [براميل، غربان، سواقط]  ·  every: الفاصل بين العقبات بالثواني
  const STAGES = [
    { name: 'أسفل البرج', floors: 5, tip: 'المس الشاشة للقفز فوق البراميل', haz: [1, 0, 0], gaps: false, every: [3.4, 4.6] },
    { name: 'جدار اللبلاب', floors: 5, tip: 'اسحب للأسفل لتنزلق تحت الغراب', haz: [0.5, 0.5, 0], gaps: false, every: [3.0, 4.2] },
    { name: 'برج الرموز', floors: 6, tip: 'المسافر يعبر الفجوات الصغيرة بنفسه', haz: [0.7, 0.3, 0], gaps: true, every: [3.0, 4.0] },
    { name: 'قلب العاصفة', floors: 6, tip: 'اقفز فوق الصخر بعد سقوطه', haz: [0.45, 0, 0.55], gaps: false, every: [2.7, 3.7] },
    { name: 'أعالي الجليد', floors: 6, tip: 'اقفز فوق الجليد وانزلق تحت الغربان', haz: [0.2, 0.35, 0.45], gaps: true, every: [2.6, 3.5] },
    { name: 'طريق المنارة', floors: 5, tip: 'كل ما مرّ بك دفعة واحدة، والمنارة فوقك', haz: [0.34, 0.33, 0.33], gaps: true, every: [2.3, 3.2] }
  ];
  const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'الأخيرة'];
  const STAGE_START = [];
  let TOP_FLOOR = 0;
  for (const s of STAGES) { STAGE_START.push(TOP_FLOOR); TOP_FLOOR += s.floors; }
  const I_END = TOP_FLOOR * N;    // آخر درجة
  const stageOfFloor = f => { let k = 0; for (let i = 1; i < STAGES.length; i++) if (f >= STAGE_START[i]) k = i; return k; };
  // مواقد تعيد الشعلات: عند بداية كل مرحلة وفي منتصفها
  const CHECKPOINTS = new Set();
  STAGES.forEach((s, k) => { if (k) CHECKPOINTS.add(STAGE_START[k]); CHECKPOINTS.add(STAGE_START[k] + Math.ceil(s.floors / 2)); });

  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('c');
  const floorEl = $('floor'), livesEl = $('lives'), starsEl = $('stars'), progEl = $('prog');
  const hintEl = $('hint'), bannerEl = $('banner'), liveEl = $('live'), muteEl = $('mute');
  const startEl = $('start'), playEl = $('play'), recordEl = $('record'), stagesEl = $('stages'), stageNameEl = $('stagename');
  const endEl = $('end'), againEl = $('again');

  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function hash(n) {
    n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13;
    n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  // درجة مكسورة في المراحل التي فيها فجوات: واحدة كل عشرين درجة تقريباً، بعيداً عن المواقد
  function gapAt(i) {
    if (i < 8 || i > I_END - 12) return false;
    if (!STAGES[stageOfFloor(Math.floor(i / N))].gaps) return false;
    const blk = Math.floor(i / 20);
    if (i !== blk * 20 + 5 + Math.floor(hash(blk * 7 + 3) * 10)) return false;
    const m = i % N;
    return m > 3 && m < N - 3 && hash(blk * 13 + 1) < 0.8;
  }

  // ---------- حالة الجو: تتغيّر بانسياب مع الارتفاع ----------
  // The rules change at a landing. Its weather starts a little below it and
  // settles above it. Starting from a saved chapter skips only the approach.
  const BLEND_STEPS=18;
  const env={chapter:0,over:0,rain:0,snow:0,dawn:0,fly:0,leaf:0,rune:0,mist:0};
  function chapterAt(step){
    let chapter=runFrom;
    for(let i=runFrom+1;i<STAGES.length;i++){
      const delta=step-N*STAGE_START[i];
      if(delta<=-BLEND_STEPS)break;
      if(delta>=BLEND_STEPS){chapter=i;continue}
      chapter=i-1+sstep(-BLEND_STEPS,BLEND_STEPS,delta);
      break;
    }
    return chapter;
  }
  env.at=chapterAt;
  function updateEnv(alt,endK){
    const chapter=chapterAt(alt*N);
    env.chapter=chapter;
    // Overlap rain and flurries during the freeze. Each has its own motion.
    env.over=sstep(2,2.82,chapter)*(1-sstep(3.13,4,chapter));
    env.rain=sstep(2.09,2.98,chapter)*(1-sstep(3.16,3.94,chapter));
    env.snow=sstep(3.04,3.89,chapter)*(1-sstep(4.08,4.93,chapter));
    env.leaf=sstep(.06,.9,chapter)*(1-sstep(1.14,1.95,chapter));
    env.rune=sstep(1.13,2,chapter)*(1-sstep(2.02,2.87,chapter));
    env.fly=1-sstep(1.21,2,chapter);
    env.dawn=.64*sstep(4.05,4.94,chapter)+.24*sstep(STAGE_START[5],TOP_FLOOR,alt)+.12*endK;
    // Soft travelling veil, zero at both ends of every crossing.
    const progress=chapter-Math.floor(chapter);
    env.mist=16*progress*progress*(1-progress)*(1-progress);
  }

  // ---------- الصوت: مؤثرات، أجواء لكل مرحلة، وموسيقى ----------
  let ac = null, master = null, musicBus = null, noiseBuf = null, muted = false, musicTimer = 0;
  let windGain = null, windLp = null, rainGain = null, humGain = null;
  let musicOn = true;
  try { muted = localStorage.getItem('suood-mute') === '1'; } catch (e) { muted = false; }
  muteEl.setAttribute('aria-pressed', String(muted));
  function audioInit() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC({ latencyHint: 'interactive' });
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = 0.6; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loopNoise = () => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.start(0, Math.random()); return n; };
      // ريح حول البرج
      windLp = ac.createBiquadFilter(); windLp.type = 'lowpass'; windLp.frequency.value = 300;
      windGain = ac.createGain(); windGain.gain.value = 0.06;
      loopNoise().connect(windLp); windLp.connect(windGain); windGain.connect(master);
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.08;
      const lg = ac.createGain(); lg.gain.value = 150;
      lfo.connect(lg); lg.connect(windLp.frequency); lfo.start();
      // مطر
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1700;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
      rainGain = ac.createGain(); rainGain.gain.value = 0;
      loopNoise().connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master);
      // همهمة الرموز
      humGain = ac.createGain(); humGain.gain.value = 0;
      const humMix = ac.createGain(); humMix.gain.value = 0.7;
      [[73.42, 1], [110, 0.6], [146.83, 0.3]].forEach(([f, v]) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = v;
        o.connect(g); g.connect(humMix); o.start();
      });
      const trem = ac.createOscillator(), tg = ac.createGain(); trem.frequency.value = 0.31; tg.gain.value = 0.3;
      trem.connect(tg); tg.connect(humMix.gain); trem.start();
      humMix.connect(humGain); humGain.connect(master);
      ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  // تُستدعى كل نصف ثانية تقريباً: تنقل الأجواء بانسياب بين المراحل
  function setAmbience() {
    if (!ac || !windGain) return;
    try {
      const t = ac.currentTime;
      windGain.gain.setTargetAtTime(0.055 + env.over * 0.05 + env.snow * 0.07 + env.dawn * 0.01, t, 0.8);
      windLp.frequency.setTargetAtTime(300 + env.snow * 260 + env.over * 120, t, 0.8);
      rainGain.gain.setTargetAtTime(.011 + env.rain * 0.062, t, 0.8);
      humGain.gain.setTargetAtTime(env.rune * 0.028, t, 0.8);
    } catch (e) { /* تجاهل */ }
  }
  function tone(type, f0, f1, dur, vol, delay) {
    if (!ac || muted) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* تجاهل */ }
  }
  function noise(kind, freq, dur, vol, delay) {
    if (!ac || muted) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const n = ac.createBufferSource(); n.buffer = noiseBuf;
      const f = ac.createBiquadFilter(); f.type = kind; f.frequency.value = freq; f.Q.value = 0.9;
      const g = ac.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(master);
      n.start(t, Math.random()); n.stop(t + dur + 0.03);
    } catch (e) { /* تجاهل */ }
  }
  const thud = (freq, dur, vol) => noise('lowpass', freq, dur, vol);
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* تجاهل */ } };
  // وقع القدم يتبدّل مع الأرض: حجر، ماء، ثلج
  function footstep(odd) {
    const ice=env.snow, wet=(1-ice)*env.rain, dry=1-wet-ice;
    if(ice>.01)noise('lowpass',odd?700:850,.09,.07*ice);
    if(wet>.01){noise('bandpass',odd?1500:1900,.045,.045*wet);noise('highpass',3200,.05,.02*wet)}
    if(dry>.01)noise('bandpass',odd?1500:1900,.045,.05*dry);
  }
  function thunder(delay) {
    noise('bandpass', 900, 0.2, 0.22, delay);
    noise('lowpass', 150, 2.6, 0.6, delay + 0.05);
    noise('lowpass', 90, 3.2, 0.4, delay + 0.6);
  }
  function caw() { tone('sawtooth', 560, 390, 0.13, 0.035); tone('sawtooth', 520, 360, 0.15, 0.035, 0.19); }
  function chirp() {
    if (env.dawn > 0.25) { for (let k = 0; k < 3; k++) tone('sine', 2700 + Math.random() * 500, 3500 + Math.random() * 400, 0.07, 0.016, k * 0.11); }
    else for (let k = 0; k < 3; k++) tone('sine', 4300, 0, 0.035, 0.009, k * 0.07);
  }

  // لحن أصلي بإيقاع الفالس، يتبدّل توزيعه مع كل مرحلة
  const NT = { A2: 110, Bb2: 116.54, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196, A3: 220, Bb3: 233.08, C4: 261.63, Cs4: 277.18,
    D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.26, F5: 698.46, Fs5: 739.99, A5: 880, D6: 1174.66 };
  const CHORD = {
    Dm: ['D3', ['A3', 'D4', 'F4']], Gm: ['G3', ['Bb3', 'D4', 'G4']], C: ['C3', ['G3', 'C4', 'E4']],
    F: ['F3', ['A3', 'C4', 'F4']], Bb: ['Bb2', ['Bb3', 'D4', 'F4']], A7: ['A2', ['G3', 'Cs4', 'E4']]
  };
  const BARS = [
    ['Dm', 'A4', 1.5, 'D5', 0.5, 'F5', 1], ['Gm', 'D5', 2, 'Bb4', 1], ['C', 'E5', 1.5, 'C5', 0.5, 'G4', 1], ['F', 'A4', 3],
    ['Bb', 'Bb4', 1, 'D5', 1, 'F5', 1], ['Gm', 'D5', 2, 'Bb4', 1], ['A7', 'A4', 1, 'Cs5', 1, 'E5', 1], ['Dm', 'D5', 3],
    ['Dm', 'F5', 1.5, 'E5', 0.5, 'D5', 1], ['Gm', 'Bb4', 2, 'G4', 1], ['C', 'C5', 1, 'D5', 1, 'E5', 1], ['F', 'F5', 2, 'C5', 1],
    ['Bb', 'D5', 1.5, 'C5', 0.5, 'Bb4', 1], ['Gm', 'G4', 1, 'Bb4', 1, 'D5', 1], ['A7', 'Cs5', 2, 'E5', 1], ['Dm', 'D5', 3]
  ];
  // لكل مرحلة: آلة اللحن، طبقته، قوة الجهير، وهل المرافقة كاملة
  const ARR = [
    { mel: 'pluck', oct: 1, bass: 0.13, full: true },
    { mel: 'reed', oct: 1, bass: 0.13, full: true },
    { mel: 'bell', oct: 1, bass: 0.11, full: false },
    { mel: 'reed', oct: 0.5, bass: 0.17, full: true },
    { mel: 'pluck', oct: 2, bass: 0.09, full: false },
    { mel: 'both', oct: 1, bass: 0.14, full: true }
  ];
  const BEAT = 0.62;
  let barIdx = 0, barTime = 0;
  function pluck(freq, t, dur, vol) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'triangle'; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    g2.gain.value = 0.3;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function reed(freq, t, dur, vol) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    const lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'square'; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = 1150;
    lfo.frequency.value = 5.2; lg.gain.value = freq * 0.006; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.07);
    g.gain.setValueAtTime(vol, t + Math.max(0.08, dur - 0.14)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musicBus);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function scheduleBar(idx,t0){
    const a=Math.floor(env.chapter), b=Math.min(a+1,ARR.length-1);
    const u=env.chapter-a, left=ARR[a],right=ARR[b];
    const bar=BARS[idx%16],ch=CHORD[bar[0]];
    pluck(NT[ch[0]],t0,BEAT*2.6,left.bass*(1-u)+right.bass*u);
    const chords=Number(left.full)*(1-u)+Number(right.full)*u;
    if(chords>.005)for(let beat=1;beat<=2;beat++){
      for(const note of ch[1])pluck(NT[note],t0+beat*BEAT,BEAT*1.1,.03*chords);
    }
    if(chords<.995)pluck(NT[ch[1][1]],t0+2*BEAT,BEAT*1.4,.035*(1-chords));
    // Both instruments share the beat and harmony while one recedes.
    function voice(ar,gain){
      if(gain<.005)return;
      if(ar.mel==='bell'){
        if(idx%2===0)pluck(NT[bar[1]]*2,t0,BEAT*3.2,.05*gain);
        else pluck(NT[bar[1]],t0+BEAT,BEAT*2.4,.06*gain);
        return;
      }
      let time=t0;
      for(let i=1;i<bar.length;i+=2){
        const dur=bar[i+1]*BEAT, f=NT[bar[i]]*ar.oct;
        if(ar.mel==='pluck'||ar.mel==='both')pluck(f,time,Math.max(.9,dur*1.5),gain*(ar.oct>1?.07:.12));
        if(ar.mel==='reed'||ar.mel==='both')reed(f,time,dur*.96,gain*(ar.mel==='both'?.032:.05));
        time+=dur;
      }
    }
    voice(left,1-u);voice(right,u);
  }

  function startMusic() {
    if (!ac || musicTimer) return;
    barTime = ac.currentTime + 0.12;
    const tick = () => {
      if (!ac || ac.state !== 'running' || !musicOn || paused || mode==='title') return;
      if (barTime < ac.currentTime - 1) barTime = ac.currentTime + 0.1;
      try { while (barTime < ac.currentTime + 0.5) { scheduleBar(barIdx++, barTime); barTime += 3 * BEAT; } } catch (e) { /* تجاهل */ }
    };
    tick();
    musicTimer = setInterval(tick, 140);
  }
  // ختام مشرق عند إشعال المنارة
  function fanfare() {
    if (!ac) return;
    try {
      const t = ac.currentTime + 0.05;
      ['D3', 'A3', 'D4', 'Fs4', 'A4', 'D5', 'Fs5', 'A5', 'D6'].forEach((n, k) => pluck(NT[n], t + k * 0.13, 4.5 - k * 0.2, 0.11));
      ['D3', 'A3', 'Fs4', 'D5'].forEach(n => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = NT[n];
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.4); g.gain.linearRampToValueAtTime(0.0001, t + 9);
        o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 9.2);
      });
    } catch (e) { /* تجاهل */ }
  }
  muteEl.addEventListener('click', () => {
    muted = !muted;
    muteEl.setAttribute('aria-pressed', String(muted));
    try { localStorage.setItem('suood-mute', muted ? '1' : '0'); } catch (e) { /* تجاهل */ }
    audioInit();
    if (master) master.gain.value = muted ? 0 : 0.9;
    prologue?.volume();
  });
  // ---------- الحالة ----------
  let p = 0, time = 0;
  let mode = 'title';             // title | play | dead | summit
  let lives = 3, stars = 0, deadAt = 0, flamesLost = 0, runTime = 0, runFrom = 0;
  let reached = 0, curStage = 0, selStage = 0, shownFloor = -1;
  let hitAt = -10, hurtUntil = 0, shake = 0, nextHaz = 0, nextStar = 0, lastFoot = 0;
  let hintUntil = 0;
  let endT = 0, beaconLit = false, beaconGrow = 0, endShown = false, newRecord = false;
  let lastP = 0, spd = 0, duckPose = 0;
  const things = [];
  let best = 0, unlocked = 0, bestTime = 0;
  const load = (k, max) => { try { return Math.max(0, Math.min(max, parseInt(localStorage.getItem(k) || '0', 10) || 0)); } catch (e) { return 0; } };
  const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) { /* التخزين غير متاح */ } };
  best = load('suood-best', TOP_FLOOR); unlocked = load('suood-stage', STAGES.length - 1); bestTime = load('suood-time', 86400);
  const num = n => n.toLocaleString('ar-EG');
  const clock = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return num(m) + ':' + (r < 10 ? num(0) : '') + num(r); };

  // ---------- الواجهة ----------
  const FLAME_SVG='<svg aria-hidden="true"><use href="#fire"/></svg>';
  function drawLives() {
    livesEl.innerHTML = [0, 1, 2].map(i => i < lives ? FLAME_SVG : FLAME_SVG.replace('<svg', '<svg class="out"')).join('');
    livesEl.setAttribute('aria-label', 'الشعلات الباقية ' + num(lives));
  }
  function showHint(title, lines, secs, wait) {
    hintEl.textContent = '';
    if (title) { const b = document.createElement('b'); b.textContent = title; hintEl.appendChild(b); }
    lines.forEach((t, i) => {
      const sm = document.createElement('small'); sm.textContent = t;
      if (i === lines.length - 1) sm.className = 'go';
      hintEl.appendChild(sm);
    });
    hintEl.classList.toggle('wait', !!wait);
    hintEl.classList.remove('gone');
    hintUntil = secs ? time + secs : Infinity;
  }
  let bannerTimer = 0;
  function banner(text, small) {
    bannerEl.textContent = '';
    if (small) { const s = document.createElement('small'); s.textContent = small; bannerEl.appendChild(s); }
    bannerEl.appendChild(document.createTextNode(text));
    bannerEl.classList.add('on');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => bannerEl.classList.remove('on'), 3000);
  }
  STAGES.forEach(s => {
    const i = document.createElement('i');
    i.style.setProperty('--f', s.floors);
    i.appendChild(document.createElement('b'));
    progEl.appendChild(i);
  });
  let progKey = -1;
  function updateProg(alt) {
    const key = Math.round(alt * 12);
    if (key === progKey) return;
    progKey = key;
    for (let k = 0; k < STAGES.length; k++) progEl.children[k].firstChild.style.setProperty('--v', clamp01((alt - STAGE_START[k]) / STAGES[k].floors).toFixed(3));
  }
  function updateRecord() {
    const parts = [];
    if (best > 0) parts.push('أعلى طابق بلغته ' + num(best));
    if (bestTime > 0) parts.push('أسرع صعود ' + clock(bestTime));
    recordEl.textContent = parts.join('، ');
  }
  function buildChips() {
    stagesEl.textContent = '';
    STAGES.forEach((s, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.id = 'chip' + k; b.textContent = num(k + 1);
      b.setAttribute('aria-label', 'المرحلة ' + ORD[k] + '، ' + s.name + (k > unlocked ? '، مقفلة' : ''));
      b.setAttribute('aria-pressed', 'false');
      b.disabled = k > unlocked;
      if (b.disabled)b.innerHTML='<svg aria-hidden="true"><use href="#lock"/></svg>';
      b.addEventListener('click', () => selectStage(k));
      stagesEl.appendChild(b);
    });
  }
  // تحديد موضع بداية المرحلة المختارة
  function selectStage(k) {
    selStage = k;
    for (let i = 0; i < stagesEl.children.length; i++) stagesEl.children[i].setAttribute('aria-pressed', String(i === k));
    stageNameEl.textContent = '';
    const sp = document.createElement('span'); sp.textContent = 'المرحلة ' + ORD[k] + '  ';
    stageNameEl.appendChild(sp);
    const label=document.createElement('strong');label.textContent=STAGES[k].name;stageNameEl.appendChild(label);
    p = STAGE_START[k] * N + (k ? 0.3 : 0); lastP = p; spd = 0;
    reached = STAGE_START[k]; curStage = k;
    things.length = 0;
  }

  function enterStage(st, arrived) {
    curStage = st;
    if (st > unlocked) { unlocked = st; save('suood-stage', unlocked); }
    if(arrived)banner(STAGES[st].name, 'المرحلة ' + ORD[st]);
    showHint('', [STAGES[st].tip], 6);
    nextHaz = Math.max(nextHaz, time + 3.2);
    if (arrived) {
      resetBattle();
      lives = 3; drawLives();
      liveEl.textContent = 'المرحلة ' + ORD[st] + '، ' + STAGES[st].name + '. عادت شعلاتك';
      for(const [i,hz] of [392,523,659,784].entries())tone('sine',hz,0,1.4,.028+i*.006,.21+i*.28);
    }
  }
  function onFloor(k) {
    if (k === shownFloor) return;
    shownFloor = k;
    floorEl.textContent = 'الطابق ' + num(k);
    if (k > best) { best = k; save('suood-best', best); }
    if (k > reached) {
      reached = k;
      if (k >= TOP_FLOOR) return;
      const st = stageOfFloor(k);
      if (STAGE_START[st] === k) enterStage(st, true);
      else if (CHECKPOINTS.has(k)) {
        // الموقد يعيد الشعلات كلها
        banner('أُشعل الموقد');
        lives = 3; drawLives();
        liveEl.textContent = 'أُشعل موقد الطابق ' + num(k) + ' وعادت شعلاتك';
        tone('sine', 392, 0, 0.5, 0.07); tone('sine', 523, 0, 0.5, 0.07, 0.12); tone('sine', 784, 0, 0.8, 0.07, 0.24);
      }
    }
  }
  function beginRun(k) {
    stopVista();
    selectStage(k);
    lives = 3; stars = 0; flamesLost = 0; runTime = 0; runFrom = k; newRecord = false;
    starsEl.textContent = '✦ ' + num(0); drawLives();
    shownFloor = -1; progKey = -1; hitAt = -10; hurtUntil = 0; jumpY = 0; jumpVy = 0;
    endT = 0; beaconLit = false; beaconGrow = 0; endShown = false; musicOn = true;
    mode = 'play';
    updateEnv(p/N,0); ambT=0;
    resetRunner(); shake=0; duckPose=0; lastFoot=Math.round(p);
    stage.inert=false; startEl.inert=true; endEl.inert=true;
    prev=performance.now();schedule();
    resetBattle();arrival=time;surfSound();nextHaz = time + 8.3; nextStar = time + 2.5;
    document.body.classList.remove('title');
    startEl.classList.add('hide');
    endEl.classList.add('hide'); endEl.setAttribute('aria-hidden', 'true');
    if (musicBus) musicBus.gain.value = 0.6;
    enterStage(k, false);
    if(k===0)showHint('', ['الصعود تلقائي','المس للقفز واسحب للأسفل للانزلاق'],4.7);
    try { stage.focus({ preventScroll: true }); } catch (e) { /* تجاهل */ }
  }
  function toTitle() {
    mode='title';halt();resetBattle();
    stage.inert=true; startEl.inert=false;endEl.inert=true;
    document.body.classList.remove('summit');
    endT = 0; beaconLit = false; beaconGrow = 0; endShown = false;
    endEl.classList.add('hide'); endEl.setAttribute('aria-hidden', 'true');
    document.body.classList.add('title');
    startEl.classList.remove('hide');
    hintEl.classList.add('gone'); bannerEl.classList.remove('on');
    startVista();musicOn=false; buildChips(); updateRecord(); selectStage(unlocked);
    try { playEl.focus({ preventScroll: true }); } catch (e) { /* تجاهل */ }
  }
  function relight() {
    // يكمل من مكانه ولا يعود إلى الوراء، ويخسر نجومه فقط
    lives = 3; stars = 0; starsEl.textContent = '✦ ' + num(0);
    things.length = 0;
    hitAt = -10; hurtUntil = time + 2.5; nextHaz = time + 3.5; nextStar = time + 3;
    resetRunner();mode='play';resetBattle();drawLives(); hintEl.classList.add('gone');
    if (musicBus) musicBus.gain.value = 0.6;
  }
  function startSummit() {
    resetInput();document.body.classList.add('summit');mode='summit'; endT = 0;
    things.length = 0;slideUntil=-1;gesture.hidden=true;
    musicOn = false;
    hintEl.classList.add('gone');
    if (runFrom === 0 && (bestTime === 0 || runTime < bestTime)) { bestTime = Math.max(1, Math.round(runTime)); save('suood-time', bestTime); newRecord = true; }
    liveEl.textContent = 'بلغتَ قمة البرج';
  }
  function showEnd() {
    endEl.inert=false;stage.inert=true;
    $('e-time').textContent = clock(runTime);
    $('e-stars').textContent = num(stars);
    $('e-lost').textContent = num(flamesLost);
    $('e-note').textContent = runFrom > 0 ? 'بدأتَ من المرحلة ' + ORD[runFrom] + '. ابدأ من الأولى ليُحسب زمنك'
      : newRecord ? 'هذا أسرع صعود لك' : 'أسرع صعود لك ' + clock(bestTime);
    endEl.classList.remove('hide'); endEl.setAttribute('aria-hidden', 'false');
    try { againEl.focus({ preventScroll: true }); } catch (e) { /* تجاهل */ }
  }
  const danger=$('danger'), drawScene=window.lanternScene(canvas,gapAt,reduceMotion);
  let prev=0,ambT=0,chirpT=4,flash=0,nextBolt=5;
  let arrival=-20,openingHit=false;
  let nextAttack=Infinity,charge=-1,impact=-10,warning=-1;
  function endAttack(){
    charge=-1;warning=-1;danger.hidden=true;
  }
  function surfSound(){
    const coast=1/(1+.018*p);
    noise('lowpass',220+220*coast,1.65,.17+.28*coast);
    noise('bandpass',1060,1.25,.17*coast,.24);
    noise('highpass',2120,.85,.052*coast*coast,.59);
  }
  function smash(){
    impact=time;shake=reduceMotion?0:.26;
    thunder(.05);tone('sine',148,29,1.45,.44);noise('lowpass',830,.45,.86);
    for(let i=0;i<6;i++)noise('bandpass',350+i*116,.3,.12,i*.073);
    buzz(65);
  }
  function resetBattle(){
    endAttack();arrival=-20;openingHit=false;impact=-10;flash=0;
    nextAttack=p+18;
  }
  function stormEvent(dt){
    // Let a fatal strike finish its retreat under the surface.
    if(mode==='dead'&&charge>=2.51){
      charge+=dt;
      if(charge>=4.5)endAttack();
      return;
    }
    if(mode!=='play'||p>I_END-12){
      if(charge>=0)endAttack();
      return;
    }
    // A safe first blow lets the player see the wind-up before timing a dodge.
    if(time-arrival<4.5){
      if(time-arrival>=3.56&&time-arrival-dt<3.56)surfSound();
      if(!openingHit&&time-arrival>=2.51){openingHit=true;smash()}
      return;
    }
    if(charge<0&&p>=nextAttack&&p+49<I_END&&p+37<(STAGE_START[curStage+1]??TOP_FLOOR)*N&&time>hurtUntil&&(hintUntil===Infinity||time>hintUntil-.15)&&
       !things.some(o=>['barrel','fall','raven'].includes(o.kind)&&o.q>=p-1)){
      surfSound();charge=0;nextHaz=Math.max(nextHaz,time+5.8);warning=-1;
      tone('sine',78,46,3,.16);noise('lowpass',340,2,.3);
    }
    if(charge<0)return;
    const prev=charge;charge+=dt;
    const k=charge<1.88?0:charge<2.51?1:2;
    if(warning!==k){
      warning=k;danger.hidden=k===2;danger.classList.toggle('now',k===1);
      if(k<2)danger.textContent=k?'اقفز الآن!':'استعدّ لضربة الوحش';
      if(k===1){tone('triangle',600,920,.24,.17);buzz(30)}
    }
    if(prev<2.51&&charge>=2.51){
      smash();
      if(jumpY<3.4&&jumpVy<=0&&time>hurtUntil){
        hit('أصابتك ضربة الوحش');
        if(mode==='play')showHint('', ['اقفز عند ظهور «الآن» لتتفادى الضربة'],2.5);
      }else{
        cleared();tone('sine',524,1100,.4,.12);liveEl.textContent='نجوت من الصدمة';
      }
    }
    if(prev<3.56&&charge>=3.56)surfSound();
    if(charge>=4.5){endAttack();nextAttack=p+(stagesInterval[curStage]||50)}
  }
  const stagesInterval=[62,58,53,48,44,40];
  let introSeen=load('suood-intro',1)===1;
  const prologue=window.createPrologue?.({
    muted:()=>muted,sound:audioInit,
    ready:()=>{
      introSeen=true;save('suood-intro',1);
      audioInit();beginRun(selStage);startMusic();
    }
  });
  playEl.addEventListener('click',()=>{
    if(mode!=='title'||prologue?.active)return;
    audioInit();
    stopVista();
    if(prologue&&selStage===0&&!introSeen)prologue.start();
    else{beginRun(selStage);startMusic()}
  });
  againEl.addEventListener('click',toTitle);


  // Distance is measured in treads. An input changes the pose or vertical
  // velocity, never the scroll rate. A step stays under a planted foot.
  const slide=$('slide'), hop=$('hop'), guide=$('guide'), pause=$('pause');
  const gesture=$('gesture'), chainEl=$('chain');
  const GRAVITY=298, LIFT=112, ROLL=.88;
  let jumpY=0,jumpVy=0,slideUntil=-1,queuedJumpUntil=-1,landingAt=-2;
  let assist=false,paused=false,frameId=0,primaryId=-1,originX=0,originY=0;
  let lastWheel=-1,chain=0,pulseAt=-2;
  const bits=[];
  const inAir=()=>jumpY>0||jumpVy>0;
  const sliding=()=>time<slideUntil;
  const pace=()=> (4.86+1.19*sstep(0,I_END,p))*(.52+.48*sstep(0,.9,runTime));
  function burst(kind,size){
    pulseAt=time;
    if(reduceMotion)return;
    for(let j=0;j<size;j++){
      const id=Math.floor(time*4000)+97*j;
      bits.push({q:p,at:time,y:jumpY,kind,u:hash(id),v:hash(id+1)});
    }
    if(bits.length>54)bits.splice(0,bits.length-54);
  }
  function resetChain(){
    chain=0;chainEl.hidden=true;gesture.hidden=true;
  }
  function cleared(){
    chain++;
    chainEl.hidden=chain<2;
    chainEl.textContent='×'+num(chain);
    burst(1,10);
    const hz=[523,659,784,988,1175][Math.min(4,chain-1)];
    tone('sine',hz,0,.24,.055);
    if(chain%3===0){
      if(lives<3){
        lives++;drawLives();liveEl.textContent='عادت إليك شعلة';
      }else{
        stars+=3;starsEl.textContent='✦ '+num(stars);
      }
      burst(2,18);tone('triangle',hz*1.5,0,.35,.055,.09);
    }
  }
  function launch(auto=false){
    assist=auto;
    jumpVy=auto?63:LIFT;slideUntil=-1;queuedJumpUntil=-1;
    if(!auto){tone('triangle',325,605,.13,.052);noise('highpass',1900,.14,.03)}
  }
  function triggerJump(){
    if(mode!=='play'||paused)return;
    if(inAir()){
      if(assist){launch();return}
      if(jumpVy<0&&jumpY<12)queuedJumpUntil=time+.155;
      return;
    }
    launch();
  }
  function roll(){
    if(mode!=='play'||paused)return;
    slideUntil=time+ROLL;queuedJumpUntil=-1;
    if(inAir())jumpVy=Math.min(-168,jumpVy);
    noise('bandpass',1250,.26,.062);
  }
  function resetInput(){
    primaryId=-1;queuedJumpUntil=-1;
    slide.classList.remove('held');hop.classList.remove('held');
  }
  function motion(dt){
    if(mode==='play'){
      runTime+=dt;
      const speed=pace();
      // Short broken slabs are vaulted automatically. Starting a full jump
      // during a vault works immediately, including on a new touch.
      if(!inAir()){
        const gap=Math.ceil(p+.42);
        if(gapAt(gap)&&gap-p<=speed*.21)launch(true);
      }
      p=Math.min(I_END,p+speed*dt);
    }
    spd+=((p-lastP)/Math.max(dt,.001)-spd)*(1-Math.exp(-22*dt));lastP=p;
    if(inAir()){
      jumpY+=(jumpVy-GRAVITY*.5*dt)*dt;jumpVy-=GRAVITY*dt;
      if(jumpY<=0){
        jumpY=jumpVy=0;
        if(mode==='play'){
          const nearest=Math.round(p);
          if(gapAt(nearest)&&!assist)launch(true);
          else{
            landingAt=time;assist=false;lastFoot=Math.floor(p+.55);footstep(1);
            if(queuedJumpUntil>=time)launch();
          }
        }
      }
    }
    const low=mode==='play'&&sliding()&&jumpY<5;
    duckPose+=((low?1:0)-duckPose)*(1-Math.exp(-(low?34:23)*dt));
    const step=Math.floor(p+.55);
    if(mode==='play'&&step!==lastFoot&&!inAir()&&!low){lastFoot=step;footstep(step%2)}
    while(bits.length&&time-bits[0].at>.72)bits.shift();
  }
  function resetRunner(){
    resetInput();resetChain();bits.length=0;
    jumpY=jumpVy=duckPose=0;slideUntil=-1;landingAt=pulseAt=-5;assist=false;
  }
  function schedule(){
    if(!frameId&&!paused&&!document.hidden&&mode!=='title'&&!endShown)frameId=requestAnimationFrame(frame);
  }
  function halt(){
    cancelAnimationFrame(frameId);frameId=0;resetInput();
    if(ac)ac.suspend().catch(()=>{});
  }
  function openGuide(){
    if(guide.open||mode==='summit')return;
    paused=mode!=='title';
    if(paused){halt();document.body.classList.add('paused')}
    $('guideTitle').textContent=paused?'توقّف مؤقت':'طريقة اللعب';
    $('stepInfo').textContent=paused?STAGES[curStage].name+' · الطابق '+num(Math.floor(p/N))+' من '+num(TOP_FLOOR):'اصعد ٣٣ طابقاً عبر ست مراحل وأشعل المنارة.';
    $('resume').textContent=paused?'أكمل الصعود':'فهمت';
    $('home').hidden=!paused;
    guide.showModal();
  }
  function closeGuide(back=false){
    guide.close();
    if(!paused){$('how').focus();return}
    paused=false;document.body.classList.remove('paused');
    if(back){toTitle();return}
    audioInit();prev=performance.now();stage.focus({preventScroll:true});schedule();
  }
  pause.onclick=$('how').onclick=openGuide;
  guide.oncancel=e=>{e.preventDefault();closeGuide()};
  $('resume').onclick=()=>closeGuide();
  $('home').onclick=()=>closeGuide(true);
  function wake(){
    if(paused)return false;
    if(mode==='dead'){
      if(time-deadAt>.36)relight();
      return false;
    }
    return mode==='play';
  }
  function pad(button,action){
    button.onpointerdown=e=>{
      if(e.button!==0||!wake())return;
      try{button.setPointerCapture(e.pointerId)}catch{}
      button.classList.add('held');action();
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>button.classList.remove('held');
    button.onclick=e=>{if(e.detail===0&&wake())action()};
  }
  pad(hop,triggerJump);pad(slide,roll);
  // One gesture = one action. Decide on the first decisive vertical move.
  // A tap is released immediately, without a long-press or double-tap timer.
  stage.onpointerdown=e=>{
    if(e.button!==0||primaryId!==-1||!wake())return;
    originX=e.clientX;originY=e.clientY;primaryId=e.pointerId;
    try{stage.setPointerCapture(primaryId)}catch{}
  };
  function gestureInput(e,end){
    if(primaryId!==e.pointerId)return;
    const dx=e.clientX-originX,dy=e.clientY-originY;
    if(Math.abs(dy)>=13&&Math.abs(dy)>.62*Math.abs(dx)){
      primaryId=-1;
      if(dy>0)roll();else triggerJump();
    }else if(end){primaryId=-1;triggerJump()}
  }
  stage.onpointermove=e=>gestureInput(e,false);
  stage.onpointerup=e=>gestureInput(e,true);
  stage.onlostpointercapture=stage.onpointercancel=e=>{if(primaryId===e.pointerId)primaryId=-1};
  stage.addEventListener('wheel',e=>{
    e.preventDefault();if(!wake()||Math.abs(e.deltaY)<5||time-lastWheel<.26)return;
    lastWheel=time;if(e.deltaY<0)triggerJump();else roll();
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||prologue?.active||guide.open)return;
    const key=e.key.toLowerCase();
    if(mode==='title'){
      if((key===' '||key==='enter')&&e.target===document.body&&!e.repeat){e.preventDefault();playEl.click()}
      return;
    }
    if(mode==='summit')return;
    if(key==='escape'||key==='p'){if(!e.repeat)openGuide();return}
    if(e.target.closest('button')&&(key==='enter'||key===' '))return;
    if(![' ','arrowup','w','enter','arrowdown','s'].includes(key))return;
    e.preventDefault();
    if(e.repeat||!wake())return;
    if(key==='arrowdown'||key==='s')roll();else triggerJump();
  });
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(mode==='play'||mode==='dead')openGuide();
      else halt();
    }else if(!paused){
      prev=performance.now();if(ac&&mode!=='title')ac.resume().catch(()=>{});schedule();
    }
  });
  // Predict contact in time, so a faster chapter still leaves a readable
  // warning. Never ask for a roll where an automatic vault is required.
  function spawnHazard(st){
    if(p>I_END-19)return false;
    const [barrels,birds,rocks]=STAGES[st].haz;
    const pick=Math.random()*(barrels+birds+rocks);
    const kind=pick<barrels?'barrel':pick<barrels+birds?'raven':'fall';
    const speed=pace(),flying=kind==='raven',falling=kind==='fall';
    const vq=falling?0:flying?3.35:2.94;
    const eta=falling?1.81:1.52+.125*Math.random();
    const q=falling?Math.round(p+speed*eta):p+(speed+vq)*eta;
    const intercept=p+(q-p)*speed/(speed+vq);
    for(let n=Math.floor(intercept)-4;n<=intercept+4;n++)if(gapAt(n))return false;
    if(intercept+1>=(STAGE_START[curStage+1]??TOP_FLOOR)*N)return false;
    things.push({kind,q,vq,y:q*SH+(falling?112:flying?22:6.7),ph:Math.random()*6,rot:0,
      target:q*SH+3.6,drop:time+.72,ice:st===4,passed:false,broke:false});
    if(flying)caw();
    return true;
  }
  function spawnStar(kind){
    // Low lines and high arcs both guide the next move.
    const start=Math.round(p+10);
    if(start+4>I_END-2)return;
    const arc=kind==='star'&&Math.random()<.36&&!things.some(o=>o.kind==='raven');
    for(let j=0;j<(kind==='ember'?1:3);j++){
      const q=start+j*1.34;
      things.push({kind,q,y:q*SH+(arc?[22,29,23][j]:[10,12,10][j]),arc});
    }
  }
  function indicator(kind){
    if(!kind||mode!=='play'||charge>=0){gesture.hidden=true;return}
    const duck=kind==='raven';
    const action=duck?'down':'up';
    if(gesture.hidden||gesture.dataset.direction!==action){
      gesture.hidden=false;gesture.dataset.direction=action;
      gesture.textContent=duck?'↓  انزلق':'↑  اقفز';
    }
  }
  function contact(o,rel){
    if(o.passed||mode!=='play'||rel>.54)return;
    // Allow a late press through the back edge of the collision capsule.
    const low=o.kind==='raven';
    const safe=low ? sliding()&&jumpY<6 : jumpY>5.6||jumpVy>0;
    if(safe){o.cleared=true}
    if(rel>0 || (!o.cleared && rel>-.125*(pace()+o.vq)))return;
    o.passed=true;
    if(o.cleared){cleared();return}
    if(time>hurtUntil){
      hit(low?'أصابك غراب':o.kind==='barrel'?'أصابك برميل':o.ice?'أصابك الجليد':'أصابك حجر');
    }
  }
  function obstacles(st,dt){
    if(mode==='play'){
      if(charge<0&&time>nextHaz&&p>STAGE_START[runFrom]*N+4){
        const ev=STAGES[st].every;
        nextHaz=time+(spawnHazard(st)?ev[0]+Math.random()*(ev[1]-ev[0]):.47);
      }
      if(time>nextStar){
        spawnStar(lives<3&&Math.random()<.22?'ember':'star');
        nextStar=time+3.4+Math.random()*1.6;
      }
    }
    let cue='';
    for(let i=things.length-1;i>=0;i--){
      const o=things[i];
      if(o.kind==='star'||o.kind==='ember'){
        const d=o.q-p;
        if(d< -2){things.splice(i,1);continue}
        const dy=o.y-p*SH-jumpY-(sliding()?6:10);
        if(mode!=='play'||Math.abs(d)>1.06||Math.abs(dy)>10)continue;
        if(o.kind==='ember'){
          if(lives<3){lives++;drawLives();liveEl.textContent='عادت إليك شعلة'}
          else{stars++;starsEl.textContent='✦ '+num(stars)}
          tone('triangle',440,880,.35,.07);
        }else{
          stars++;starsEl.textContent='✦ '+num(stars);
          tone('sine',[659,784,880,988,1175][stars%5],0,.32,.055);
        }
        burst(0,6);things.splice(i,1);continue;
      }
      o.q-=o.vq*dt;
      const rel=o.q-p;
      if(rel< -10){things.splice(i,1);continue}
      if(o.kind==='barrel'){
        o.rot+=o.vq*dt*1.72;
        o.y=o.q*SH+6.65+Math.sin(o.q*Math.PI*2)*.84;
      }else if(o.kind==='raven'){
        o.y=o.q*SH+22+Math.sin(time*6+o.ph)*1.8;
      }else{
        // The rock comes to rest before the runner reaches its marked step.
        const u=clamp01((time-o.drop)/.61);
        o.y=o.target+108*(1-u*u);
        if(u===1&&!o.broke){o.broke=true;thud(290,.13,.065)}
      }
      contact(o,rel);
      const lead=rel/(pace()+o.vq);
      if(!o.passed&&lead<=.73&&lead>=-.085)cue=o.kind;
    }
    indicator(cue);
  }
  function hit(why) {
    resetChain();lives--; flamesLost++; drawLives();
    hitAt=time; hurtUntil = time + 2;
    thud(900, 0.25, 0.5); tone('sawtooth', 220, 60, 0.35, 0.12); buzz(36);
    if (lives <= 0) {
      resetInput();mode='dead'; deadAt = time;
      if (musicBus) musicBus.gain.value = 0.25;
      showHint('انطفأت الشعلة', [
        'بلغت الطابق ' + num(Math.floor(p / N)) + '، وأعلى ما وصلته ' + num(best),
        'اضغط لتشعلها وتكمل من مكانك'
      ], 0, true);
      liveEl.textContent = 'انطفأت الشعلة';
    } else liveEl.textContent = why + '. بقي ' + num(lives);
  }
  // Measure sustained cadence rather than a single pause during startup.
  let quality=1,samples=0,slow=0;
  function frame(now) {
    frameId=0;
    if(paused || mode==='title' || document.hidden)return;
    // Simulate small slices even on a delayed frame. Never skip across a collision
    // or the dodge window, and do not replay an entire tab suspension on return.
    const elapsed = Math.min(.20, Math.max(0, (now-prev)/1000));
    prev=now;
    if(mode==='play'&&elapsed>.002){
      if(elapsed>.028)slow++;
      if(++samples>=27){
        if(slow>16&&quality>.72)quality=quality>.9 ? .83 : .69;
        samples=slow=0;
      }
    }
    const ticks=Math.max(1, Math.ceil(elapsed*60-1e-6)), dt=elapsed/ticks;
    for(let i=ticks-1;i>=0;i--) simulate(now-i*dt*1000,dt,i===0);
    schedule();
  }
  function simulate(now,dt,paint){
    time+=dt;
    if (time > hintUntil) { hintEl.classList.add('gone'); hintUntil = Infinity; }

    motion(dt);
    // ---- القمة: شرارة من المشعل تشعل المنارة ----
    if (mode === 'play' && p >= I_END - 0.001 && jumpY <= 0) startSummit();
    let endK = 0, raise = 0;
    if (mode === 'summit') {
      endT += dt;
      if (!beaconLit && endT > 1.5) { beaconLit = true; fanfare(); thud(140, 0.9, 0.5); buzz(60); shake = 0.15; }
      if (beaconLit) beaconGrow = Math.min(1, beaconGrow + dt / 1.8);
      if (!endShown && endT > 5.4) { endShown = true; showEnd(); }
      endK = sstep(1.5, 8.5, endT);
      raise = Math.min(sstep(0, 0.45, endT), 1 - sstep(2.2, 3.4, endT));
    }
    const meY = p * SH, alt = p / N, floor = Math.floor(alt + 1e-6);
    const st = stageOfFloor(Math.min(TOP_FLOOR - 1, floor));
    updateEnv(alt, endK);
    if (mode !== 'title') { onFloor(floor); updateProg(alt); }
    if(shake>0)shake=Math.max(0,shake-dt);

    if(env.rain>.5&&(nextBolt-=dt)<0){nextBolt=5+Math.random()*6;thunder(.1);if(!reduceMotion)flash=.55*env.rain}
    flash*=Math.exp(-dt*4);
    ambT -= dt;
    if (ambT <= 0) { ambT = 0.5; setAmbience(); }
    if (mode === 'play') {
      chirpT -= dt;
      if (chirpT <= 0) { chirpT = 2.5 + Math.random() * 4; if ((env.fly > 0.5 && env.over < 0.2) || env.dawn > 0.25) chirp(); }
    }

    stormEvent(dt);
    obstacles(st,dt);
    if(!paint)return;
    const age=time-hitAt;
    const blink=!reduceMotion&&age>=0&&age<1.10&&age%.375<.105;
    drawScene({
      p,spd,blink,quality,jump:jumpY,vy:jumpVy,duck:duckPose,raise,landing:time-landingAt,
      stride:p-STAGE_START[runFrom]*N,bits,pulse:time-pulseAt,lit:mode!=='dead',
      flash,shake:Math.max(0,shake)*3.7,env,things,st,finish:I_END,
      beacon:beaconGrow,strike:time-impact,attack:time-arrival<4.5?time-arrival:charge,time
    });
  }
  for(let i=0;i<28&&!reduceMotion;i++){
    const el=document.createElement('i'),star=i<16;
    if(star)el.className='star';
    el.style.left=(star?hash(i*71)*99:10+hash(i*91)*45)+'%';
    el.style.top=(star?hash(i*51)*55:60+hash(i*13)*40)+'%';
    el.style.animationDuration=(star?2:4)+hash(i*11)*4+'s';
    el.style.animationDelay=-hash(i*7)*6+'s';
    $('embers').appendChild(el);
  }
  const vistaCanvas=$('vistaCanvas');
  const drawVista=window.lanternScene(vistaCanvas,()=>false,reduceMotion);
  let menuFrame=0,paintedAt=-1000;
  function menuTick(now){
    menuFrame=0;
    if(mode!=='title'||document.hidden||prologue?.active)return;
    if(now-paintedAt>32){
      paintedAt=now;
      drawVista({menu:true,time:reduceMotion?1:now/1000,p:0,st:0,env:{chapter:0},things:[],
        jump:0,spd:0,duck:0,raise:0,lit:true,attack:-1,flash:0,strike:100,finish:I_END});
    }
    if(!reduceMotion)menuFrame=requestAnimationFrame(menuTick);
  }
  function startVista(){
    if(!menuFrame&&mode==='title'&&!prologue?.active){
      paintedAt=-1000;menuFrame=requestAnimationFrame(menuTick);
    }
  }
  function stopVista(){cancelAnimationFrame(menuFrame);menuFrame=0}
  window.addEventListener('resize',startVista);
  document.addEventListener('visibilitychange',()=>document.hidden?stopVista():startVista());
  $('replayIntro').onclick=()=>{
    if(!prologue||paused||mode!=='title')return;
    closeGuide();stopVista();selectStage(0);audioInit();prologue.start();
  };
  stage.inert=true;endEl.inert=true;
  buildChips(); updateRecord(); drawLives();
  starsEl.textContent='✦ '+num(0);
  selectStage(unlocked);startVista();
})();
