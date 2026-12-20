(() => {
  'use strict';

  const N=24, SH=4, TREAD_PX=22;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- المراحل الست ----------
  // haz: أوزان [براميل، غربان، سواقط]  ·  every: الفاصل بين العقبات بالثواني
  const STAGES = [
    { name: 'أسفل البرج', floors: 5, tip: 'براميل تتدحرج: انقر لتقفز فوقها، أو توقّف لتنحني', haz: [1, 0, 0], gaps: false, every: [3.4, 4.6] },
    { name: 'جدار اللبلاب', floors: 5, tip: 'غربان تنقضّ: توقّف لتنحني تحتها ولا تقفز', haz: [0.5, 0.5, 0], gaps: false, every: [3.0, 4.2] },
    { name: 'برج الرموز', floors: 6, tip: 'درجات مكسورة: انقر لتقفز فوق الفجوة', haz: [0.7, 0.3, 0], gaps: true, every: [3.0, 4.0] },
    { name: 'قلب العاصفة', floors: 6, tip: 'حجارة تسقط: لا تقف على الدرجة المعلَّمة', haz: [0.45, 0, 0.55], gaps: false, every: [2.7, 3.7] },
    { name: 'أعالي الجليد', floors: 6, tip: 'جليد يتساقط ودرجات مكسورة تحت الثلج', haz: [0.2, 0.35, 0.45], gaps: true, every: [2.6, 3.5] },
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
  function nextGap(pp) {
    for (let i = Math.ceil(pp + 0.3), e = pp + 14; i < e; i++) if (gapAt(i)) return i;
    return -1;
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
  let hintUntil = 0, atGap = -9, gapTips = 0;
  let endT = 0, beaconLit = false, beaconGrow = 0, endShown = false, newRecord = false;
  let lastP = 0, spd = 0, duckPose = 0, isClimbing = false;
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
    selectStage(k);
    lives = 3; stars = 0; flamesLost = 0; runTime = 0; runFrom = k; newRecord = false;
    starsEl.textContent = '✦ ' + num(0); drawLives();
    shownFloor = -1; progKey = -1; hitAt = -10; hurtUntil = 0; jumpY = 0; jumpVy = 0; gapTips = 0;
    endT = 0; beaconLit = false; beaconGrow = 0; endShown = false; musicOn = true;
    mode = 'play';
    updateEnv(p/N,0); ambT=0;
    resetInput(); shake=0; atGap=-10; duckPose=0; lastFoot=Math.round(p);
    stage.inert=false; startEl.inert=true; endEl.inert=true;
    prev=performance.now();schedule();
    resetBattle();arrival=time;surfSound();nextHaz = time + 8.3; nextStar = time + 2.5;
    document.body.classList.remove('title');
    startEl.classList.add('hide');
    endEl.classList.add('hide'); endEl.setAttribute('aria-hidden', 'true');
    if (musicBus) musicBus.gain.value = 0.6;
    enterStage(k, false);
    if (k===0) showHint('', ['ثبّت إصبعك للصعود، وارفعه للانحناء','انقر للقفز فوق البراميل'], 6);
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
    musicOn=false; buildChips(); updateRecord(); selectStage(unlocked);
    try { playEl.focus({ preventScroll: true }); } catch (e) { /* تجاهل */ }
  }
  function relight() {
    // يكمل من مكانه ولا يعود إلى الوراء، ويخسر نجومه فقط
    lives = 3; stars = 0; starsEl.textContent = '✦ ' + num(0);
    things.length = 0;
    hitAt = -10; hurtUntil = time + 2.5; nextHaz = time + 3.5; nextStar = time + 3;
    resetInput();mode='play'; resetBattle();drawLives(); hintEl.classList.add('gone');
    if (musicBus) musicBus.gain.value = 0.6;
  }
  function startSummit() {
    resetInput();document.body.classList.add('summit');mode='summit'; endT = 0;
    things.length = 0; keys.clear(); pointerDown = false;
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
  let prev=0,lastGapTip=-10,ambT=0,chirpT=4,flash=0,nextBolt=5;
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
    const k=charge<2?0:charge<2.51?1:2;
    if(warning!==k){
      warning=k;danger.hidden=k===2;danger.classList.toggle('now',k===1);
      if(k<2)danger.textContent=k?'اقفز الآن!':'استعدّ لضربة الوحش';
      if(k===1){tone('triangle',600,920,.24,.17);buzz(30)}
    }
    if(prev<2.51&&charge>=2.51){
      smash();
      if(jumpY<4.5&&time>hurtUntil){
        hit('أصابتك ضربة الوحش');
        if(mode==='play')showHint('', ['اقفز عند ظهور «الآن» لتتفادى الضربة'],2.5);
      }else{
        tone('sine',524,1100,.4,.12);liveEl.textContent='نجوت من الصدمة';
      }
    }
    if(prev<3.56&&charge>=3.56)surfSound();
    if(charge>=4.5){endAttack();nextAttack=p+(stagesInterval[curStage]||50)}
  }
  const stagesInterval=[62,58,53,48,44,40];
  const prologue=window.createPrologue?.({
    muted:()=>muted,sound:audioInit,
    ready:()=>{
      audioInit();beginRun(selStage);startMusic();
    }
  });
  playEl.addEventListener('click',()=>{
    if(mode!=='title'||prologue?.active)return;
    audioInit();
    if(prologue&&selStage===0)prologue.start();
    else{beginRun(selStage);startMusic()}
  });
  againEl.addEventListener('click',toTitle);


  // Input is consumed by the simulation, so a burst of touch events cannot skip a hazard.
  let pointerDown=false, dragMode=false, downAt=0, originX=0, originY=0, lastX=0, lastY=0, lastDragMoveAt=-500, primaryId=-1;
  let jumpY=0, jumpVy=0, forceDuckUntil=0, pendingDistance=0, queuedJumpUntil=-1;
  const keys=new Set(), climb=$('climb'), hop=$('hop'), guide=$('guide'), pause=$('pause');
  let climbPointer=-1, paused=false, frameId=0;
  const HOLD_SPEED=4.4, JUMP_FWD=3.3;
  function advance(d){
    if(mode!=='play'||!(d>0)||jumpY>0||jumpVy>0)return;
    let np=p+d;
    const g=nextGap(p);
    if(g>=0&&np>g-.72){np=Math.max(p,g-.72);atGap=time;pendingDistance=0}
    p=Math.min(np,I_END);
  }
  function triggerJump(){
    if(mode!=='play'||paused)return;
    if(jumpY>0||jumpVy>0){
      if(jumpVy<0 && jumpY<10)queuedJumpUntil=time+.14;
      return;
    }
    jumpVy=92;forceDuckUntil=0;pendingDistance=0;queuedJumpUntil=-1;
    tone('triangle',320,620,.14,.08);
  }
  function resetInput(){
    keys.clear();pointerDown=false;primaryId=-1;climbPointer=-1;pendingDistance=0;
    dragMode=false;lastDragMoveAt=-500;queuedJumpUntil=-1;forceDuckUntil=0;
    climb.classList.remove('held');hop.classList.remove('held');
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
    if(mode==='dead'&&time-deadAt>.65){relight();return false}
    return mode==='play';
  }
  function press(e,target){
    if(e.button!==0||!wake())return false;
    try{target.setPointerCapture(e.pointerId)}catch{}
    return true;
  }
  climb.onpointerdown=e=>{
    if(climbPointer!==-1||!press(e,climb))return;
    climbPointer=e.pointerId;climb.classList.add('held');
  };
  climb.onpointerup=climb.onpointercancel=climb.onlostpointercapture=e=>{
    if(climbPointer===e.pointerId){climbPointer=-1;climb.classList.remove('held')}
  };
  hop.onpointerdown=e=>{if(press(e,hop)){hop.classList.add('held');triggerJump()}};
  hop.onpointerup=hop.onpointercancel=hop.onlostpointercapture=()=>hop.classList.remove('held');
  // A keyboard or assistive click does not dispatch a touch press.
  hop.onclick=e=>{if(!e.detail&&wake())triggerJump()};
  climb.onclick=e=>{if(!e.detail&&wake())pendingDistance=1};
  stage.onpointerdown=e=>{
    if(!press(e,stage))return;
    if(pointerDown||climbPointer!==-1){triggerJump();return}
    pointerDown=true;primaryId=e.pointerId;dragMode=false;downAt=performance.now();
    originX=lastX=e.clientX;originY=lastY=e.clientY;
  };
  stage.onpointermove=e=>{
    if(!pointerDown||e.pointerId!==primaryId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    // Ignore accumulated finger jitter while holding still.
    if(!dragMode){
      const slop=performance.now()-downAt>=175?23:10;
      if(Math.hypot(e.clientX-originX,e.clientY-originY)<slop)return;
      dragMode=true;
    }
    {
      if(dy>9&&dy>Math.abs(dx)*1.4){forceDuckUntil=time+.36;pendingDistance=0}
      else if(!jumpY&&!jumpVy){
        pendingDistance=Math.min(1.5,pendingDistance+Math.hypot(dx,Math.min(0,dy))/(TREAD_PX));
        lastDragMoveAt=performance.now();
      }
    }
    lastX=e.clientX;lastY=e.clientY;
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(e.pointerId!==primaryId)return;
    if(e.type==='pointerup'&&pointerDown&&!dragMode&&performance.now()-downAt<175)triggerJump();
    pointerDown=false;primaryId=-1;pendingDistance=0;
  };
  stage.addEventListener('wheel',e=>{
    e.preventDefault();if(!wake()||jumpY>0||jumpVy>0)return;
    pendingDistance=Math.min(2,pendingDistance+(Math.abs(e.deltaY)+Math.abs(e.deltaX))/80);
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||prologue?.active)return;
    const key=e.key.toLowerCase();
    if(guide.open)return;
    if(mode==='title'){
      if((key===' '||key==='enter')&&e.target===document.body&&!e.repeat){e.preventDefault();playEl.click()}
      return;
    }
    if(mode==='summit')return;
    if(key==='escape'||key==='p'){if(!e.repeat)openGuide();return}
    if(e.target.closest('button') && key==='enter')return;
    if(![' ','arrowup','arrowright','w','d','enter','arrowdown','s'].includes(key))return;
    e.preventDefault();
    if(e.repeat||!wake())return;
    if(key===' ')triggerJump();
    else if(key==='arrowdown'||key==='s'){forceDuckUntil=Infinity;pendingDistance=0}
    else keys.add(key);
  });
  window.addEventListener('keyup',e=>{
    const k=e.key.toLowerCase();keys.delete(k);
    if(k==='arrowdown'||k==='s')forceDuckUntil=0;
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

  function landed() {
    footstep(1);
    // إن هبط فوق الفجوة أكمل إلى حافتها البعيدة
    const g = Math.round(p);
    if (gapAt(g)) p = g + 0.62;
  }
  function spawnHazard(st) {
    if (p > I_END - 34) return;
    const w = STAGES[st].haz;
    let r = Math.random() * (w[0] + w[1] + w[2]);
    if ((r -= w[0]) < 0) {
      // برميل يتدحرج قافزاً على الدرجات نزولاً نحو المسافر
      const q = Math.min(I_END - 2, p + 15 + Math.random() * 4);
      things.push({ kind: 'barrel', q, vq: 5.4 + Math.min(2.4, st * 0.45), y: q * SH, lastBounce: Math.floor((q - p) / 1.7), passed: false, rot: 0, bounceH: 0 });
    } else if ((r -= w[1]) < 0) {
      // غراب يطير على ارتفاع الرأس
      const q = Math.min(I_END - 2, p + 17 + Math.random() * 4);
      things.push({ kind: 'raven', q, vq: 7 + st * 0.3, y: q * SH + 27, ph: Math.random() * 6, passed: false });
      caw();
    } else {
      // حجر أو جليد يسقط حيث سيبلغ المسافر لو واصل
      let q = Math.round(p + Math.max(2.5, spd * 1.75 + (Math.random() - 0.5) * 1.6));
      if (gapAt(q)) q++;
      if (q > I_END - 3) return;
      things.push({ kind: 'fall', q, ty: q * SH, y: q * SH + 150, vy: 40, wait: 0.55, ice: st === 4, v: Math.random() < 0.5 ? 0 : 1 });
    }
  }
  function spawnStar(kind) {
    let q = Math.round(p + 5 + spd + Math.random() * 8);
    if (gapAt(q)) q++;
    if (q > I_END - 4) return;
    things.push({ kind, q, y: q * SH + 130, ty: q * SH, vy: 46, rest: 0 });
  }
  function hit(why) {
    lives--; flamesLost++; drawLives();
    hitAt=time; hurtUntil = time + 2;
    thud(900, 0.25, 0.5); tone('sawtooth', 220, 60, 0.35, 0.12); buzz(120);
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
  function frame(now) {
    frameId=0;
    if(paused || mode==='title' || document.hidden)return;
    // Simulate small slices even on a delayed frame. Never skip across a collision
    // or the dodge window, and do not replay an entire tab suspension on return.
    const elapsed = Math.min(.20, Math.max(0, (now-prev)/1000));
    prev=now;
    const ticks=Math.max(1, Math.ceil(elapsed*60-1e-6)), dt=elapsed/ticks;
    for(let i=ticks-1;i>=0;i--) simulate(now-i*dt*1000,dt,i===0);
    schedule();
  }
  function simulate(now,dt,paint){
    time+=dt;
    if (time > hintUntil) { hintEl.classList.add('gone'); hintUntil = Infinity; }

    // ---- الحركة ----
    const airborne = jumpY > 0 || jumpVy > 0;
    if (mode === 'play') {
      runTime += dt;
      const holding=climbPointer!==-1 || (pointerDown&&!dragMode&&now-downAt>=175);
      if(time>=forceDuckUntil&&!airborne){
        const drag=Math.min(pendingDistance,dt*8);
        pendingDistance-=drag;
        advance(Math.max(drag,(holding||keys.size)?HOLD_SPEED*dt:0));
      }
      if (airborne) p = Math.min(I_END, p + JUMP_FWD * dt);       // القفزة تحمله إلى الأمام
    }
    spd += ((p-lastP)/Math.max(dt,.001)-spd)*(1-Math.exp(-17*dt)); lastP=p;

    if (airborne) {
      jumpY += (jumpVy-130*dt)*dt; jumpVy-=260*dt;
      if(jumpY<=0){jumpY=jumpVy=0;landed();if(queuedJumpUntil>=time)triggerJump()}
    }
    const blocked = time - atGap < 0.12;
    const holding=climbPointer!==-1||(pointerDown&&!dragMode&&now-downAt>=175);
    const dragging=pendingDistance>0||(pointerDown&&dragMode&&now-lastDragMoveAt<75);
    isClimbing=mode==='play'&&time>=forceDuckUntil&&!blocked&&(holding||dragging||keys.size>0);
    const targetDuck = (!isClimbing && jumpY <= 1 && mode === 'play') ? 1 : 0;
    duckPose += (targetDuck - duckPose) * (1-Math.exp(-43*dt));
    if (blocked && mode === 'play' && gapTips < 3 && time - lastGapTip > 5) {
      gapTips++; lastGapTip = time;
      showHint('', ['انقر لتقفز فوق الدرجة المكسورة'], 2.8);
    }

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
    if(isClimbing&&Math.floor(p)!==lastFoot&&!airborne){lastFoot=Math.floor(p);footstep(lastFoot%2)}
    if(env.rain>.5&&(nextBolt-=dt)<0){nextBolt=5+Math.random()*6;thunder(.1);if(!reduceMotion)flash=.55*env.rain}
    flash*=Math.exp(-dt*4);
    ambT -= dt;
    if (ambT <= 0) { ambT = 0.5; setAmbience(); }
    if (mode === 'play') {
      chirpT -= dt;
      if (chirpT <= 0) { chirpT = 2.5 + Math.random() * 4; if ((env.fly > 0.5 && env.over < 0.2) || env.dawn > 0.25) chirp(); }
    }

    stormEvent(dt);
    // ---- العقبات والنجوم ----
    if (mode === 'play') {
      if (charge<0 && time > nextHaz && p > STAGE_START[runFrom] * N + 4) {
        spawnHazard(st);
        const ev = STAGES[st].every;
        nextHaz = time + ev[0] + Math.random() * (ev[1] - ev[0]);
      }
      if (time > nextStar) {
        spawnStar(lives < 3 && Math.random() < 0.3 ? 'ember' : 'star');
        nextStar = time + 3 + Math.random() * 4;
      }
    }
    for (let i = things.length - 1; i >= 0; i--) {
      const o = things[i];
      if (o.kind === 'barrel') {
        o.q -= o.vq * dt;
        o.rot += o.vq * dt * 3.2;
        if (o.q < p - 9) { things.splice(i, 1); continue; }
        // يرتكز على الدرج قبل المسافر وبعده، ويعلو في قوس فوق موضعه
        const relQ = o.q - p, bouncePeriod = 1.7;
        o.bounceH = Math.abs(Math.cos(relQ * Math.PI / bouncePeriod)) * ((relQ > -1 && relQ < 1) ? 26 : 16);
        o.y = o.q * SH + o.bounceH + 3;
        const front=relQ>-1;
        const bIdx = Math.floor((relQ + bouncePeriod * 0.5) / bouncePeriod);
        if (bIdx !== o.lastBounce) {
          o.lastBounce = bIdx;
          if (front && Math.abs(relQ) < 9) {

            thud(320, 0.09, Math.max(0.06, 0.24 * (1 - Math.abs(relQ) / 10)));
          }
        }
        if (mode === 'play' && Math.abs(relQ) < 0.48) {
          const safe = jumpY > 8.5 || !isClimbing || duckPose > 0.55;
          if (!safe && time > hurtUntil) {

            things.splice(i, 1);
            hit('أصابك برميل');
            continue;
          } else if (!o.passed && relQ <= 0) { o.passed = true; tone('sine', 540, 760, 0.14, 0.06); }
        }
      } else if (o.kind === 'raven') {
        o.q -= o.vq * dt;
        if (o.q < p - 9) { things.splice(i, 1); continue; }
        const relQ = o.q - p;
        o.y = o.q * SH + 27 + Math.sin(time * 6 + o.ph) * 2.5;
        if (mode === 'play' && !o.passed && Math.abs(relQ) < 0.5) {
          // ينجو المنحني فقط؛ القافز يصطدم به
          const safe = (!isClimbing || duckPose > 0.55) && jumpY < 6;
          if (!safe && time > hurtUntil) {
            things.splice(i, 1);
            hit('أصابك غراب');
            continue;
          } else if (relQ <= 0) { o.passed = true; tone('sine', 540, 760, 0.14, 0.06); }
        }
      } else if (o.kind === 'fall') {
        if (o.q < p - 4) { things.splice(i, 1); continue; }
        if (o.wait > 0) {
          o.wait -= dt;

          continue;
        }
        o.vy += 170 * dt; o.y -= o.vy * dt;
        if (o.y <= o.ty + 2) {

          if (Math.abs(o.ty - meY) < 90) {
            shake = Math.max(shake, 0.12);
            if (o.ice) { tone('sine', 2600, 1700, 0.18, 0.06); tone('sine', 3300, 2100, 0.22, 0.05, 0.04); thud(600, 0.12, 0.2); }
            else { thud(260, 0.3, 0.35); tone('sine', 90, 40, 0.25, 0.18); }
          }
          const struck = mode === 'play' && Math.abs(o.q - p) < 0.75 && jumpY < 14 && time > hurtUntil;
          things.splice(i, 1);
          if (struck) hit(o.ice ? 'أصابك الجليد' : 'أصابك حجر');
        }
      } else {
        if (o.q < p - 3) { things.splice(i, 1); continue; }
        if (o.rest === 0) { o.y -= o.vy * dt; if (o.y <= o.ty + 6) { o.y = o.ty + 6; o.rest = time; } }
        if (mode === 'play' && Math.abs(o.q - p) < 0.9 && Math.abs(o.y - (meY + jumpY + 10)) < 22) {
          if (o.kind === 'ember') {
            if (lives < 3) { lives++; drawLives(); }
            liveEl.textContent = 'عادت إليك شعلة';
            tone('triangle', 440, 880, 0.35, 0.09);
          } else {
            stars++; starsEl.textContent = '✦ ' + num(stars);
            const f0 = [659, 784, 880, 988, 1175][stars % 5];
            tone('sine', f0, 0, 0.35, 0.08); tone('sine', f0 * 1.5, 0, 0.45, 0.05, 0.07);
            if (stars % 3 === 0 && lives < 3) { lives++; drawLives(); liveEl.textContent = 'عادت إليك شعلة'; }
          }
          things.splice(i, 1);
        }
      }
    }
    if(!paint)return;
    const age=time-hitAt;
    const blink=!reduceMotion&&age>=0&&age<1.10&&age%.375<.105;
    drawScene({
      p,spd,blink,jump:jumpY,duck:duckPose,raise,lit:mode!=='dead',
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
  stage.inert=true;endEl.inert=true;
  buildChips(); updateRecord(); drawLives();
  starsEl.textContent='✦ '+num(0);
  selectStage(unlocked);
})();
