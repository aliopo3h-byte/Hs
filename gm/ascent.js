(() => {
  'use strict';

  // ---------- ثوابت العالم (كل وحدة عالم = S بكسل) ----------
  const S = 2, TAU = Math.PI * 2;
  const RW = 44;                  // نصف قطر البرج
  const RS = 62;                  // طرف الدرجة الخارجي
  const RM = 53;                  // خط سير المسافر
  const RG = 84;                  // نصف قطر الصخرة التي يقوم عليها البرج
  const N = 24, DA = TAU / N;     // درجات كل لفّة
  const SH = 4, REV = N * SH, TH = 6;
  const TREAD_PX = RM * DA * S, RISE_PX = SH * S;   // المسافة بين درجتين على الشاشة
  const TILT = 0.32, TS = TILT * S;
  const MOON_A = 0.9;             // اتجاه ضوء القمر في العالم
  const SUN_A = MOON_A + 2.6;     // اتجاه الفجر
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- المراحل الست ----------
  // haz: أوزان [براميل، غربان، سواقط]  ·  every: الفاصل بين العقبات بالثواني
  const STAGES = [
    { name: 'أسفل البرج', floors: 5, tip: 'براميل تتدحرج: انقر لتقفز فوقها، أو توقّف لتنحني', haz: [1, 0, 0], gaps: false, every: [3.4, 4.6], ghost: 0.3 },
    { name: 'جدار اللبلاب', floors: 5, tip: 'غربان تنقضّ: توقّف لتنحني تحتها ولا تقفز', haz: [0.5, 0.5, 0], gaps: false, every: [3.0, 4.2], ghost: 0.25 },
    { name: 'برج الرموز', floors: 6, tip: 'درجات مكسورة: انقر لتقفز فوق الفجوة', haz: [0.7, 0.3, 0], gaps: true, every: [3.0, 4.0], ghost: 0.75 },
    { name: 'قلب العاصفة', floors: 6, tip: 'حجارة تسقط: لا تقف على الدرجة المعلَّمة', haz: [0.45, 0, 0.55], gaps: false, every: [2.7, 3.7], ghost: 0.1 },
    { name: 'أعالي الجليد', floors: 6, tip: 'جليد يتساقط ودرجات مكسورة تحت الثلج', haz: [0.2, 0.35, 0.45], gaps: true, every: [2.6, 3.5], ghost: 0.2 },
    { name: 'طريق المنارة', floors: 5, tip: 'كل ما مرّ بك دفعة واحدة، والمنارة فوقك', haz: [0.34, 0.33, 0.33], gaps: true, every: [2.3, 3.2], ghost: 0 }
  ];
  const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'الأخيرة'];
  const STAGE_START = [];
  let TOP_FLOOR = 0;
  for (const s of STAGES) { STAGE_START.push(TOP_FLOOR); TOP_FLOOR += s.floors; }
  const I_END = TOP_FLOOR * N;    // آخر درجة
  const TOPY = TOP_FLOOR * REV;   // ارتفاع سطح البرج
  const MERLON = 9;               // ارتفاع شرفات السطح
  const stageOfFloor = f => { let k = 0; for (let i = 1; i < STAGES.length; i++) if (f >= STAGE_START[i]) k = i; return k; };
  // مواقد تعيد الشعلات: عند بداية كل مرحلة وفي منتصفها
  const CHECKPOINTS = new Set();
  STAGES.forEach((s, k) => { if (k) CHECKPOINTS.add(STAGE_START[k]); CHECKPOINTS.add(STAGE_START[k] + Math.ceil(s.floors / 2)); });

  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('c'), ctx = canvas.getContext('2d', { alpha: true });
  const floorEl = $('floor'), livesEl = $('lives'), starsEl = $('stars'), progEl = $('prog');
  const hintEl = $('hint'), bannerEl = $('banner'), liveEl = $('live'), muteEl = $('mute');
  const startEl = $('start'), playEl = $('play'), recordEl = $('record'), stagesEl = $('stages'), stageNameEl = $('stagename');
  const endEl = $('end'), againEl = $('again');

  const mod = (a, n) => ((a % n) + n) % n;
  const wrap = a => mod(a + Math.PI, TAU) - Math.PI;
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function hash(n) {
    n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13;
    n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  function vnoise(x, y, perX, perY) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const x0 = mod(xi, perX), x1 = mod(xi + 1, perX), y0 = mod(yi, perY), y1 = mod(yi + 1, perY);
    const a = hash(x0 * 374761 + y0 * 668265 + 11), b = hash(x1 * 374761 + y0 * 668265 + 11);
    const c = hash(x0 * 374761 + y1 * 668265 + 11), d = hash(x1 * 374761 + y1 * 668265 + 11);
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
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
  const env = { over: 0, rain: 0, snow: 0, aur: 0, dawn: 0, sea: 0, mist: 0, fly: 0, leaf: 0, rune: 0, moon: 1, star: 1 };
  function updateEnv(alt, endK) {
    const B = STAGE_START;
    env.over = sstep(B[3] - 2.5, B[3] + 0.4, alt) * (1 - sstep(B[4] - 0.6, B[4] + 0.9, alt));
    env.rain = sstep(B[3], B[3] + 0.8, alt) * (1 - sstep(B[4] - 0.7, B[4] + 0.3, alt));
    env.snow = sstep(B[4] + 0.1, B[4] + 1, alt) * (1 - sstep(B[5] - 0.3, B[5] + 1.2, alt));
    env.aur = sstep(B[4] + 0.6, B[4] + 2, alt) * (1 - sstep(B[5] - 0.8, B[5] + 0.6, alt));
    env.sea = sstep(B[4] - 0.4, B[4] + 1.2, alt);
    env.dawn = clamp01(sstep(B[5], TOP_FLOOR, alt) * 0.5 + endK * 0.5);
    env.mist = sstep(0.7, 2, alt) * (1 - sstep(B[3] - 2, B[3], alt));
    env.fly = 1 - sstep(B[2] - 1.5, B[2], alt);
    env.leaf = sstep(B[1], B[1] + 0.8, alt) * (1 - sstep(B[2] - 0.6, B[2] + 0.4, alt));
    env.rune = sstep(B[2], B[2] + 0.8, alt) * (1 - sstep(B[3] - 0.6, B[3] + 0.4, alt));
    // Stage selection starts in that stage's own weather, including on a fresh visit.
    const stage=stageOfFloor(Math.floor(alt));
    env.chapter=stage>runFrom?stage-1+sstep(0,.65,alt-B[stage]):stage;
    if(stage===runFrom&&alt<B[stage]+1.2){
      if(stage===1)env.leaf=1;
      if(stage===2)env.rune=1;
      if(stage===3)env.rain=1;
      if(stage===4)env.snow=1;
    }
    if(stage===5)env.dawn=Math.max(env.dawn,.64+.34*sstep(B[5],TOP_FLOOR,alt));
    env.moon = 1 - env.over;
    env.star = (1 - env.over) * (1 - env.dawn * 0.9);
  }

  // ---------- الشاشة ----------
  let W = 290, H = 580, PXC = 1.4, img = null, data32 = null, buf = null, material = null, cx = 145;
  const RC = RW * S;
  const CU = Math.round(TAU * RC);
  const CH = 64;
  const LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  const pack = c => (LE ? (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) : (c[0] << 24 | c[1] << 16 | c[2] << 8 | 255)) >>> 0;
  let tx0 = 0, tx1 = 0, colPhi, colCos, colDep, colU, colXw, colDw;
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    // The scenery is drawn by the compositor. Keep only the interactive layer in RAM.
    PXC = Math.max(vw / 770, vh / 720, Math.min(vw / 312, vh / 378));
    W = Math.ceil(vw / PXC); H = Math.ceil(vh / PXC);
    canvas.width = W; canvas.height = H;
    canvas.style.width = (W * PXC) + 'px';
    canvas.style.height = (H * PXC) + 'px';
    canvas.style.alignSelf = 'start';
    img = ctx.createImageData(W, H);
    data32 = new Uint32Array(img.data.buffer);
    buf = new Float32Array(W * H);
    material = new Uint8Array(W*H);
    cx = W >> 1;
    tx0 = Math.max(0, cx - RC); tx1 = Math.min(W - 1, cx + RC - 1);
    const n = tx1 - tx0 + 1;
    colPhi = new Float32Array(n); colCos = new Float32Array(n); colDep = new Int32Array(n);
    colU = new Float32Array(n); colXw = new Float32Array(n); colDw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const X = tx0 + i - cx + 0.5, ph = Math.asin(Math.max(-1, Math.min(1, X / RC))), c = Math.cos(ph);
      colPhi[i] = ph; colCos[i] = c; colDep[i] = Math.round(RC * c * TILT);
      colU[i] = ph / TAU * CU; colXw[i] = X / S; colDw[i] = RW * c;
    }
  }
  let lastVW = window.innerWidth, lastVH = window.innerHeight;
  window.addEventListener('resize', () => {
    const dw = Math.abs(window.innerWidth - lastVW), dh = Math.abs(window.innerHeight - lastVH);
    if(dw<2&&dh<2)return;
    lastVW = window.innerWidth; lastVH = window.innerHeight; resize();
  });
  resize();

  // The wall, the outside lip of each step and the torch have independent ramps.
  // Build packed colour tables only as the stage changes, never per pixel.
  const stone = [
    ['100d27','201c43','34315b','514c79','786793','b798b3','ffe0bb'],
    ['091627','142638','22444d','39645b','668264','acc887','f8ebae'],
    ['120d29','241741','48265d','6a407d','ae69c0','d0acef','ffe8f2'],
    ['0a1025','141e3f','213354','3a5377','6283ab','91b8dc','f3faff'],
    ['0a162f','122953','235180','417dab','7bbacc','c3e8ed','ffffff'],
    ['191531','332243','543355','925768','cd896c','f2c38f','fff5ca']
  ];
  const warm = ['120c22','392039','70333b','b55a39','ed8b47','ffcb6b','fff8c6'];
  const tables = new Uint32Array(256 * 40);
  const rgb = h => [0,2,4].map(i => parseInt(h.slice(i,i+2),16));
  function ramp(slot, stops) {
    const colors = stops.map(rgb);
    for (let i=0; i<256; i++) {
      const pos=i*(colors.length-1)/255, j=Math.min(colors.length-2, Math.floor(pos));
      tables[slot*256+i]=pack(colors[j].map((v,c)=>Math.round(v+(colors[j+1][c]-v)*(pos-j))));
    }
  }
  ramp(1,warm);
  ramp(2,['140f2a','352846','61384b','b46e5b','ecab75','ffdaa0','fff2be']);
  ramp(3,['33151c','c4501d','ff9223','ffd042','fff79d']);
  ramp(4,['321023','ac2136','ff5643','ffcc93']);
  ramp(5,['110c20','43202b','813722','ba6435','f09948','ffca8e','fff4db']);
  ramp(6,['131329','292d53','3f4977','6e78ac','949dcd','c5dbf5','fff4e0']);
  ramp(7,['111228','39335a','776883','a88c91','e4c198','fff0bf']);
  // Preblend sixteen levels from cool moonlight to firelight to avoid hard edges.
  const colorBytes=new Uint8Array(tables.buffer);
  function blendRamps(start,cold,hot){
    for(let j=0;j<16;j++){
      const w=j/15, target=(start+j)*1024;
      for(let z=0;z<1024;z++){
        const v=colorBytes[cold*1024+z];
        colorBytes[target+z]=Math.round(v+(colorBytes[hot*1024+z]-v)*w);
      }
    }
  }
  blendRamps(24,6,2);
  const weather=$('weather'), valley=$('valley');
  let colorKey=-1,skyStep=-1,lastFlash=-1;
  const skyNear=$('skyNear'),skyFar=$('skyFar');
  // The six panoramas end at the skyline. The moving surface below it is geometry.
  const skies=[['vault',0],['horizons',0],['vault',1],['vault',2],['horizons',1],['horizons',2]];
  function setSky(el,st){
    const [sheet,strip]=skies[st];
    el.style.backgroundImage='url('+sheet+'.webp)';
    el.style.backgroundPosition='50% '+[.34,50,99.66][strip]+'%';
  }
  let span=0,skyH=0,screenKey='';
  function skyLine(horizon){
    const size=innerWidth+'x'+innerHeight;
    if(screenKey!==size){
      screenKey=size;
      span=Math.round(Math.max(innerWidth*1.09,innerHeight*1.17));
      skyH=Math.ceil(innerHeight*(innerWidth>innerHeight?.442:.493));
      valley.style.width=span+'px';valley.style.height=skyH+'px';
    }
    const drift=reduceMotion?0:Math.sin(cam*.30+time*.056)*Math.min((span-innerWidth)*.23,innerWidth*.032,37);
    const x=(innerWidth-span)*.74+drift;
    const bottom=innerHeight*horizon+3;
    valley.style.transform='translate3d('+x.toFixed(1)+'px,'+(bottom-skyH).toFixed(1)+'px,0) scaleY('+Math.max(1,bottom/skyH)+')';
  }
  function updatePalette(alt){
    const s=stageOfFloor(Math.floor(alt)), k=s && s>runFrom ? Math.floor(sstep(0,.65,alt-STAGE_START[s])*24) : 24;
    if(colorKey!==s*25+k){
      colorKey=s*25+k;
      const a=stone[Math.max(0,s-1)].map(rgb), b=stone[s].map(rgb);
      const mix=b.map((row,i)=>row.map((v,c)=>Math.round(a[i][c]+(v-a[i][c])*k/24)));
      for(let i=0;i<256;i++){
        const u=i*6/255,j=Math.min(5,u|0);
        tables[i]=pack(mix[j].map((v,c)=>Math.round(v+(mix[j+1][c]-v)*(u-j))));
      }
      blendRamps(8,0,7);
      if(skyStep!==s){
        skyStep=s;
        setSky(skyFar,Math.max(0,s-1));setSky(skyNear,s);
      }
      skyNear.style.opacity=String(k/24);
      weather.style.backgroundColor=['#04131a09','#10342a0f','#3620460a','#07152912','#6697ac09','#eea25407'][s];
    }
  }
  function background(){
    if(!draw3D)skyLine(.49);
    const flashKey=reduceMotion?0:Math.round(flash*12);
    if(flashKey!==lastFlash){
      lastFlash=flashKey;
      weather.style.boxShadow=flashKey?'inset 0 0 0 100vmax rgba(225,225,255,'+flashKey/30+')':'none';
    }
  }

  // ---------- نسيج سطح البرج: جدار مختلف لكل مرحلة ----------
  const TRANSP = 9;               // فراغ يُرى من خلاله (بين شرفات السطح)
  const winCache = new Map();
  function winsAt(n) {
    let w = winCache.get(n);
    if (w) return w;
    w = [];
    if (n >= 0 && n < TOP_FLOOR - 1) {
      for (let j = 0; j < 2; j++) {
        const h = hash(n * 7919 + j * 101 + 13);
        if (h > (j ? 0.5 : 0.82)) continue;
        // النافذة فوق رأس المسافر عند مروره، وبعيدة عن أحزمة الطوابق
        const f = j ? 0.76 + hash(n * 31 + 7) * 0.2 : 0.03 + hash(n * 57 + 3) * 0.16;
        const st = stageOfFloor(j ? n + 1 : n);
        w.push({ a: f * TAU, y: (f + n) * REV + 38, glow: st === 3 ? false : st === 5 ? true : h < (j ? 0.28 : 0.5), st });
      }
    }
    winCache.set(n, w);
    if (winCache.size > 200) winCache.clear();
    return w;
  }

  // حجارة غير منتظمة بفواصل غائرة وحبيبات وبقع رطوبة
  function bricks(a, wy) {
    const row = Math.floor(wy / 7), yl = (wy - row * 7) / 7;
    const bu = a / TAU * 20 + (row & 1) * 0.5;
    let bi = Math.floor(bu);
    const edge = k => k + (hash(row * 131 + mod(k, 20) * 17 + 1) - 0.5) * 0.34;
    if (bu < edge(bi)) bi--; else if (bu >= edge(bi + 1)) bi++;
    const e0 = edge(bi), fr = (bu - e0) / (edge(bi + 1) - e0);
    const jointH = 0.085 + hash(row * 7 + 3) * 0.03;
    if (yl < jointH || fr < 0.035) return 0.06;
    const hb = hash(row * 131 + mod(bi, 20) * 17);
    let m = 0.24 + hb * 0.2;
    m += (vnoise(a / TAU * 240, wy * 0.95, 240, 4096) - 0.5) * 0.16;
    const damp = vnoise(a / TAU * 24, wy / 34, 24, 4096);
    if (damp > 0.6) m *= 1 - Math.min(0.45, (damp - 0.6) * 1.6);
    if (hb > 0.93) m *= 0.62;
    return Math.max(0.07, m);
  }

  // لبلاب: أوراق متراكبة كالحراشف، وخيوط تتدلّى من أطراف الكتلة
  function ivyWall(a, wy) {
    const u = a / TAU;
    const nv = vnoise(u * 9, wy / 26, 9, 4096) * 0.72 + vnoise(u * 27, wy / 9, 27, 4096) * 0.28;
    let cover = nv > 0.52;
    if (!cover) {
      const sc = Math.floor(u * 81);
      if (hash(sc * 13 + 5) > 0.7) {
        const up = vnoise(u * 9, (wy + 9) / 26, 9, 4096) * 0.72 + vnoise(u * 27, (wy + 9) / 9, 27, 4096) * 0.28;
        const up2 = vnoise(u * 9, (wy + 20) / 26, 9, 4096);
        cover = up > 0.52 || up2 > 0.6;
      }
      if (!cover) return bricks(a, wy);
    }
    const gy = wy / 3.4, row = Math.floor(gy);
    const fx0 = u * 81 + (row & 1) * 0.5, col = Math.floor(fx0), cid = mod(col, 81);
    const hx = hash(cid * 57 + row * 113 + 9);
    const lx = fx0 - col - 0.5 - (hx - 0.5) * 0.3, ly = gy - row - 0.5 - (hash(cid * 31 + row * 71) - 0.5) * 0.3;
    const d = Math.abs(lx) * 1.35 + Math.abs(ly) * (ly < 0 ? 0.95 : 1.5);   // الورقة مدبّبة إلى الأسفل
    if (d > 0.64) return 0.03;
    if (Math.abs(lx) < 0.07 && ly < 0.2) return 0.2;                          // عِرق الورقة
    return 0.36 + hx * 0.5 + (ly > 0 ? 0.1 : 0);
  }

  // حجارة كبيرة منحوتة، في بعضها رموز تتوهّج، وحزام كتابة في منتصف كل طابق
  function runeWall(a, wy, fb) {
    const u = a / TAU;
    if (fb > 45.5 && fb < 54.2) {
      if (fb < 46.4 || fb > 53.3) return 0.62;
      const cu = u * 72, cell = Math.floor(cu), ci = Math.floor((cu - cell) * 5), ri = Math.floor((fb - 46.4) / 1.38);
      if (ci >= 1 && ci <= 3 && hash(cell * 91 + (ci === 3 ? 1 : ci) * 7 + ri * 13 + 5) > 0.42) return -0.78;
      return 0.1;
    }
    const row = Math.floor(wy / 14);
    const bu = u * 10 + (row & 1) * 0.5, bi = Math.floor(bu), fr = bu - bi, frv = mod(wy, 14) / 14;
    if (frv < 0.05 || fr < 0.025) return 0.06;
    const id = row * 131 + (bi % 10) * 17;
    if (hash(id) < 0.32) {
      const ci = Math.floor((fr - 0.5) * 27.6 / 1.7 + 2.5), ri = Math.floor((frv - 0.5) * 14 / 1.7 + 2.5);
      if (ci >= 0 && ci < 5 && ri >= 0 && ri < 5 && hash(id * 91 + (ci > 2 ? 4 - ci : ci) * 7 + ri * 13) > 0.5) return -0.9;
    }
    return 0.28 + hash(id + 5) * 0.14 + (vnoise(u * 170, wy * 0.8, 170, 4096) - 0.5) * 0.1;
  }

  // حجر داكن مبلول تسيل عليه خيوط الماء، وأطواق حديد مبرشمة
  function stormWall(a, wy, fb) {
    const u = a / TAU;
    if (fb > 46 && fb < 50.4) {
      if (fb < 46.7 || fb > 49.7) return 0.5;
      const rv = mod(u * 36, 1);
      return rv > 0.4 && rv < 0.6 && fb > 47.4 && fb < 49 ? 0.95 : 0.07;
    }
    const row = Math.floor(wy / 10), yl = wy / 10 - row;
    const bu = u * 14 + (row & 1) * 0.5, bi = Math.floor(bu), fr = bu - bi;
    if (yl < 0.07 || fr < 0.03) return 0.04;
    let m = 0.15 + hash(row * 131 + (bi % 14) * 17) * 0.1 + (vnoise(u * 200, wy * 0.8, 200, 4096) - 0.5) * 0.12;
    if (yl > 0.88) m *= 1.6;                                                  // حافة مبلولة تلتقط الضوء
    const rc = Math.floor(u * 46);
    if (hash(rc * 7 + 1) > 0.58) {
      const off = u * 46 - rc - 0.5 - 0.24 * Math.sin(wy * 0.11 + rc);
      if (Math.abs(off) < 0.075) m = 0.42 + 0.4 * hash(Math.floor(wy / 3) * 13 + rc);
    }
    return Math.max(0.05, m);
  }

  // ثلج يستقرّ على حواف الحجارة، وبقع صقيع
  function iceWall(a, wy) {
    const u = a / TAU;
    const row = Math.floor(wy / 7), yl = (wy - row * 7) / 7;
    // الثلج يتراكم أكواماً متفرقة لا صفوفاً منتظمة
    const drift = vnoise(u * 11, wy / 30, 11, 4096) * 0.7 + vnoise(u * 33, row * 1.7, 33, 4096) * 0.3;
    if (drift > 0.5 && yl > 1 - (drift - 0.5) * 2.4 - vnoise(u * 60, row * 3.1, 60, 4096) * 0.22) return 0.93;
    let m = bricks(a, wy) * 1.12;
    const fr = vnoise(u * 30, wy / 12, 30, 4096);
    if (fr > 0.6) m = Math.min(0.88, m + 0.22 + 0.3 * hash(Math.floor(u * 276) * 7 + Math.floor(wy * 2) * 13));
    return m;
  }

  // حجر فاتح مصقول، ورواق أقواس منحوت في منتصف كل طابق
  function summitWall(a, wy, fb) {
    const u = a / TAU;
    if (fb > 43 && fb < 63.5) {
      if (fb < 44 || fb > 62.5) return 0.85;
      const cu = mod(u * 18, 1) - 0.5;
      if (Math.abs(cu) > 0.4) return Math.abs(cu) > 0.47 ? 0.3 : 0.74;        // عمود بين قوسين
      const x = cu * 15.36, y = fb - 44, r = 5.6;
      const inside = y < 11.5 ? Math.abs(x) < r : x * x + (y - 11.5) * (y - 11.5) < r * r;
      if (!inside) return 0.6;
      const edge = y < 11.5 ? r - Math.abs(x) : r - Math.sqrt(x * x + (y - 11.5) * (y - 11.5));
      if (edge < 0.9) return x < 0 || y > 11.5 ? 0.1 : 0.42;                   // ظل داخل التجويف
      return 0.26 + y * 0.006;
    }
    const row = Math.floor(wy / 9), yl = wy / 9 - row;
    const bu = u * 16 + (row & 1) * 0.5, bi = Math.floor(bu), fr = bu - bi;
    if (yl < 0.05 || fr < 0.022) return 0.2;
    return 0.5 + hash(row * 131 + (bi % 16) * 17) * 0.12 + (vnoise(u * 160, wy * 0.7, 160, 4096) - 0.5) * 0.07;
  }

  function towerBase(a, wy) {
    // السطح: شرفات حجرية بينها فراغ
    if (wy >= TOPY) {
      if (wy >= TOPY + MERLON) return TRANSP;
      const seg = mod(a / TAU * 18, 1);
      if (seg > 0.56) return TRANSP;
      if (wy > TOPY + MERLON - 1.3) return 0.92;
      if (seg < 0.035 || seg > 0.525) return 0.22;
      return 0.5 + hash(Math.floor(a / TAU * 18) * 7 + Math.floor(wy * 0.4)) * 0.1;
    }
    const n0 = Math.floor(wy / REV);
    for (let n = n0; n >= n0 - 1; n--) {
      const ws = winsAt(n);
      for (let q = 0; q < ws.length; q++) {
        const w = ws[q];
        const ax = wrap(a - w.a) * RW, ay = wy - w.y, aax = ax < 0 ? -ax : ax;
        if (aax > 12 || ay < -3 || ay > 36) continue;
        if (ay < 0) return w.st === 4 && ay > -1.6 ? 1 : 0.95;                 // العتبة (عليها ثلج في الأعالي)
        const up = ay - 20;
        if (!(aax <= 10 && (ay < 20 || (aax + 6) * (aax + 6) + up * up <= 272))) continue;
        const inInner = ay >= 2 && aax <= 8 && (ay < 20 || (aax + 6) * (aax + 6) + up * up <= 204);
        if (!inInner) return 0.95;
        if ((ax >= -0.6 && ax < 0.6) || (ay >= 13 && ay < 14.2)) return 0.85;
        if (!w.glow) return mod(ax, 4) < 0.8 ? 0.7 : 0;
        if (mod(ax + ay, 6) < 0.7 || mod(ax - ay, 6) < 0.7) return 0;
        return -0.62;
      }
    }
    if (wy < 6) return mod(wy, 6) < 0.6 || mod(a / TAU * 12, 1) < 0.04 ? 0.08 : 0.5;
    const fb = wy - n0 * REV, st = stageOfFloor(n0);
    if (n0 > 0 && STAGE_START[st] === n0) {
      // إفريز عريض بأسنان حجرية يفصل بين مرحلتين
      if (fb < 8.6) {
        if (fb < 1.3 || fb > 7.4) return 0.88;
        if (fb < 2.3) return 0.1;
        return mod(a / TAU * 48, 1) < 0.5 ? 0.72 : 0.09;
      }
    } else {
      if (fb < 1.3) return 0.78;
      if (fb < 2.6) return 0.1;
    }
    if (fb > REV - 1.2) return 0.55;
    if (st === 4) {
      // دلّايات جليد تحت حزام كل طابق
      const below = REV - fb, col = Math.floor(a / TAU * 92), hh = hash(col * 17 + n0 * 5);
      if (hh > 0.42) {
        const len = 3 + hh * 9;
        if (below < len) {
          const fx = Math.abs(a / TAU * 92 - col - 0.5), wd = 0.42 * (1 - below / len);
          if (fx < wd) return fx > wd - 0.13 ? 0.3 : 0.97;
        }
      }
      return iceWall(a, wy);
    }
    if (st === 1) return ivyWall(a, wy);
    if (st === 2) return runeWall(a, wy, fb);
    if (st === 3) return stormWall(a, wy, fb);
    if (st === 5) return summitWall(a, wy, fb);
    return bricks(a, wy);
  }
  function towerTex(a, wy) {
    const m = towerBase(a, wy);
    if (m <= 0 || m > 5) return m;
    // ظل الدرج على الجدار: أغمق تحته مباشرة، وأثر خفيف فوقه
    const hs = mod(wy - a / TAU * REV, REV);
    if (hs > REV - TH - 11 && hs <= REV - TH + 1) return m * (0.32 + 0.6 * (REV - TH + 1 - hs) / 12);
    if (hs < 2.2) return m * 0.7;
    return m;
  }

  // قطع النسيج تُبنى على مهل قبل أن تظهر، ومع كل قطعة ميل سطحها لإضاءة النقش البارز
  const chunks = new Map();
  const GS = 250;
  let pend = null;
  function texRow(t, off, wy) { for (let u = 0; u < CU; u++) t[off + u] = towerTex(u / CU * TAU, wy); }
  function finishChunk(cy, t) {
    const m = new Float32Array(CU * CH), gx = new Int8Array(CU * CH), gy = new Int8Array(CU * CH);
    for (let r = 0, o = 0; r < CH; r++) for (let u = 0; u < CU; u++, o++) {
      const i = (r + 1) * CU + u, v = t[i];
      m[o] = v;
      if (v > 0 && v < 5) {
        let a = t[i - CU + (u ? CU - 1 : 2 * CU - 1)], b = t[i - CU + (u < CU - 1 ? CU + 1 : 1)], c = t[i - CU], d = t[i + CU];
        if (!(a > 0 && a < 5)) a = v; if (!(b > 0 && b < 5)) b = v;
        if (!(c > 0 && c < 5)) c = v; if (!(d > 0 && d < 5)) d = v;
        const dx = (b - a) * GS, dy = (d - c) * GS;
        gx[o] = dx > 127 ? 127 : dx < -127 ? -127 : dx;
        gy[o] = dy > 127 ? 127 : dy < -127 ? -127 : dy;
      }
    }
    const c = { m, gx, gy };
    chunks.set(cy, c);
    if (chunks.size > 28) for (const key of chunks.keys()) if (Math.abs(key - cy) > 13) chunks.delete(key);
    return c;
  }
  function stepPending(rows) {
    for (let k = 0; k < rows && pend; k++) {
      texRow(pend.t, pend.row * CU, (pend.cy * CH + pend.row - 1) / S);
      if (++pend.row === CH + 2) { finishChunk(pend.cy, pend.t); pend = null; }
    }
  }
  function getChunk(cy) {
    const c = chunks.get(cy);
    if (c) return c;
    if (pend && pend.cy === cy) { stepPending(CH + 2); return chunks.get(cy); }
    const t = new Float32Array((CH + 2) * CU);
    for (let r = 0; r < CH + 2; r++) texRow(t, r * CU, (cy * CH + r - 1) / S);
    return finishChunk(cy, t);
  }
  function prefetchChunk(cy, rows) {
    if (!pend && !chunks.has(cy)) pend = { cy, row: 0, t: new Float32Array((CH + 2) * CU) };
    if (pend) stepPending(rows | 0);
  }

  // Warm only the visible strip, in small slices while the menu is open.
  function prepareStage(){
    cancelAnimationFrame(warmId);
    if(draw3D)return;
    const top=Math.round(p*SH*S-RM*TS+H*.62)+Math.ceil(RC*TILT);
    let first=Math.max(0,Math.floor((top-H-RC*TILT)/CH));
    const last=Math.floor(top/CH)+1;
    if(pend && (pend.cy<first||pend.cy>last))pend=null;
    function warm(){
      if(mode!=='title')return;
      const deadline=performance.now()+4;
      while(first<=last&&performance.now()<deadline){
        if(chunks.has(first)){first++;continue}
        prefetchChunk(first,3);
      }
      if(p===0)while(plinth.length<2*footRadius&&performance.now()<deadline)buildColumn(plinth.length);
      if(first<=last||(p===0&&plinth.length<2*footRadius))warmId=requestAnimationFrame(warm);
    }
    warmId=requestAnimationFrame(warm);
  }

  // ---------- رسوم صغيرة ----------
  function scale2x(rows) {
    const h = rows.length, w = rows[0].length;
    const g = (r, c) => (r < 0 || c < 0 || r >= h || c >= w) ? '.' : rows[r][c];
    const out = [];
    for (let r = 0; r < h; r++) {
      let l1 = '', l2 = '';
      for (let c = 0; c < w; c++) {
        const Pp = g(r, c), A = g(r - 1, c), B = g(r, c + 1), C = g(r, c - 1), D = g(r + 1, c);
        l1 += (C === A && C !== D && A !== B ? A : Pp) + (A === B && A !== C && B !== D ? B : Pp);
        l2 += (D === C && D !== B && C !== A ? C : Pp) + (B === D && B !== A && D !== C ? D : Pp);
      }
      out.push(l1, l2);
    }
    return out;
  }
  const up = scale2x;
  const GHOST = up([
    '.....#####.....', '...#########...', '..###########..', '.#############.',
    '.###oo###oo###.', '.###oo###oo###.', '.#############.', '.######o######.',
    '.#############.', '.#############.', '..############.', '..###########..',
    '...#########...', '....#######....', '.....######....', '......#####....',
    '.......####....', '.........###...', '...........##..'
  ]);
  const FLAME = [
    up(['...#...', '...#...', '..###..', '..###..', '.#####.', '.##o##.', '.##o##.', '.#####.', '..###..']),
    up(['..#....', '...#...', '..###..', '.####..', '.#####.', '.##o##.', '.##o##.', '.#####.', '..###..'])
  ];
  const STAR = [
    up(['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...']),
    up(['.......', '...#...', '...#...', '.#####.', '...#...', '...#...', '.......'])
  ];
  const BAT = [
    up(['##..#.#..##', '.#########.', '..#######..', '...#.#.#...']),
    up(['....#.#....', '..#######..', '.#########.', '##.#####.##'])
  ];
  const BRAZIER = up(['#########', '.#######.', '..#####..', '....#....', '....#....', '....#....', '..#####..', '.#######.']);
  const MARK = up(['#...#', '.#.#.', '..#..']);
  const SCONCE = up(['#####', '.###.', '..#..', '..#..']);

  function put(sx,sy,v,slot=6) {
    if (sx<0||sx>=W||sy<0||sy>=H) return;
    const index=sy*W+sx;
    buf[index]=v; material[index]=slot;
  }
  function sprite(rows, sxc, syFoot, flip, alpha) {
    const slot=rows===MARK?4:rows===STAR[0]||rows===STAR[1]||rows===FLAME[0]||rows===FLAME[1]?3:6;
    const h = rows.length, w = rows[0].length;
    const x0 = Math.round(sxc) - (w >> 1), y0 = Math.round(syFoot) - h + 1;
    if (alpha >= 1) {
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        if (rows[r][flip ? w - 1 - c : c] === '.') continue;
        for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) put(x0 + c + ox, y0 + r + oy, 0);
      }
    }
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][flip ? w - 1 - c : c];
      if (ch !== '.') put(x0 + c, y0 + r, ch === 'o' ? 0 : alpha,slot);
    }
  }

  // غراب بجناحين مرفوعين ثم مخفوضين، وحجر ساقط، ودلّاية جليد
  const RAVEN = [
    up([
      '........#......#....',
      '.......###....###...',
      '......####...####...',
      '......#####.#####...',
      '..##...#########....',
      '.#o##############...',
      '#################.##',
      '..###############.##',
      '....###########.....',
      '......#######.......',
      '....................',
      '....................'
    ]),
    up([
      '....................',
      '....................',
      '....................',
      '....................',
      '..##................',
      '.#o##############...',
      '#################.##',
      '..###############.##',
      '....####...####.....',
      '.....####...####....',
      '......###....###....',
      '.......#......#.....'
    ])
  ];
  const ROCK = [
    up(['..#####..', '.#######.', '###o#####', '####oo###', '#########', '##o######', '.#######.', '..####...']),
    up(['...####..', '.#######.', '######o##', '###o#####', '##oo#####', '########.', '.#######.', '...###...'])
  ];
  const ICICLE = up(['.#####.', '.#####.', '.#o###.', '..####.', '..###..', '..#o#..', '..###..', '...#...', '...#...', '...#...']);
  const LEAF = [['.#.', '###', '.#.'], ['#..', '##.', '.##'], ['..#', '.##', '##.']];

  // شكل معتم بحدّ مضيء (للغربان): يُقرأ على الجدار المضاء وعلى السماء المظلمة معاً
  function spriteInk(rows, sxc, syFoot, flip) {
    const h = rows.length, w = rows[0].length;
    const x0 = Math.round(sxc) - (w >> 1), y0 = Math.round(syFoot) - h + 1;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (rows[r][flip ? w - 1 - c : c] === '.') continue;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) put(x0 + c + ox, y0 + r + oy, 1);
    }
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][flip ? w - 1 - c : c];
      if (ch !== '.') put(x0 + c, y0 + r, ch === 'o' ? 1 : 0);
    }
  }
  // ظل بيضوي على الأرض
  function groundShadow(sxc, syc, rx, ry, k) {
    const x0 = Math.max(0, Math.floor(sxc - rx)), x1 = Math.min(W - 1, Math.ceil(sxc + rx));
    const y0 = Math.max(0, Math.floor(syc - ry)), y1 = Math.min(H - 1, Math.ceil(syc + ry));
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
      const d2 = (x - sxc) * (x - sxc) / (rx * rx) + (y - syc) * (y - syc) / (ry * ry);
      if (d2 <= 1) buf[i] *= k + (1 - k) * d2;
    }
  }
  function addPx(sx, sy, v) {
    if (sx >= 0 && sx < W && sy >= 0 && sy < H) { const i=sy*W+sx;if(buf[i]===-2)return;buf[i]=Math.min(1,Math.max(0,buf[i])+v);material[i]=3; }
  }
  function line(xa, ya, xb, yb, v) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
    for (let k = 0; k <= n; k++) put(Math.round(xa + (xb - xa) * k / n), Math.round(ya + (yb - ya) * k / n), v);
  }

  // ---------- برميل خشبي أسطواني ثلاثي الأبعاد عالي الدقة والوضوح ----------
  function drawBarrel3D(sxc, syFoot, rot, bounceH, alpha) {
    const cxB = Math.round(sxc);
    const cyB = Math.round(syFoot) - 14;
    const tilt = -0.18; // ميلان البرميل مع زاوية الدرج
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const halfL = 13.0, baseR = 12.0;

    // 1. ظل أرضي متدرج تحت البرميل فوق الدرجة
    const shY = Math.round(syFoot + bounceH * S * 0.62);
    const shRx = Math.max(5, 13.5 - bounceH * 0.22);
    const shRy = Math.max(2, 4.2 - bounceH * 0.08);
    for (let dy = -Math.ceil(shRy); dy <= Math.ceil(shRy); dy++) {
      for (let dx = -Math.ceil(shRx); dx <= Math.ceil(shRx); dx++) {
        const d2 = (dx * dx) / (shRx * shRx) + (dy * dy) / (shRy * shRy);
        if (d2 <= 1) {
          const sx = cxB + dx, sy = shY + dy;
          if (sx >= 0 && sx < W && sy >= 0 && sy < H) buf[sy * W + sx] *= 0.15 + 0.35 * d2;
        }
      }
    }

    // 2. هالة سوداء خارجية لفصل البرميل بوضوح تام عن خلفية البرج والدرج
    const pad = 18;
    for (let dy = -pad; dy <= pad; dy++) {
      for (let dx = -pad; dx <= pad; dx++) {
        const u = (dx * cosT + dy * sinT) / halfL;
        const v = -dx * sinT + dy * cosT;
        if (Math.abs(u) <= 1.15) {
          const rBulge = baseR * (1 - 0.20 * u * u) + 2.2;
          if (Math.abs(v) <= rBulge) put(cxB + dx, cyB + dy, 0);
        }
      }
    }

    // 3. رسم مجسم البرميل، الألواح الخشبية المحدبة، الأطواق الحديدية، والوجه الدائري
    for (let dy = -pad; dy <= pad; dy++) {
      for (let dx = -pad; dx <= pad; dx++) {
        const uRaw = dx * cosT + dy * sinT;
        const u = uRaw / halfL;
        const v = -dx * sinT + dy * cosT;

        // الوجه الأمامي المائل للبرميل (الغطاء الخشبي الغائر وحافته البارزة)
        const capCenterU = 0.76, capRx = 3.8, capRy = baseR * 0.80;
        const duCap = uRaw - capCenterU * halfL;
        const capDist = (duCap * duCap) / (capRx * capRx) + (v * v) / (capRy * capRy);

        if (capDist <= 1.0) {
          let lum = 0.45;
          if (capDist > 0.72) {
            // Chime (حافة الإطار الخشبي البارزة حول الغطاء)
            lum = duCap > 0 ? 0.95 : 0.10;
          } else if (capDist > 0.58) {
            // تجويف داخلي مظلم
            lum = 0.05;
          } else {
            // ألواح الغطاء الدوارة وسدادة البرميل في المنتصف
            const capAngle = Math.atan2(v, duCap * 2.5) + rot;
            const plankSeam = Math.abs(Math.sin(capAngle * 3));
            if (capDist < 0.14) lum = 0.04; // سدادة خشبية
            else if (plankSeam < 0.12) lum = 0.08;
            else lum = 0.46 + 0.24 * Math.cos(v / capRy) - 0.12 * (v / capRy);
          }
          put(cxB + dx, cyB + dy, lum * alpha,5);
          continue;
        }

        if (Math.abs(u) > 1.0) continue;
        const rMax = baseR * (1 - 0.20 * u * u);
        if (Math.abs(v) > rMax) continue;

        // حساب العمق والزاوية الأسطوانية
        const vn = v / rMax;
        const zn = Math.sqrt(Math.max(0, 1 - vn * vn));
        const theta = Math.asin(Math.max(-1, Math.min(1, vn)));

        // إضاءة أسطوانية ثلاثية الأبعاد (ساطعة من الأعلى واليسار، ومظللة من الأسفل)
        const cylShade = Math.max(0.08, Math.cos(theta + 0.42) * 0.76 + zn * 0.28 - u * 0.08);
        let lum = cylShade;

        // الأطواق الحديدية الأربعة (طوقان طرفيان وطوقان وسطيان)
        const uShifted = u + 0.05;
        const absU = Math.abs(uShifted);
        const isInnerHoop = absU > 0.30 && absU < 0.46;
        const isOuterHoop = absU > 0.74 && absU < 0.90;

        if (isInnerHoop || isOuterHoop) {
          const hoopCenter = isInnerHoop ? 0.38 : 0.82;
          const distFromHoopCenter = Math.abs(absU - hoopCenter);
          // حافة الطوق المعدني اللامعة وعمقه الداكن
          if (distFromHoopCenter > 0.055) {
            lum = 0.90 * zn;
          } else {
            lum = 0.18 * cylShade;
            // لمعة معدنية قوية (Specular Highlight) على الحديد
            if (theta > -0.68 && theta < -0.18) lum = 1.0;
            // مسامير البرشام الدوارة على الطوق الحديدي
            const rivetPhase = mod((theta + rot) / TAU * 9, 1);
            if (rivetPhase > 0.40 && rivetPhase < 0.60 && distFromHoopCenter < 0.04) {
              lum = theta < 0.2 ? 1.0 : 0.75;
            }
          }
        } else {
          // الألواح الخشبية المقوسة (Staves) التي تدور مع تدحرج البرميل
          const staveCount = 10;
          const stavePos = (theta + rot) / TAU * staveCount;
          const staveId = Math.floor(stavePos);
          const staveFrac = stavePos - staveId;

          // الفواصل المظلمة بين الألواح الخشبية
          if (staveFrac < 0.13 || staveFrac > 0.89) {
            lum = 0.03;
          } else {
            // تكور كل لوح خشبي على حدة لإعطاء ملمس بارز وحقيقي
            const staveCurve = Math.sin((staveFrac - 0.13) / 0.76 * Math.PI);
            const woodGrain = Math.sin(u * 12 + staveId * 1.7) * 0.07;
            const plankTone = (staveId & 1) ? 0.08 : -0.06;
            lum = cylShade * (0.72 + 0.36 * staveCurve) + woodGrain + plankTone;
            // حافة مضيئة لكل لوح خشبي
            if (staveFrac >= 0.13 && staveFrac < 0.24 && theta < 0.35) {
              lum = Math.min(1.0, lum + 0.24);
            }
          }
        }

        // إطار أبيض حاد على الحافة العلوية واليسرى للبرميل ليبرز في الظلام
        if (Math.abs(v) > rMax - 1.25) {
          lum = theta < 0.05 ? 1.0 : 0.04;
        } else if (u < -0.90) {
          lum = theta < 0.25 ? 0.96 : 0.08;
        }

        put(cxB + dx, cyB + dy, Math.max(0, Math.min(1, lum)) * alpha,5);
      }
    }
  }

  // ---------- المسافر: بنِسَب جسم حقيقية، مظلَّل من جهة المشعل ----------
  const KS = 1.35, KW = 76, KH = 112, KCX = 34, KFEET = 94;
  const L1 = 11.6, L2 = 11.4;
  const kc = document.createElement('canvas'); kc.width = KW; kc.height = KH;
  const kg = kc.getContext('2d', { willReadFrequently: true });
  const leather = {0:'#100c20',34:'#732039',36:'#301b29',62:'#e13c38',70:'#65352e',72:'#77342d',108:'#4c3651',110:'#4c2546',132:'#a75232',160:'#67465a',165:'#a25034',168:'#9a3341',172:'#fffad1',190:'#eb8a48',200:'#efa862',235:'#f6b967',250:'#efb375',255:'#fff1b6'};
  const gray = v => leather[v] || '#b86240';
  // تدرّج أفقي: الجهة المواجهة للمشعل أفتح من الظهر
  function shade(x0, x1, dark, light) {
    // ظل بحافة واضحة على ثلث الجسم الخلفي: يبقى الشكل مقروءاً بلونين
    const g = kg.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, gray(dark)); g.addColorStop(0.34, gray(dark));
    g.addColorStop(0.36, gray(light)); g.addColorStop(1, gray(light));
    return g;
  }
  function ink(fill) {
    kg.lineJoin = 'round'; kg.strokeStyle = '#140d23'; kg.lineWidth = 1.3; kg.stroke();
    kg.fillStyle = fill; kg.fill();
  }
  // قطعة طرف مستدقّة بمفصلين مستديرين (فخذ، ساق، عضد، ساعد)
  function taper(x1, y1, w1, x2, y2, w2, fill) {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), q = Math.PI / 2;
    kg.beginPath();
    kg.moveTo(x1 + nx * w1, y1 + ny * w1); kg.lineTo(x2 + nx * w2, y2 + ny * w2);
    kg.arc(x2, y2, w2, a + q, a - q, true);
    kg.lineTo(x1 - nx * w1, y1 - ny * w1);
    kg.arc(x1, y1, w1, a - q, a - 3 * q, true);
    kg.closePath();
    ink(fill);
  }
  function solveKnee(hx, hy, ax, ay) {
    const dx = ax - hx, dy = ay - hy;
    const d = Math.max(4, Math.min(L1 + L2 - 0.05, Math.hypot(dx, dy)));
    const a = Math.atan2(dy, dx);
    const k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    return { kx: hx + L1 * Math.cos(a - k), ky: hy + L1 * Math.sin(a - k) };
  }
  // ساق بفخذ وركبة وساق وحذاء جلدي
  function drawLeg(hx, hy, ax, ay, near) {
    const { kx, ky } = solveKnee(hx, hy, ax, ay);
    const cloth = near ? shade(-7, 8, 160, 250) : gray(108);
    const boot = near ? gray(70) : gray(36);
    taper(hx, hy, 3.1, kx, ky, 2.4, cloth);
    taper(kx, ky, 2.4, ax, ay - 1, 1.9, cloth);
    const mx = kx + (ax - kx) * 0.42, my = ky + (ay - 1 - ky) * 0.42;
    taper(mx, my, 2.35, ax, ay - 0.8, 2.15, boot);                 // ساق الحذاء
    kg.beginPath();                                                 // القدم بكعب ومقدّمة
    kg.moveTo(ax - 2.3, ay - 1.4); kg.lineTo(ax - 2.4, ay + 1.9); kg.lineTo(ax + 5.1, ay + 1.9);
    kg.quadraticCurveTo(ax + 5.5, ay - 0.1, ax + 2.3, ay - 1.7); kg.closePath();
    ink(boot);
    kg.fillStyle = gray(near ? 235 : 130); kg.fillRect(ax - 2.2, ay + 1.4, 7.1, 0.8);          // النعل
    kg.fillStyle = gray(near ? 235 : 130); kg.fillRect(mx - 2.2, my - 0.5, 4.4, 0.9);          // حافة الحذاء العليا
  }

  function drawKnight(pp, speed, lit, t, blow, duckAmt, jumpH, raise) {
    kg.setTransform(1, 0, 0, 1, 0, 0);
    kg.clearRect(0, 0, KW, KH);
    kg.setTransform(KS, 0, 0, KS, KCX, KFEET);

    const TW = TREAD_PX / KS, RZ = RISE_PX / KS;
    const j = Math.round(pp), f = pp - j;
    const jumpTuck = Math.min(1, jumpH / 16);

    // القدم الثابتة تبقى على درجتها، والأخرى تتأرجح إلى الدرجة التالية
    let stX = -f * TW, stY = f * RZ - 2.2;
    const tt = f + 0.5, e = tt * tt * (3 - 2 * tt);
    let swX = (e - 0.5) * TW, swY = -(tt - 0.5) * RZ - Math.sin(Math.PI * tt) * 4.6 - 2.2;
    if (duckAmt > 0.05) {
      stX = stX * (1 - duckAmt) - 2.2 * duckAmt; stY = stY * (1 - duckAmt) - 1.4 * duckAmt;
      swX = swX * (1 - duckAmt) + 3.2 * duckAmt; swY = swY * (1 - duckAmt) - 2.6 * duckAmt;
    }
    if (jumpTuck > 0.05) { stY -= jumpTuck * 6; swY -= jumpTuck * 7.5; }

    const nearStance = (j & 1) === 0;
    const backX = nearStance ? swX : stX, backY = nearStance ? swY : stY;
    const frontX = nearStance ? stX : swX, frontY = nearStance ? stY : swY;

    const idle = speed < 0.3 ? Math.sin(t * 2.2) * 0.45 : 0;
    const hy = -21.2 + Math.abs(f) * 2.6 + idle + duckAmt * 9;
    const lean = Math.min(0.13, speed * 0.02) + duckAmt * 0.3 - jumpTuck * 0.05;
    const cb = blow + jumpTuck * 0.5 + duckAmt * 0.3;
    const wave = Math.sin(t * 7) * cb;
    const armSw = (nearStance ? 1 : -1) * (tt - 0.5) * 2 * Math.min(1, speed / 2 + 0.2) * (1 - duckAmt);

    // 1) العباءة من الخلف، تتدلّى حتى الساق وتتطاير مع السرعة
    kg.save(); kg.translate(0, hy); kg.rotate(lean);
    kg.beginPath();
    kg.moveTo(1.5, -15.2);
    kg.quadraticCurveTo(-3, -16.8, -5.4, -13.4);
    kg.bezierCurveTo(-7.6 - cb * 2, -6, -7.9 - cb * 5, 3, -8.6 - cb * 8, 12.5 - cb * 5 + wave * 1.4);
    kg.quadraticCurveTo(-5.4 - cb * 5, 14.8 - cb * 3, -1.8 - cb * 3, 13.4 - cb * 2 - wave);
    kg.bezierCurveTo(-1.2, 6, -1.6, -4, 1.5, -15.2);
    kg.closePath();
    ink(shade(-10 - cb * 6, 2, 34, 62));
    // خيط ضوء على حافة العباءة يفصلها عن الجدار
    kg.strokeStyle = '#ffb849'; kg.lineWidth = 0.85;
    kg.beginPath(); kg.moveTo(-4.5, -13);
    kg.bezierCurveTo(-6.7 - cb * 2, -6, -7.0 - cb * 5, 3, -7.7 - cb * 8, 11.9 - cb * 5 + wave * 1.4);
    kg.quadraticCurveTo(-5.2 - cb * 5, 13.9 - cb * 3, -2.4 - cb * 3, 12.7 - cb * 2 - wave); kg.stroke();
    kg.strokeStyle = gray(0); kg.lineWidth = 0.9;                  // طيّات القماش
    kg.beginPath(); kg.moveTo(-4.6, -9); kg.quadraticCurveTo(-5.7 - cb * 3, 2, -6.3 - cb * 6, 11.4 - cb * 4); kg.stroke();
    kg.beginPath(); kg.moveTo(-2.8, -6); kg.quadraticCurveTo(-3.5 - cb * 2, 4, -3.7 - cb * 4, 12.8 - cb * 3); kg.stroke();
    // الذراع البعيدة تتأرجح عكس الساق
    const fa = -armSw;
    const fex = -1.6 - fa * 2.2, fey = -7.4, fhx = 0.8 - fa * 5.6, fhy = -1.4 - Math.abs(fa) * 1.3;
    taper(-0.8, -13, 2.1, fex, fey, 1.8, gray(108));
    taper(fex, fey, 1.8, fhx, fhy, 1.5, gray(108));
    kg.beginPath(); kg.arc(fhx, fhy, 1.5, 0, TAU); ink(gray(200));
    kg.restore();

    // 2) الساقان: البعيدة أغمق
    drawLeg(-1.2, hy, backX - 1.2, backY, false);
    drawLeg(1.0, hy, frontX + 0.8, frontY, true);

    kg.save(); kg.translate(0, hy); kg.rotate(lean);
    // 3) القميص الطويل بحزام
    kg.beginPath();
    kg.moveTo(-3.0, -14.4);
    kg.quadraticCurveTo(-4.5, -8, -3.6, -1.5);
    kg.lineTo(-4.5, 5.6); kg.lineTo(4.7, 5.9); kg.lineTo(3.9, -1.5);
    kg.quadraticCurveTo(5.5, -8.5, 3.6, -14.4);
    kg.closePath();
    ink(shade(-4.6, 5.6, 168, 255));
    kg.fillStyle = gray(110); kg.fillRect(-4.3, 4.5, 8.8, 0.9);
    kg.strokeStyle = gray(110); kg.lineWidth = 0.8;
    kg.beginPath(); kg.moveTo(-1.4, 0.4); kg.lineTo(-2.0, 5.2); kg.moveTo(1.7, 0.5); kg.lineTo(2.1, 5.4);
    kg.moveTo(-1.8, -11.5); kg.quadraticCurveTo(-0.6, -7.5, -2.2, -3.2); kg.stroke();
    kg.fillStyle = gray(0); kg.fillRect(-4.0, -2.5, 8.2, 1.8);                                // الحزام
    kg.fillStyle = gray(255); kg.fillRect(2.0, -2.4, 1.6, 1.6);                                // الإبزيم
    kg.strokeStyle = gray(0); kg.lineWidth = 1.3;                                              // حمّالة الحقيبة
    kg.beginPath(); kg.moveTo(3.3, -13.6); kg.lineTo(-3.7, -2.7); kg.stroke();
    // حقيبة جلدية على الورك
    kg.beginPath();
    kg.moveTo(-7.8, -3.2); kg.lineTo(-3.0, -3.6); kg.lineTo(-2.6, 1.4);
    kg.quadraticCurveTo(-5.4, 2.6, -8.0, 1.4); kg.closePath();
    ink(gray(132));
    kg.fillStyle = gray(0); kg.fillRect(-7.7, -1.5, 5.0, 0.8);
    kg.fillStyle = gray(255); kg.fillRect(-5.7, -0.5, 1.1, 1.1);

    // 4) الرأس: وجه جانبي تحت قلنسوة
    kg.save(); kg.translate(duckAmt * 1.4, duckAmt * 1.6);
    kg.fillStyle = gray(190); kg.fillRect(0.3, -16.6, 3.0, 2.8);                               // الرقبة
    kg.beginPath();
    kg.moveTo(0.4, -15.6); kg.lineTo(0.2, -22.4);
    kg.quadraticCurveTo(2.8, -25.0, 5.3, -22.6);                    // الجبهة
    kg.lineTo(5.6, -20.9);                                           // الحاجب
    kg.lineTo(6.9, -19.3);                                           // الأنف
    kg.lineTo(5.7, -18.7); kg.lineTo(5.9, -17.6);                    // الشفتان
    kg.lineTo(5.3, -16.2);                                           // الذقن
    kg.quadraticCurveTo(3.4, -15.2, 0.4, -15.6);                     // الفك
    kg.closePath();
    kg.lineJoin = 'round'; kg.strokeStyle = '#140d23'; kg.lineWidth = 1.1; kg.stroke();
    kg.fillStyle='#ffce8b';kg.fill();
    kg.fillStyle = gray(0);
    kg.fillRect(4.3, -21.0, 1.2, 1.0);                               // العين
    kg.fillRect(3.9, -21.9, 1.9, 0.6);                               // الحاجب
    kg.fillRect(4.9, -17.9, 1.0, 0.6);                               // الفم
    kg.fillStyle = gray(165); kg.fillRect(1.2, -16.5, 3.2, 0.8);     // ظل تحت الفك
    kg.beginPath();                                                  // القلنسوة
    kg.moveTo(4.9, -23.6);
    kg.quadraticCurveTo(2.2, -26.8, -1.6, -24.6);
    kg.quadraticCurveTo(-5.3, -22, -5.0, -14.2);
    kg.lineTo(1.9, -14.0);
    kg.quadraticCurveTo(0.6, -17.4, 2.2, -19.6);
    kg.quadraticCurveTo(3.0, -22, 4.9, -23.6);
    kg.closePath();
    ink(shade(-5.6, 5, 34, 62));
    kg.strokeStyle = '#ffb849'; kg.lineWidth = 0.8;
    kg.beginPath(); kg.moveTo(3.8, -23.4); kg.quadraticCurveTo(2.0, -25.8, -1.4, -23.8); kg.quadraticCurveTo(-4.3, -21.6, -4.2, -15.2); kg.stroke();
    kg.strokeStyle = gray(255); kg.lineWidth = 0.9;                  // حافة القلنسوة يلتقطها الضوء
    kg.beginPath(); kg.moveTo(1.9, -14.3); kg.quadraticCurveTo(0.6, -17.4, 2.2, -19.6); kg.quadraticCurveTo(3.0, -22, 4.7, -23.4); kg.stroke();
    kg.strokeStyle = gray(0); kg.lineWidth = 0.8;
    kg.beginPath(); kg.moveTo(-1.2, -23.8); kg.quadraticCurveTo(-3.7, -20, -3.5, -15); kg.stroke();
    kg.restore();

    // 5) الذراع القريبة ترفع المشعل
    const ab = Math.sin(pp * Math.PI) * 0.6 - duckAmt * 3.2 + jumpTuck * 1.4;
    const rz = raise || 0;
    const hx2 = 11.4 - duckAmt * 1.2 - rz * 1.5, hy2 = -11.6 + ab - rz * 6.5, ex = 6.4 + rz, ey = -7.6 + ab * 0.6 - rz * 3.2;
    taper(hx2 + 0.2, hy2 + 5.0, 0.9, hx2 + 0.9, hy2 - 8.6, 1.3, gray(235));   // العصا
    kg.beginPath(); kg.ellipse(hx2 + 1.0, hy2 - 9.7, 2.5, 2.1, 0, 0, TAU);                                // رأس المشعل الملفوف
    kg.strokeStyle = '#140d23'; kg.lineWidth = 1.1; kg.stroke(); kg.fillStyle = gray(72); kg.fill();
    kg.fillStyle = gray(235); kg.fillRect(hx2 - 0.9, hy2 - 10.2, 3.8, 0.7);
    taper(2.4, -12.6, 2.5, ex, ey, 2.2, shade(1, 8, 168, 255));                                           // العضد
    taper(ex, ey, 2.2, hx2 - 1.2, hy2 + 0.6, 1.8, gray(255));                                // الساعد
    kg.beginPath(); kg.arc(hx2, hy2, 1.9, 0, TAU); ink(gray(255));                                        // اليد
    kg.beginPath();                                                                                       // طرف العباءة على الكتف
    kg.moveTo(3.9, -14.7); kg.quadraticCurveTo(5.7, -12.4, 3.6, -9.6);
    kg.quadraticCurveTo(0.6, -10.4, -0.6, -14.5); kg.closePath();
    ink(gray(62));

    // 6) اللهب: لسان خارجي ساطع وقلب أدكن قرب القاعدة
    if (lit) {
      const fl = reduceMotion ? 0 : Math.sin(t * 17) * 1.2 + Math.sin(t * 9.3) * 0.8;
      const bend = (reduceMotion ? 0 : Math.sin(t * 6.5) * 1.1) - Math.min(3.4, speed * 0.55);
      const bx = hx2 + 1.0, by = hy2 - 11.2, hh = 13 + fl;
      kg.beginPath();
      kg.moveTo(bx + bend, by - hh);
      kg.bezierCurveTo(bx + 5.8, by - hh * 0.55, bx + 4.8, by - 2.0, bx + 3.0, by - 0.2);
      kg.quadraticCurveTo(bx, by + 1.6, bx - 3.0, by - 0.2);
      kg.bezierCurveTo(bx - 4.8, by - 2.0, bx - 5.4, by - hh * 0.55, bx + bend, by - hh);
      kg.closePath();
      kg.strokeStyle='#ff7431';kg.lineWidth=2;kg.stroke();kg.fillStyle='#ffca38';kg.fill();
      kg.beginPath();
      kg.moveTo(bx + bend * 0.4, by - hh * 0.5);
      kg.quadraticCurveTo(bx + 2.2, by - 2.4, bx, by - 0.6);
      kg.quadraticCurveTo(bx - 2.2, by - 2.4, bx + bend * 0.4, by - hh * 0.5);
      kg.closePath(); kg.fillStyle = gray(172); kg.fill();
    }
    kg.restore();
  }

  let kd = null;
  function grabKnight() { kd = kg.getImageData(0, 0, KW, KH).data; }

  // ظل المسافر على الجدار والدرج: إسقاط من نقطة المشعل، أكبر من الجسم ويرتجف مع اللهب
  function castShadow(sxc, syFeet, lx, ly, kx, ky, dark) {
    const fx = sxc - KCX, fy = syFeet - KFEET;               // موضع زاوية الصورة على الشاشة
    const x0 = Math.max(0, Math.floor(lx + (fx - lx) * kx)), x1 = Math.min(W - 1, Math.ceil(lx + (fx + KW - lx) * kx));
    const y0 = Math.max(0, Math.floor(syFeet - KFEET * ky)), y1 = Math.min(H - 1, syFeet + 2);
    const ikx = 1 / kx, iky = 1 / ky;
    for (let y = y0; y <= y1; y++) {
      const r = Math.round(KFEET + (y - syFeet) * iky);
      if (r < 0 || r >= KH) continue;
      for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
        const c = Math.round(lx + (x - lx) * ikx - fx);
        if (c < 0 || c >= KW) continue;
        if (kd[(r * KW + c) * 4 + 3] > 120) buf[i] *= dark;
      }
    }
  }

  // Keep the coloured silhouette and its projected shadow separate.
  function blitKnight(sxc,syFeet){
    const d=new Uint32Array(kd.buffer,kd.byteOffset,KW*KH);
    const mask=LE?0xff000000:255;
    const left=sxc-KCX, top=syFeet-KFEET;
    for(let r=0;r<KH;r++){
      const y=top+r;
      if(y<0||y>=H)continue;
      for(let c=0,i=r*KW;c<KW;c++,i++){
        const x=left+c;
        if(x<0||x>=W||kd[i*4+3]<110)continue;
        const index=y*W+x;
        data32[index]=d[i]|mask;
        buf[index]=-2;
      }
    }
  }


  // ---------- الصوت: مؤثرات، أجواء لكل مرحلة، وموسيقى ----------
  let ac = null, master = null, musicBus = null, noiseBuf = null, muted = false, musicTimer = 0;
  let windGain = null, windLp = null, rainGain = null, humGain = null;
  let musicStage = 0, musicOn = true;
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
    if (env.snow > 0.5) noise('lowpass', odd ? 700 : 850, 0.09, 0.07);
    else if (env.rain > 0.5) { noise('bandpass', odd ? 1500 : 1900, 0.045, 0.045); noise('highpass', 3200, 0.05, 0.02); }
    else noise('bandpass', odd ? 1500 : 1900, 0.045, 0.05);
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
  function scheduleBar(idx, t0) {
    const bar = BARS[idx % 16], ch = CHORD[bar[0]], ar = ARR[musicStage] || ARR[0];
    pluck(NT[ch[0]], t0, BEAT * 2.6, ar.bass);
    if (ar.full) { for (let b = 1; b <= 2; b++) for (const nme of ch[1]) pluck(NT[nme], t0 + b * BEAT, BEAT * 1.1, 0.03); }
    else pluck(NT[ch[1][1]], t0 + 2 * BEAT, BEAT * 1.4, 0.035);
    if (ar.mel === 'bell') {
      // أجراس متباعدة: نغمة اللحن الأولى فقط، طويلة
      if (idx % 2 === 0) pluck(NT[bar[1]] * 2, t0, BEAT * 3.2, 0.05);
      else pluck(NT[bar[1]], t0 + BEAT, BEAT * 2.4, 0.06);
      return;
    }
    let t = t0;
    for (let i = 1; i < bar.length; i += 2) {
      const dur = bar[i + 1] * BEAT, f = NT[bar[i]] * ar.oct;
      if (ar.mel === 'pluck' || ar.mel === 'both') pluck(f, t, Math.max(0.9, dur * 1.5), ar.oct > 1 ? 0.07 : 0.12);
      if (ar.mel === 'reed' || ar.mel === 'both') reed(f, t, dur * 0.96, ar.mel === 'both' ? 0.032 : 0.05);
      t += dur;
    }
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
  let hitAt = -10, hurtUntil = 0, shake = 0, nextHaz = 0, nextStar = 0, nextBat = 5, lastStepAt = 0, lastFoot = 0;
  let hintUntil = 0, atGap = -9, gapTips = 0;
  let endT = 0, beaconLit = false, beaconGrow = 0, endShown = false, newRecord = false;
  let lastP = 0, spd = 0, capeBlow = 0, duckPose = 0, isClimbing = false;
  const things = [], bits = [], bats = [];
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
  // اختيار مرحلة يعرضها خلف القائمة
  function selectStage(k) {
    selStage = k;
    for (let i = 0; i < stagesEl.children.length; i++) stagesEl.children[i].setAttribute('aria-pressed', String(i === k));
    stageNameEl.textContent = '';
    const sp = document.createElement('span'); sp.textContent = 'المرحلة ' + ORD[k] + '  ';
    stageNameEl.appendChild(sp);
    const label=document.createElement('strong');label.textContent=STAGES[k].name;stageNameEl.appendChild(label);
    p = STAGE_START[k] * N + (k ? 0.3 : 0); lastP = p; spd = 0;
    reached = STAGE_START[k]; curStage = k; musicStage = k;
    things.length = 0; bits.length = 0; bats.length = 0;
    prepareStage();
  }

  function enterStage(st, arrived) {
    curStage = st; musicStage = st;
    if (st > unlocked) { unlocked = st; save('suood-stage', unlocked); }
    if(arrived)banner(STAGES[st].name, 'المرحلة ' + ORD[st]);
    showHint('', [STAGES[st].tip], 6);
    nextHaz = Math.max(nextHaz, time + 3.2);
    if (arrived) {
      resetBattle();
      lives = 3; drawLives();
      liveEl.textContent = 'المرحلة ' + ORD[st] + '، ' + STAGES[st].name + '. عادت شعلاتك';
      tone('sine', 392, 0, 0.5, 0.07); tone('sine', 523, 0, 0.5, 0.07, 0.12); tone('sine', 659, 0, 0.6, 0.07, 0.24); tone('sine', 784, 0, 0.9, 0.07, 0.36);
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
    resetInput(); shake=0; camPan=0; atGap=-10; duckPose=0; lastFoot=Math.round(p); capeBlow=0;
    stage.inert=false; startEl.inert=true; endEl.inert=true;
    prev=performance.now();schedule();
    resetBattle();arrival=time;surfSound();nextHaz = time + 8.3; nextStar = time + 2.5;
    document.body.classList.remove('title');
    startEl.classList.add('hide');
    endEl.classList.add('hide'); endEl.setAttribute('aria-hidden', 'true');
    if (musicBus) musicBus.gain.value = 0.6;
    enterStage(k, false);
    if (k===0) showHint('', ['ثبّت إصبعك للصعود، وارفعه للانحناء','اقفز فوق البرميل أو انحنِ لتفاديه'], 6);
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
  // The same rules drive both the 3D view and the low-power Canvas fallback.
  const surface3D=$('depth'),danger=$('danger');
  let draw3D=null;
  try{if(window.lanternScene)draw3D=window.lanternScene(surface3D,gapAt,reduceMotion,skyLine)}
  catch(e){console.warn('استخدام العرض المبسّط',e)}
  function viewMode(){
    canvas.hidden=!!draw3D;surface3D.hidden=!draw3D;
    document.body.classList.toggle('in-depth',!!draw3D);
  }
  viewMode();
  let arrival=-20,openingHit=false;
  let nextAttack=Infinity,charge=-1,impact=-10,warning=-1,seenPrologue=false;
  function endAttack(){
    charge=-1;warning=-1;danger.hidden=true;
  }
  function surfSound(){
    noise('lowpass',430,1.65,.48);
    noise('bandpass',1060,1.25,.17,.24);
    noise('highpass',2120,.85,.052,.59);
  }
  function smash(){
    impact=time;shake=reduceMotion?0:.26;
    thunder(.05);tone('sine',148,29,1.45,.44);noise('lowpass',830,.45,.86);
    for(let i=0;i<6;i++)noise('bandpass',350+i*116,.3,.12,i*.073);
    buzz(65);burst(cx+48,Math.round(p*SH*S)+14,32,198);
  }
  function resetBattle(){
    endAttack();arrival=-20;openingHit=false;impact=-10;flash=0;bolt=null;
    nextAttack=p+18;
  }
  const spray=$('spray'),drops=spray.getContext?.('2d');
  let fogW=0,fogH=0;
  function sprayLayer(){
    if(!drops||reduceMotion||!draw3D)return;
    if(fogW!==innerWidth||fogH!==innerHeight){
      fogW=innerWidth;fogH=innerHeight;
      spray.width=Math.min(fogW,900);spray.height=Math.min(fogH,740);
    }
    const w=spray.width,h=spray.height;
    drops.clearRect(0,0,w,h);
    const count=[30,22,30,147,100,21][curStage]+(charge>=0?22:0);
    if(curStage===3&&bolt){
      const x=w*.8+bolt.side*.07*w;
      drops.lineWidth=1.2;drops.strokeStyle='rgba(201,227,255,'+Math.min(1,bolt.t*5)+')';
      drops.beginPath();drops.moveTo(x,0);
      for(let k=2;k<bolt.pts.length;k+=2)drops.lineTo(x+bolt.pts[k]*w/W,bolt.pts[k+1]*h/H*.55);
      drops.stroke();
    }
    if(curStage===1||curStage===2||curStage===5){
      for(let j=0;j<count;j++){
        const t=(j*.717+time*(.031+.007*(j%3)))%1;
        const x=(.5+.5*Math.sin(j*415.7+t*1.7))*w;
        const y=(1-t)*h;
        drops.fillStyle=curStage===2?'#cfbafa':curStage===1?'#d2eb86':'#fde39c';
        drops.globalAlpha=(.3+.25*Math.cos(time*2+j))*Math.sin(t*Math.PI);
        drops.beginPath();drops.arc(x,y,j%3*.57+.54,0,TAU);drops.fill();
      }
      drops.globalAlpha=1;return;
    }
    drops.strokeStyle=env.snow>.5?'#ebf9ffc2':'#bfdeff60';
    drops.lineWidth=env.snow>.5?1.9:.8;
    drops.beginPath();
    for(let j=0;j<count;j++){
      const s=1+.27*(j%4);
      const y=(.73*j+time*(env.snow>.5?.16:.67)*s)%1;
      const x=(j*.381-y*.21+1)%1*w;
      const a=y*h;drops.moveTo(x,a);
      if(env.snow>.5)drops.lineTo(x+.9,a-1.6);
      else drops.lineTo(x+s*1.72,a-s*8);
    }
    drops.stroke();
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
      if(k<2)danger.textContent=k?'اقفز الآن!':'استعدّ لضربة العاصفة';
      if(k===1){tone('triangle',600,920,.24,.17);buzz(30)}
    }
    if(prev<2.51&&charge>=2.51){
      smash();
      if(jumpY<4.5&&time>hurtUntil){
        hit('أصابتك ضربة العاصفة');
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
      seenPrologue=true;audioInit();beginRun(selStage);startMusic();
    }
  });
  playEl.addEventListener('click',()=>{
    if(mode!=='title'||prologue?.active)return;
    audioInit();
    if(prologue&&(!seenPrologue||selStage===0))prologue.start();
    else{beginRun(selStage);startMusic()}
  });
  againEl.addEventListener('click',toTitle);


  // Input is consumed by the simulation, so a burst of touch events cannot skip a hazard.
  let pointerDown=false, dragMode=false, downAt=0, originX=0, originY=0, lastX=0, lastY=0, lastDragMoveAt=-500, primaryId=-1;
  let jumpY=0, jumpVy=0, forceDuckUntil=0, pendingDistance=0, queuedJumpUntil=-1;
  const keys=new Set(), climb=$('climb'), hop=$('hop'), guide=$('guide'), pause=$('pause');
  let climbPointer=-1, paused=false, frameId=0, warmId=0;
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
        pendingDistance=Math.min(1.5,pendingDistance+Math.hypot(dx,Math.min(0,dy))/(TREAD_PX*PXC));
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
    if (gapAt(g) && Math.abs(p - g) < 0.6) p = g + 0.62;
    bits.push({ x: cx + 8, Y: Math.round(p * SH * S - RM * TS) + 4, vx: -30, vy: 18, g: 80, life: 0.25, big: 0 });
    bits.push({ x: cx - 6, Y: Math.round(p * SH * S - RM * TS) + 4, vx: 26, vy: 16, g: 80, life: 0.25, big: 0 });
  }
  // ---------- العقبات والنجوم ----------
  function burst(sx, Y, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI;
      bits.push({ x: sx, Y, vx: Math.cos(a) * speed * (0.4 + Math.random()), vy: Math.sin(a) * speed * (0.4 + Math.random()), g: 440, life: 0.4 + Math.random() * 0.5, big: 1 });
    }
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

  // ---------- الإضاءة والمضلعات ----------
  const lights = [];              // x, y, d, R, R2 لكل مصدر
  let nl = 0;
  let ambH = 0, ambV = 0, MK = 1; // ضوء عام على الأسطح الأفقية والرأسية (برق وفجر)، وقوة ضوء القمر
  function lightAt(wx, wy, wd) {
    let l = 0;
    for (let q = 0; q < nl; q += 5) {
      const dx = wx - lights[q], dy = wy - lights[q + 1], dd = wd - lights[q + 2];
      const d2 = dx * dx + dy * dy + dd * dd;
      if (d2 < lights[q + 4]) { const ll = 1 - Math.sqrt(d2) / lights[q + 3]; if (ll > l) l = ll; }
    }
    if (l <= 0) return 0;
    l = l * l * (3 - 2 * l) * 1.9;
    return l > 1 ? 1 : l;
  }
  let camTopB = 0, cam = 0, shx = 0;
  // يملأ مضلعاً محدّباً بمادة m ويضيئه
  function fillPoly(pts, m, yf, df, ml, vert) {
    let minY = Infinity, maxY = -Infinity;
    const n = pts.length;
    for (let i = 1; i < n; i += 2) { if (pts[i] < minY) minY = pts[i]; if (pts[i] > maxY) maxY = pts[i]; }
    const y0 = Math.max(0, Math.ceil(minY - 0.5)), y1 = Math.min(H - 1, Math.ceil(maxY - 0.5) - 1);
    const amb = ml * MK + (vert ? ambV : ambH);
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5;
      let xL = Infinity, xR = -Infinity;
      for (let i = 0; i < n; i += 2) {
        const xa = pts[i], ya = pts[i + 1], j = (i + 2) % n, xb = pts[j], yb = pts[j + 1];
        if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) {
          const x = xa + (yc - ya) / (yb - ya) * (xb - xa);
          if (x < xL) xL = x; if (x > xR) xR = x;
        }
      }
      const xs = Math.max(0, Math.ceil(xL - 0.5)), xe = Math.min(W - 1, Math.ceil(xR - 0.5) - 1);
      const wy = vert ? (camTopB - y) / S + df * TILT : yf;
      for (let x = xs, i = y * W + xs; x <= xe; x++, i++) {
        const l = lightAt((x - cx) / S, wy, df) + amb;
        buf[i]=m*Math.min(1,l+(vert ? .24:.32));
        material[i]=24+Math.min(15,(Math.max(0,l-.14)*17)|0);
      }
    }
  }

  // مواد الدرج في كل مرحلة: [سطح، تفاوت، وجه الشفة، جسم الحافة، الجانب، احتمال الشرخ]
  const STEP_MAT = [
    [0.76, 0.18, 0.72, 0.42, 0.7, 0.3],
    [0.7, 0.2, 0.66, 0.38, 0.62, 0.35],
    [0.74, 0.14, 0.72, 0.42, 0.7, 0.25],
    [0.5, 0.12, 0.9, 0.3, 0.5, 0.3],
    [0.97, 0.03, 0.97, 0.5, 0.8, 0],
    [0.9, 0.05, 0.8, 0.55, 0.8, 0]
  ];
  function drawStep(i) {
    const st = stageOfFloor(Math.min(TOP_FLOOR - 1, Math.floor(i / N))), M = STEP_MAT[st];
    const broken = gapAt(i);
    const y = i * SH, ac = i * DA - cam, a0 = ac - DA / 2, a1 = ac + DA / 2;
    const s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1), cm = Math.cos(ac);
    const RO = broken ? RW + 7 : RS;                    // الدرجة المكسورة يبقى جذرها في الجدار
    const base = camTopB - y * S, th = TH * S, lip = st === 4 ? 5 : 3, RI = RW - 1, RN = RW + 4, RE = RO - 3;
    const ix0 = cx + RI * s0 * S, iy0 = base + RI * c0 * TS, ox0 = cx + RO * s0 * S, oy0 = base + RO * c0 * TS;
    const ix1 = cx + RI * s1 * S, iy1 = base + RI * c1 * TS, ox1 = cx + RO * s1 * S, oy1 = base + RO * c1 * TS;
    const nx0 = cx + RN * s0 * S, ny0 = base + RN * c0 * TS, nx1 = cx + RN * s1 * S, ny1 = base + RN * c1 * TS;
    const ex0 = cx + RE * s0 * S, ey0 = base + RE * c0 * TS, ex1 = cx + RE * s1 * S, ey1 = base + RE * c1 * TS;
    const mid = (RW + RO) / 2, tone = (M[0] + hash(i * 97 + 3) * M[1]) * (broken ? 0.7 : 1);
    // القائمتان الجانبيتان (ما يواجه الناظر منهما)
    if (s0 > 0) fillPoly([ix0, iy0, ox0, oy0, ox0, oy0 + th, ix0, iy0 + th], M[4], y, mid * c0, Math.max(0, Math.cos(a0 + cam - Math.PI / 2 - MOON_A)) * 0.3, true);
    if (s1 < 0) fillPoly([ix1, iy1, ox1, oy1, ox1, oy1 + th, ix1, iy1 + th], M[4], y, mid * c1, Math.max(0, Math.cos(a1 + cam + Math.PI / 2 - MOON_A)) * 0.3, true);
    // الحافة الخارجية: شفة فاتحة فوق جسم أغمق
    if (cm > -0.2) {
      const mlr = Math.max(0, Math.cos(ac + cam - MOON_A)) * 0.3;
      fillPoly([ox0, oy0 + lip, ox1, oy1 + lip, ox1, oy1 + th, ox0, oy0 + th], broken ? 0.2 : M[3], y, RO * cm, mlr, true);
      fillPoly([ox0, oy0, ox1, oy1, ox1, oy1 + lip, ox0, oy0 + lip], broken ? 0.5 : M[2], y, RO * cm, mlr, true);
    }
    // السطح: ظل عند الجدار، بلاطة، ثم حافة لامعة
    fillPoly([ix0, iy0, nx0, ny0, nx1, ny1, ix1, iy1], 0.45, y, RW * cm, 0.1, false);
    fillPoly([nx0, ny0, ex0, ey0, ex1, ey1, nx1, ny1], tone, y, mid * cm, 0.22, false);
    fillPoly([ex0, ey0, ox0, oy0, ox1, oy1, ex1, ey1], broken ? 0.6 : 1, y, RO * cm, 0.3, false);
    if (broken) return;
    const band = (r0, r1, m, ml) => fillPoly([cx + r0 * s0 * S, base + r0 * c0 * TS, cx + r1 * s0 * S, base + r1 * c0 * TS,
      cx + r1 * s1 * S, base + r1 * c1 * TS, cx + r0 * s1 * S, base + r0 * c1 * TS], m, y, (r0 + r1) * 0.5 * cm, ml, false);
    const hc = hash(i * 53 + 11);
    if (st === 3) {
      // بلل: برك تلمع على بعض الدرجات
      if (hc < 0.55) band(RW + 7 + hc * 8, RW + 10.5 + hc * 8, 1, 0.3);
    } else if (st === 5) {
      band(RS - 7.2, RS - 6.3, 0.45, 0.14);             // خط مطعَّم قرب الحافة
    } else if (st !== 4) {
      band(RW + 10.55, RW + 11.45, tone * 0.62, 0.14);  // فاصل بين بلاطتين
      if (st === 1 && hc > 0.6) band(RN, RN + 3 + hc * 4, 0.42, 0.1);   // طحلب يزحف من الجدار
    }
    // شرخ قديم في بعض الدرجات
    if (hc < M[5]) {
      const fa = a0 + DA * (0.25 + hc * 1.6), sf = Math.sin(fa), cf = Math.cos(fa), sg = Math.sin(fa + 0.022), cg = Math.cos(fa + 0.022);
      const r0 = RW + 5 + hc * 20, r1 = RS - 3;
      fillPoly([cx + r0 * sf * S, base + r0 * cf * TS, cx + r1 * sf * S, base + r1 * cf * TS,
        cx + r1 * sg * S, base + r1 * cg * TS, cx + r0 * sg * S, base + r0 * cg * TS], 0.3, y, mid * cm, 0.06, false);
    }
    // دلّايات جليد تحت حافة الدرجة
    if (st === 4 && cm > 0.15) {
      for (let k = 0; k < 2; k++) {
        const hk = hash(i * 31 + k * 7 + 2);
        if (hk < 0.3) continue;
        const fa = a0 + DA * (0.22 + k * 0.5 + hk * 0.1), px = cx + RS * Math.sin(fa) * S, py = base + RS * Math.cos(fa) * TS + th;
        fillPoly([px - 2, py, px + 2, py, px, py + 5 + hk * 9], 0.97, y - TH, RS * cm, 0.3, true);
      }
    }
  }
  // دعامة مثلثة تحمل الدرجة، تظهر من الجانب
  function drawCorbel(i) {
    const y = i * SH, ac = i * DA - cam, sm = Math.sin(ac), cm = Math.cos(ac);
    if (Math.abs(sm) < 0.55) return;
    const base = camTopB - (y - TH) * S;
    const ax = cx + RW * sm * S, ay = base + RW * cm * TS;
    const bx = cx + (RW + 7) * sm * S, by = base + (RW + 7) * cm * TS;
    fillPoly(sm > 0 ? [ax, ay, bx, by, ax, ay + 10] : [bx, by, ax, ay, ax, ay + 10], 0.55, y - TH, (RW + 4) * cm, 0.14, true);
  }

  // هالة ناعمة حول اللهب
  function glow(sxc, syc, rad, strength) {
    const x0 = Math.max(0, Math.floor(sxc - rad)), x1 = Math.min(W - 1, Math.ceil(sxc + rad));
    const y0 = Math.max(0, Math.floor(syc - rad)), y1 = Math.min(H - 1, Math.ceil(syc + rad));
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
      const dx=x-sxc,dy=y-syc,d=(dx*dx+dy*dy)/(rad*rad);
      if(d<1&&buf[i]>=0){
        const v=strength*(1-d)*(1-d);
        buf[i]=Math.min(1,buf[i]+v*.68);
        if(v>.09)material[i]=1;
      }
    }
  }

  // ---------- سطح البرج والمنارة ----------
  function drawRoof() {
    const base = camTopB - TOPY * S;
    if (base - RC * TILT - MERLON * S > H || base + RC * TILT < 0) return;
    for (let sx = tx0; sx <= tx1; sx++) {
      const k = sx - tx0, dep = colDep[k], yb = base - dep, xw = colXw[k];
      // الشرفات الخلفية تُرى من داخلها
      if (mod((cam + Math.PI - colPhi[k]) / TAU * 18, 1) <= 0.56) {
        const l = lightAt(xw, TOPY + 4, -colDw[k]) * 0.8 + 0.14 * MK + ambV;
        for (let sy = Math.max(0, yb - MERLON * S); sy < yb && sy < H; sy++) buf[sy * W + sx] = (sy === yb - MERLON * S ? 0.8 : 0.34) * (l > 1 ? 1 : l);
      }
      // بلاط السطح: حلقات حول المنارة
      for (let sy = Math.max(0, yb), e = Math.min(H - 1, base + dep); sy <= e; sy++) {
        const wd = (sy - base) / TS, r = Math.hypot(xw, wd);
        const ring = Math.floor(r / 9), segs = 6 + ring * 4;
        const fa = mod((Math.atan2(xw, wd) + cam) / TAU * segs + ring * 0.37, segs);
        const m = mod(r, 9) < 0.7 || fa - Math.floor(fa) < 0.05 ? 0.16 : 0.5 + hash(ring * 71 + Math.floor(fa) * 13) * 0.2;
        const l = lightAt(xw, TOPY, wd) + 0.2 * MK + ambH;
        buf[sy * W + sx] = m * (l > 1 ? 1 : l);
      }
    }
  }
  // المنارة: عمود حجري مستدقّ فوقه سلّة حديد، ولهب كبير حين تُشعل
  const BEACON_H = 58;
  function drawBeacon(t) {
    const base = camTopB - TOPY * S, bx = cx + shx;
    if (base < -20 || base - 210 > H) return;
    const k = Math.min(1, 0.32 + lightAt(0, TOPY + 14, 12) + ambV + 0.22 * MK);
    for (let y = 0; y < BEACON_H; y++) {
      const hw = y < 4 ? 15 : y < 8 ? 13 : y >= BEACON_H - 5 ? 12 : Math.round(11 - y / BEACON_H * 3.5);
      const dark = y === 4 || y === 8 || y === BEACON_H - 5 || (y > 8 && y < BEACON_H - 5 && (y - 8) % 8 === 0);
      for (let x = -hw; x <= hw; x++) {
        const e = x / hw;
        put(bx + x, base - y, x === -hw || x === hw ? 0 : (dark ? 0.14 : 0.3 + 0.62 * Math.sqrt(1 - e * e) * (x < 0 ? 0.62 : 1)) * k);
      }
    }
    const by = base - BEACON_H;
    for (let y = 0; y < 13; y++) {
      const hw = 9 + Math.round(y * 0.55);
      for (let x = -hw; x <= hw; x++) put(bx + x, by - y, x === -hw || x === hw || y === 12 || y === 0 || (x + 100) % 4 === 0 ? 0.92 * Math.max(k, 0.5) : 0.04);
    }
    if (beaconGrow <= 0) return;
    // ألسنة لهب متراكبة تتمايل
    const fy = by - 11, g = beaconGrow;
    glow(bx, fy - 26 * g, 26 + 96 * g, 0.85 * g);
    for (let j = 0; j < 5; j++) {
      const h = g * (34 + 22 * hash(j * 7 + 1) + 7 * Math.sin(t * (7 + j) + j * 2)), w = g * (15 - Math.abs(j - 2) * 3.4), off = (j - 2) * 5.2 * g;
      for (let y = 0; y < h; y++) {
        const f = y / h, hw = w * Math.sin(Math.PI * Math.pow(f, 0.55)) * (1 - f * 0.25) + 1;
        const sway = Math.sin(t * 5.3 + y * 0.085 + j * 1.9) * f * 6;
        for (let x = -hw - 1; x <= hw + 1; x++) put(Math.round(bx + off + sway + x), Math.round(fy - y), Math.abs(x)>hw ? .36:1,3);
      }
    }
    for (let y = 2; y < 16 * g; y++) {       // قلب أدكن عند القاعدة
      const hw = (5 - y * 0.28) * g;
      for (let x = -hw; x <= hw; x++) put(Math.round(bx + x + Math.sin(t * 6 + y * 0.2) * 1.2), Math.round(fy - y), 0.5);
    }
  }
  // حزمتا ضوء تدوران كفنار
  function drawBeams(t) {
    if (beaconGrow < 0.4 || reduceMotion) return;
    const base = camTopB - TOPY * S, ox = cx + shx, oy = base - BEACON_H - 34, k = (beaconGrow - 0.4) / 0.6;
    for (let b = 0; b < 2; b++) {
      const th = t * 0.55 + b * Math.PI, dx = Math.cos(th), dy = Math.sin(th) * TILT - 0.06;
      const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, L = 460 * (0.35 + 0.65 * Math.abs(dx));
      for (let s = 14; s < L; s++) {
        const hw = 2 + s * 0.075, px = ox + ux * s, py = oy + uy * s, a = 0.42 * k * (1 - s / L);
        for (let w = -hw; w <= hw; w++) addPx(Math.round(px - uy * w), Math.round(py + ux * w), a * (1 - Math.abs(w) / (hw + 1)));
      }
    }
  }

  // ---------- جسيمات الجو: مطر وثلج وأوراق ويراعات وشرر ----------
  const rainP = [], snowP = [], leafP = [], flyP = [], sparkP = [], motes = [];
  let rainSlant = -0.3;
  function fit(arr, n, make) { while (arr.length < n) arr.push(make()); if (arr.length > n) arr.length = n; }
  function updateWeather(dt, dCam) {
    const area = W * H / 170000, calm = reduceMotion ? 0.4 : 1;
    rainSlant = -0.3 - 0.1 * Math.sin(time * 0.4);
    fit(rainP, Math.round(env.rain * 150 * area * calm), () => ({ x: Math.random() * (W + 80) - 20, y: Math.random() * H, z: Math.random() < 0.4 ? 1 : 0 }));
    for (const r of rainP) {
      const vy = r.z ? 560 : 400;
      r.y += vy * dt + dCam * 0.5; r.x += vy * rainSlant * dt;
      if (r.y > H + 16) { r.y = -Math.random() * 40; r.x = Math.random() * (W + 140) - 10; }
      if (r.x < -20) r.x += W + 40;
    }
    fit(snowP, Math.round(env.snow * 120 * area * calm), () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random() < 0.35 ? 1 : 0, ph: Math.random() * 6, v: 26 + Math.random() * 40 }));
    for (const s of snowP) {
      s.y += s.v * (s.z ? 1.5 : 1) * dt + dCam * (s.z ? 0.9 : 0.4);
      s.x += (Math.sin(time * 1.3 + s.ph) * 16 - 22) * dt;
      if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
      if (s.x < -4) s.x += W + 8;
    }
    fit(leafP, Math.round(env.leaf * 9 * area * calm), () => ({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6 }));
    for (const l of leafP) {
      l.y += (30 + l.ph * 4) * dt + dCam * 0.8;
      l.x += (Math.sin(time * 2 + l.ph) * 30 - 24) * dt;
      if (l.y > H + 4) { l.y = -4; l.x = Math.random() * W; }
      if (l.x < -4) l.x += W + 8;
    }
    fit(flyP, Math.round(env.fly * 9 * area), () => ({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6 }));
    for (const f of flyP) {
      f.x += Math.sin(time * 0.7 + f.ph) * 10 * dt;
      f.y += Math.cos(time * 0.9 + f.ph * 1.3) * 8 * dt + dCam * 0.85;
      if (f.y > H + 10) { f.y = -8; f.x = Math.random() * W; }
    }
    fit(sparkP, Math.round(env.rune * 16 * area * calm), () => ({ x: cx + (Math.random() * 2 - 1) * 130, y: Math.random() * H, ph: Math.random() * 6 }));
    for (const s of sparkP) {
      s.y += -(14 + s.ph * 3) * dt + dCam * 0.9;
      s.x += Math.sin(time * 2 + s.ph) * 8 * dt;
      if (s.y < -6) { s.y = H + Math.random() * 20; s.x = cx + (Math.random() * 2 - 1) * 130; }
      if (s.y > H + 30) s.y = -5;
    }
  }
  function drawWeather(front) {
    for (const r of rainP) {
      if (!!r.z !== front) continue;
      const len = front ? 9 : 5, v = front ? 0.85 : 0.42;
      for (let k = 0; k < len; k++) put(Math.round(r.x - k * rainSlant), Math.round(r.y - k), v);
    }
    for (const s of snowP) {
      if (!!s.z !== front) continue;
      const x = Math.round(s.x), y = Math.round(s.y);
      if (front) { put(x, y, 1); put(x + 1, y, 1); put(x, y + 1, 1); } else put(x, y, 0.7);
    }
    if (!front) return;
    for (const l of leafP) {
      const sh = LEAF[Math.floor(time * 5 + l.ph) % 3], x = Math.round(l.x), y = Math.round(l.y);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (sh[r][c] === '#') put(x + c, y + r, 0.85);
    }
    for (const f of flyP) {
      if (Math.sin(time * 2.2 + f.ph * 5) < -0.2) continue;
      const x = Math.round(f.x), y = Math.round(f.y);
      put(x, y, 1); addPx(x - 1, y, 0.4); addPx(x + 1, y, 0.4); addPx(x, y - 1, 0.4); addPx(x, y + 1, 0.4);
    }
    for (const s of sparkP) if (Math.sin(time * 6 + s.ph * 3) > -0.5) put(Math.round(s.x), Math.round(s.y), 1);
  }

  // ---------- البرق ----------
  let flash = 0, nextBolt = 5, bolt = null;
  function strike() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const pts = [0, 0];
    let x = 0, y = 0;
    while (y < H * 0.6) { y += 8 + Math.random() * 16; x += (Math.random() * 2 - 1) * 15; pts.push(x, y); }
    const mid = (pts.length >> 2) * 2, br = [pts[mid], pts[mid + 1]];
    for (let k = 1; k < 5; k++) br.push(br[0] + side * k * 9 + Math.random() * 6, br[1] + k * 12 + Math.random() * 6);
    bolt = { x: cx + side * (W * 0.3 + Math.random() * W * 0.14), side, pts, br, t: 0.2 };
    if (!reduceMotion) flash = 0.55;
    thunder(0.25 + Math.random() * 0.7);
  }

  // ---------- الإطار ----------
  let prev = performance.now(), prevCam = 0, ambT = 0, chirpT = 4, camPan = 0, breathT = 0, lastGapTip = -9;
  const stepList=[], depth=new Float64Array(N);
  const orderSteps=(a,b)=>depth[a%N]-depth[b%N];
  const cl = new Float32Array(100);

  // Geometry in camera space never changes. Build a few columns at a time on the menu.
  const footRadius=RG*S, halfDepth=Math.ceil(RG*TS);
  const plinth=[], stoneWidth=32, circumference=32*stoneWidth;
  const masonry=new Float32Array(circumference*256);
  function buildColumn(column){
    const X=column-footRadius+.5, angle=Math.asin(X/footRadius);
    const lip=Math.floor(RG*TS*Math.cos(angle));
    const rings=new Int8Array(lip*2+1), offsets=new Float32Array(rings.length);
    for(let j=0;j<rings.length;j++){
      const z=(j-lip)/TS, r=Math.sqrt(X*X/(S*S)+z*z), ring=(r/11)|0;
      rings[j]=r%11<.75?-1:ring;
      offsets[j]=Math.atan2(X/S,z)/TAU*(6+ring*3)+ring*.37;
    }
    plinth.push({angle,lip,rings,offsets});
    // One circular strip of stonework wraps around the base as the tower turns.
    const left=Math.floor(column*circumference/(2*footRadius));
    const right=Math.floor((column+1)*circumference/(2*footRadius));
    for(let d=0;d<256;d++){
      const ledge=d<6||d>=34&&d<41||d>=108&&d<115;
      const row=Math.floor((d+6)/20), v=(d+6)%20;
      for(let u=left;u<right;u++){
        const shifted=(u+(row&1)*16)%circumference, edge=shifted%stoneWidth;
        const block=hash(row*131+(shifted>>5)*7);
        const grain=hash((u>>2)*41+(d>>2)*13)*.05+hash(u*7+d*103)*.035;
        let tone=v===0||edge<1 ? .105:.245+.15*block+(v===1 ? .08:0)+grain;
        if(ledge)tone=(d===0||d===34||d===108 ? .64:d===5||d===40||d===114 ? .12:.36)+grain;
        masonry[u*256+d]=tone*(1-d/256);
      }
    }
  }
  function drawBase(){
    if(camTopB-H>=halfDepth)return;
    while(plinth.length<2*footRadius)buildColumn(plinth.length);
    const spin=mod(cam,TAU)/TAU;
    for(let x=Math.max(0,cx-footRadius);x<Math.min(W,cx+footRadius);x++){
      const {angle,lip,rings,offsets}=plinth[x-cx+footRadius];
      const shade=.28+.5*Math.max(0,Math.cos(angle+cam-MOON_A));
      const start=x>=tx0&&x<=tx1?colDep[x-tx0]:-lip;
      const wx=(x-cx+.5)/S, col=mod(Math.floor((angle/TAU+spin)*circumference),circumference)*256;
      let y=Math.max(0,camTopB+start);
      for(;y<=camTopB+lip&&y<H;y++){
        const depth=y-camTopB, j=depth+lip, i=y*W+x;
        const ring=rings[j], segments=6+ring*3;
        const phase=offsets[j]+spin*segments, seam=Math.floor(phase);
        const m=ring<0||phase-seam<.06 ? .15:.42+hash(ring*71+mod(seam,segments)*13)*.19;
        const light=lightAt(wx,0,depth/TS);
        buf[i]=m*(.42+Math.min(.65,light+.14*MK+ambH));
        material[i]=24+((light*15)|0);
      }
      for(let d=y-camTopB-lip-1;y<H;y++,d++){
        buf[y*W+x]=d<256?masonry[col+d]*(shade+Math.max(0,1-d/110)*.58):0;
      }
    }
  }


  function frame(now) {
    frameId=0;
    if(paused || mode==='title' || document.hidden)return;
    const rawDt = (now - prev) / 1000; prev = now;
    const dt = Math.min(0.05, Math.max(0, rawDt)); time += dt;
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
    capeBlow += (Math.min(1, spd / 5) - capeBlow) * Math.min(1, dt * 6);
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
    camPan += ((mode === 'summit' ? 0.11 : 0) - camPan) * Math.min(1, dt * 1.3);

    const meY = p * SH, alt = p / N, floor = Math.floor(alt + 1e-6);
    const st = stageOfFloor(Math.min(TOP_FLOOR - 1, floor));
    updateEnv(alt, endK); updatePalette(alt);
    if (mode !== 'title') { onFloor(floor); updateProg(alt); }
    cam = p * DA;

    // الكاميرا ثابتة على المسافر وتصعد بانسياب، والبرج هو الذي يدور
    shx = 0;
    let shy = 0;
    if (shake > 0) { shake -= dt; if (!reduceMotion) { shx = Math.round(Math.random() * 2 - 1); shy = Math.round(Math.random() * 2 - 1); } }
    const feetY = Math.round(meY * S - RM * TS);
    camTopB = feetY + Math.round(H * (0.62 + camPan)) + shy;
    let dCam = camTopB - prevCam; prevCam = camTopB;
    if (dCam > 60 || dCam < -60) dCam = 0;
    const feetSy = camTopB - feetY - Math.round(jumpY * S);
    const topW = (camTopB + RM * TS) / S, botW = topW - H / S;
    const VX = (r, a) => cx + r * Math.sin(a - cam) * S + shx;
    const VY = (r, a, y) => camTopB - (y * S - r * Math.cos(a - cam) * TS);
    if(!draw3D)prefetchChunk(Math.floor((camTopB + RC * TILT) / CH) + 1, 5 + Math.min(40, Math.abs(dCam) * 3));

    // كل قدم تحطّ على درجة: صوت خفيف وغبار
    const footNow = Math.floor(p + 0.5);
    if (footNow !== lastFoot) {
      lastFoot = footNow;
      if (time - lastStepAt > 0.1 && mode === 'play' && jumpY <= 0) {
        lastStepAt = time;
        footstep(footNow & 1);
        bits.push({ x: cx + 12, Y: feetY + 6, vx: -24, vy: 14, g: 80, life: 0.22, big: 0 });
      }
    }

    // ---- مصادر الضوء: المشعل، المواقد، مشاعل الجدار، المنارة ----
    const flick = reduceMotion ? 0 : Math.sin(time * 13) * 2 + Math.sin(time * 7.3) * 1.6 + env.rain * Math.sin(time * 23) * 2.2;
    const fade = mode === 'dead' ? Math.max(0.2, 1 - (time - deadAt) * 1.2) : 1;
    const R = (Math.min(108, Math.max(72, W / S * 0.72)) * (1 - env.rain * 0.12) + flick) * fade;
    const tx = 7.5, ty = meY + 30 + jumpY - duckPose * 8, td = RM + 2;
    lights.length = 0;
    lights.push(tx, ty, td, R, R * R);
    const braziers = [], sconces = [];
    for (const m of CHECKPOINTS) {
      const y = m * REV;
      if (y > topW + 30 || y < botW - 60) continue;
      const lit = m <= reached, c = Math.cos(-cam);
      braziers.push({ y, lit, c });
      if (lit && c > -0.3) { const r = 56 - flick; lights.push((RW + 7) * Math.sin(-cam), y + 16, (RW + 7) * c, r, r * r); }
    }
    for (let i = Math.ceil((botW / SH - N / 2) / N) * N + N / 2; i * SH < topW; i += N) {
      if (i < N / 2) continue;
      const a = i * DA, c = Math.cos(a - cam), y = i * SH + 46;
      if (c < 0.05 || y + 12 > TOPY) continue;
      sconces.push({ a, y });
      const r = 34 + flick * 0.5;
      lights.push((RW + 4) * Math.sin(a - cam), y + 5, (RW + 4) * c, r, r * r);
    }
    if (beaconGrow > 0) { const r = 70 + 200 * beaconGrow + flick * 2; lights.push(0, TOPY + 46, 0, r, r * r); }
    nl = lights.length;

    // البرق وضوء الفجر
    if (env.rain > 0.5 && mode !== 'summit') { nextBolt -= dt; if (nextBolt <= 0) { strike(); nextBolt = 5 + Math.random() * 6; } }
    if (flash > 0) { flash *= Math.exp(-dt * 3.4); if (flash < 0.02) flash = 0; }
    if (bolt) { bolt.t -= dt; if (bolt.t <= 0) bolt = null; }
    MK = env.moon;
    ambH = flash * 0.75 + env.dawn * 0.5;
    ambV = flash * 0.5 + env.dawn * 0.3;
    ambT -= dt;
    if (ambT <= 0) { ambT = 0.5; setAmbience(); }
    if (mode === 'play') {
      chirpT -= dt;
      if (chirpT <= 0) { chirpT = 2.5 + Math.random() * 4; if ((env.fly > 0.5 && env.over < 0.2) || env.dawn > 0.25) chirp(); }
    }

    stormEvent(dt);
    sprayLayer();
    // ---- العقبات والنجوم ----
    if (mode === 'play') {
      if (time > nextHaz && p > STAGE_START[runFrom] * N + 4) {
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
        const a = o.q * DA, rel = Math.cos(a - cam), osx = VX(RM, a), front = rel > -0.15;
        const bIdx = Math.floor((relQ + bouncePeriod * 0.5) / bouncePeriod);
        if (bIdx !== o.lastBounce) {
          o.lastBounce = bIdx;
          if (front && Math.abs(relQ) < 9) {
            burst(osx, o.q * SH * S - RM * rel * TS + 2, 5, 65);
            thud(320, 0.09, Math.max(0.06, 0.24 * (1 - Math.abs(relQ) / 10)));
          }
        }
        if (mode === 'play' && Math.abs(relQ) < 0.48) {
          const safe = jumpY > 8.5 || !isClimbing || duckPose > 0.55;
          if (!safe && time > hurtUntil) {
            burst(osx, o.y * S - RM * rel * TS, 14, 140);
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
            const a = o.q * DA;
            burst(VX(RM, a), o.y * S - RM * Math.cos(a - cam) * TS, 10, 110);
            things.splice(i, 1);
            hit('أصابك غراب');
            continue;
          } else if (relQ <= 0) { o.passed = true; tone('sine', 540, 760, 0.14, 0.06); }
        }
      } else if (o.kind === 'fall') {
        const a = o.q * DA, rel = Math.cos(a - cam), osx = VX(RM, a), front = rel > -0.1;
        if (o.q < p - 4) { things.splice(i, 1); continue; }
        if (o.wait > 0) {
          o.wait -= dt;
          if (front && Math.random() < dt * 26) bits.push({ x: osx + Math.random() * 14 - 7, Y: camTopB, vx: 0, vy: -260 - Math.random() * 120, g: 0, life: 0.6, big: 0 });
          continue;
        }
        o.vy += 170 * dt; o.y -= o.vy * dt;
        if (o.y <= o.ty + 2) {
          if (front) burst(osx, o.ty * S - RM * rel * TS + 2, o.ice ? 16 : 12, 120);
          if (front && Math.abs(o.ty - meY) < 90) {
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
          const a = o.q * DA;
          burst(VX(RM, a), o.y * S - RM * TS + 6, 10, 90);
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
    background();
    const age=time-hitAt;
    const blink=!reduceMotion&&age>=0&&age<1.10&&age%.375<.105;
    if(draw3D){
      try{
        draw3D({p,spd,blink,jump:jumpY,duck:duckPose,raise,lit:mode!=='dead',flash,shake:Math.max(0,shake)*3.7,env,things,st,finish:I_END,beacon:beaconGrow,strike:time-impact,attack:time-arrival<4.5?time-arrival:charge,dt,time,climbing:isClimbing});
        if(bits.length)bits.length=0;
        schedule();return;
      }catch(err){
        console.warn('استخدام العرض المبسّط',err);draw3D=null;viewMode();
      }
    }
    updateWeather(dt, dCam);
    buf.fill(-1);material.fill(0);
    drawBase();

    if (bolt) {
      const P = bolt.pts, B = bolt.br;
      for (let k = 2; k < P.length; k += 2) { line(bolt.x + P[k - 2], P[k - 1], bolt.x + P[k], P[k + 1], 1); line(bolt.x + P[k - 2] + 1, P[k - 1], bolt.x + P[k] + 1, P[k + 1], 1); }
      for (let k = 2; k < B.length; k += 2) line(bolt.x + B[k - 2], B[k - 1], bolt.x + B[k], B[k + 1], 1);
    }
    drawWeather(false);

    // ---- 2: ما يقع خلف البرج ----
    if (!reduceMotion && mode === 'play' && time > nextBat && env.rain < 0.3 && env.snow < 0.3) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      bats.push({ x: dir > 0 ? -12 : W + 12, Y: camTopB - H * (0.1 + Math.random() * 0.5), vx: dir * (110 + Math.random() * 60), ph: Math.random() * 6 });
      nextBat = time + 4 + Math.random() * 6;
    }
    for (let i = bats.length - 1; i >= 0; i--) {
      const b = bats[i];
      b.x += b.vx * dt; b.Y += Math.sin(time * 5 + b.ph) * 28 * dt;
      if (b.x < -30 || b.x > W + 30) { bats.splice(i, 1); continue; }
      sprite(BAT[Math.floor(time * 9 + b.ph) % 2], b.x, camTopB - b.Y, false, 0.9);
    }
    const ghosts = [];
    for (let n = Math.max(1, Math.floor(botW / REV) - 1); n * REV < topW + 20 && n < TOP_FLOOR - 1; n++) {
      if (hash(n * 104729 + 5) >= STAGES[stageOfFloor(n)].ghost) continue;
      const a = hash(n * 311 + 9) * TAU + (reduceMotion ? 0 : time * 0.12 * (n & 1 ? 1 : -1));
      const y = n * REV + 30 + hash(n * 17) * 40 + (reduceMotion ? 0 : Math.sin(time * 1.6 + n) * 3);
      const rel = a - cam, gx = (RS + 24) * Math.sin(rel), gd = (RS + 24) * Math.cos(rel);
      const d = Math.hypot(gx - tx, y + 9 - ty, gd - td);
      const al = Math.max(0, Math.min(1, (d - 30) / 34)) * 0.85;
      if (al > 0.04) ghosts.push({ sx: cx + gx * S + shx, sy: camTopB - (y * S - gd * TS), al, back: gd < 0, flip: Math.sin(rel) > 0 });
    }
    for (const g of ghosts) if (g.back) sprite(GHOST, g.sx, g.sy, g.flip, g.al);

    stepList.length = 0;
    const iMin = Math.max(1, Math.floor((botW - RS * TILT * 2) / SH) - 3), iMax = Math.min(I_END, Math.ceil((topW + RS * TILT) / SH) + 2);
    for (let i = iMin; i <= iMax; i++) stepList.push(i);
    for(let j=0;j<N;j++)depth[j]=Math.cos(j*DA-cam);
    stepList.sort(orderSteps);
    let si = 0;
    for (; si < stepList.length && depth[stepList[si]%N] < 0; si++) { drawCorbel(stepList[si]); drawStep(stepList[si]); }
    for (const o of things) {
      if (o.kind !== 'barrel' && o.kind !== 'raven') continue;
      const a = o.q * DA;
      if (Math.cos(a - cam) >= 0) continue;
      if (o.kind === 'barrel') drawBarrel3D(VX(RM, a), VY(RM, a, o.y), o.rot, o.bounceH || 0, 0.85);
      else spriteInk(RAVEN[Math.floor(time * 8 + o.ph) % 2], VX(RM, a), VY(RM, a, o.y), false);
    }
    if (topW > TOPY - 40) { drawRoof(); drawBeacon(time); drawBeams(time); }

    // ---- 3: سطح البرج، بنقش بارز يتبع اتجاه الضوء ----
    const ubase = mod(cam, TAU) / TAU * CU;
    const BK = 2.3 / GS, TOPVI = (TOPY + MERLON) * S;
    const pulse = env.rune > 0.05 && !reduceMotion ? 0.82 + 0.18 * Math.sin(time * 1.9) : 1;
    const boltSide = bolt ? bolt.side : 1;
    for (let sx = tx0; sx <= tx1; sx++) {
      const k = sx - tx0;
      const u = mod(Math.floor(ubase + colU[k]), CU);
      const cosp = colCos[k], limbS = 0.25 + 0.75 * cosp, sinp = Math.sin(colPhi[k]);
      const A = cam + colPhi[k];
      const mc = Math.max(0, Math.cos(A - MOON_A)), sc = Math.max(0, Math.cos(A - SUN_A));
      const mlMoon = (mc * 0.34 + mc * (1 - cosp) * (1 - cosp) * 0.6) * MK;
      const mlSun = env.dawn * (0.12 + sc * 0.75);
      const mlFlash = flash * (0.3 + 0.6 * clamp01(0.5 + boltSide * sinp * 0.9));
      const ml = mlMoon + mlSun + mlFlash;
      // اتجاه الضوء العام على سطح الجدار: يمين/يسار بحسب الجهة، ومن الأعلى
      const mbx = ml > 0.001 ? (mlMoon * Math.sin(MOON_A - A) + mlSun * Math.sin(SUN_A - A) + mlFlash * boltSide * 0.7) / ml * 0.8 : 0;
      const xw = colXw[k], dw = colDw[k], glowS = (0.45 + 0.55 * cosp) * pulse;
      let nc = 0;
      for (let q = 0; q < nl; q += 5) {
        const dx = lights[q] - xw, dd = dw - lights[q + 2], h2 = dx * dx + dd * dd;
        if (h2 < lights[q + 4]) { cl[nc++] = h2; cl[nc++] = lights[q + 1]; cl[nc++] = lights[q + 3]; cl[nc++] = lights[q + 4]; cl[nc++] = dx; }
      }
      let vi = camTopB + colDep[k], sy = 0;
      if (vi >= TOPVI) { sy = vi - TOPVI + 1; vi = TOPVI - 1; }
      if (sy >= H) continue;
      let cy = Math.floor(vi / CH), chunk = getChunk(cy), cm = chunk.m, cgx = chunk.gx, cgy = chunk.gy, rb = (vi - cy * CH) * CU + u;
      for (let bi = sy * W + sx; sy < H; sy++, bi += W, vi--, rb -= CU) {
        if (vi < 0) break;
        if (rb < 0) { cy--; chunk = getChunk(cy); cm = chunk.m; cgx = chunk.gx; cgy = chunk.gy; rb += CH * CU; }
        const m = cm[rb];
        if (m > 0) {
          if (m > 5) continue;                       // فراغ بين الشرفات
          const wy = vi / S, gx = cgx[rb], gy = cgy[rb];
          let l = 0, bx = 0, by = 0;
          for (let c = 0; c < nc; c += 5) {
            const dy = cl[c + 1] - wy, d2 = cl[c] + dy * dy;
            if (d2 < cl[c + 3]) {
              const d = Math.sqrt(d2), ll = 1 - d / cl[c + 2];
              if (ll > l) { l = ll; const inv = 1 / (d + 4); bx = cl[c + 4] * inv; by = dy * inv; }
            }
          }
          if (l > 0) {
            l = l * l * (3 - 2 * l) * 1.9; if (l > 1) l = 1;
            const bump = 1 - (gx * bx + gy * by) * BK;
            l *= limbS * (bump < 0.3 ? 0.3 : bump > 1.9 ? 1.9 : bump);
          }
          if (ml > 0) { const ab = 1 - (gx * mbx + gy * 0.45) * BK; l += ml * (ab < 0.3 ? 0.3 : ab > 1.9 ? 1.9 : ab); }
          const v=m*(.22+.16*cosp+l*.7);
          buf[bi]=v;
          material[bi]=8+Math.min(15,(Math.max(0,l-ml-.16)*14)|0);
        } else {
          buf[bi]=m<0?Math.min(1,-m*glowS*1.55):0; material[bi]=m<0?3:0;
        }
      }
    }

    // ---- 4: ما يقع أمام البرج ----
    for (const sc of sconces) {
      const bx = VX(RW + 3, sc.a), by = VY(RW + 3, sc.a, sc.y);
      sprite(SCONCE, bx, by, false, 1);
      if (env.rain > 0.5 && hash(Math.floor(time * 9) * 31 + sc.y) < 0.22) continue;     // الريح تكاد تطفئه
      glow(bx, by - 16, 20, 0.6);
      sprite(FLAME[reduceMotion ? 0 : Math.floor(time * 8 + sc.y) % 2], bx, by - 8, false, 1);
    }
    for (; si < stepList.length; si++) { drawCorbel(stepList[si]); drawStep(stepList[si]); }

    for (const b of braziers) {
      if (b.c < 0.15) continue;
      const bx = VX(RW + 7, 0), by = VY(RW + 7, 0, b.y);
      sprite(BRAZIER, bx, by, false, b.lit ? 1 : 0.5);
      if (b.lit) {
        glow(bx, by - 26, 26, 0.65);
        sprite(FLAME[reduceMotion ? 0 : Math.floor(time * 8 + b.y) % 2], bx, by - 16, false, 1);
        if (!reduceMotion && Math.random() < dt * 6) bits.push({ x: bx + Math.random() * 8 - 4, Y: camTopB - by + 34, vx: Math.random() * 16 - 8, vy: 32, g: 0, life: 0.8, big: 0 });
      }
    }

    // غبار يسبح في ضوء المشعل
    if (!reduceMotion && env.rain < 0.5) {
      while (motes.length < 26) motes.push({ x: (Math.random() * 2 - 1) * 150, y: (Math.random() * 2 - 1) * 150, ph: Math.random() * 6 });
      for (const d of motes) {
        d.y -= 6 * dt; d.x += (Math.sin(time * 0.7 + d.ph) * 8 - spd * 6) * dt;
        const dd = d.x * d.x + d.y * d.y;
        if (dd > 26000) { d.x = (Math.random() * 2 - 1) * 130; d.y = (Math.random() * 2 - 1) * 130; continue; }
        if (dd < R * R * 2.6) put(Math.round(cx + d.x), Math.round(feetSy - 60 + d.y), 0.75);
      }
    }

    // المسافر: يُرسم أولاً في صورته الخاصة، ثم ظلّه على الجدار، ثم هو
    const torchLit = mode !== 'dead';
    const ksx = cx + shx;
    drawKnight(p, spd, torchLit, time, capeBlow, duckPose, jumpY, raise);
    grabKnight();
    if (torchLit) {
      const lx = ksx + 17, ly = feetSy - 66 + duckPose * 16 - raise * 9, fk = flick * 0.012;
      castShadow(ksx, feetSy, lx, ly, 1.62 + fk, 1.15, 0.74);
      castShadow(ksx, feetSy, lx, ly, 1.42 + fk, 1.1, 0.62);
    }

    // النجوم والشعلات على الدرج، وما يسقط من فوق
    const tw = Math.floor(time * 4) % 2;
    for (const o of things) {
      if (o.kind === 'barrel' || o.kind === 'raven') continue;
      const a = o.q * DA;
      if (Math.cos(a - cam) < -0.1) continue;
      const osx = VX(RM, a);
      if (o.kind === 'fall') {
        // ظل يكبر على الدرجة كلما اقترب، وعلامة تومض فوقها
        const near = clamp01(1 - (o.y - o.ty) / 150);
        groundShadow(osx, VY(RM, a, o.ty) - 1, 5 + near * 8, 2 + near * 2.5, 0.75 - near * 0.5);
        if (Math.floor(time * 7) % 2) sprite(MARK, osx, VY(RM, a, o.ty + 6), false, 1);
        if (o.wait <= 0) sprite(o.ice ? ICICLE : ROCK[o.v], osx, VY(RM, a, o.y), false, 1);
      } else {
        const bob = o.rest && !reduceMotion ? Math.sin(time * 3) * 1.5 : 0;
        sprite(o.kind === 'ember' ? FLAME[tw] : STAR[tw], osx, VY(RM, a, o.y + bob), false, 1);
      }
    }

    if (!blink) {
      if (torchLit) glow(ksx + 17, feetSy - 66 + duckPose * 16 - raise * 9, 30 + flick, 0.7);
      blitKnight(ksx, feetSy);
      if (torchLit && !reduceMotion && Math.random() < dt * 10) {
        bits.push({ x: ksx + 17 + Math.random() * 6 - 3, Y: feetY + Math.round(jumpY * S) + 72 - duckPose * 16, vx: Math.random() * 16 - 8 - spd * 8, vy: 28 + Math.random() * 16, g: 0, life: 0.6 + Math.random() * 0.7, big: 0 });
      }
    }
    // نَفَس يتكاثف في البرد
    if (env.snow > 0.5 && mode === 'play' && !reduceMotion) {
      breathT -= dt;
      if (breathT <= 0) {
        breathT = 2.2;
        for (let k = 0; k < 6; k++) bits.push({ x: ksx + 10 + k * 1.4, Y: feetY + Math.round(jumpY * S) + 56 - duckPose * 14 + Math.random() * 3, vx: 12 + Math.random() * 12, vy: 5 + Math.random() * 9, g: -8, life: 0.45 + Math.random() * 0.5, big: 0, v: 0.6 });
      }
    }
    // شرارة تطير من المشعل إلى المنارة
    if (mode === 'summit' && endT > 0.5 && endT < 1.5) {
      const f = endT - 0.5, x0 = ksx + 17, y0 = feetSy - 76, y1 = camTopB - TOPY * S - BEACON_H - 16;
      const px = Math.round(x0 + (ksx - x0) * f), py = Math.round(y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * 46);
      glow(px, py, 9, 0.85);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) put(px + ox, py + oy, 1);
      if (!reduceMotion) bits.push({ x: px, Y: camTopB - py, vx: Math.random() * 20 - 10, vy: Math.random() * 20 - 4, g: 60, life: 0.4, big: 0 });
    }

    // البراميل والغربان أمام المسافر، تمرّ من فوقه وهو منحنٍ
    for (const o of things) {
      if (o.kind !== 'barrel' && o.kind !== 'raven') continue;
      const a = o.q * DA;
      if (Math.cos(a - cam) < 0) continue;
      const osx = VX(RM, a);
      if (o.q > p + 0.5 && o.q < p + 6 && Math.floor(time * 8) % 2) sprite(MARK, VX(RM, (p + 1) * DA), VY(RM, (p + 1) * DA, (p + 1) * SH + 30), false, 1);
      if (o.kind === 'barrel') drawBarrel3D(osx, VY(RM, a, o.y), o.rot, o.bounceH || 0, 1);
      else spriteInk(RAVEN[Math.floor(time * 8 + o.ph) % 2], osx, VY(RM, a, o.y), false);
    }

    for (const g of ghosts) if (!g.back) sprite(GHOST, g.sx, g.sy, g.flip, g.al);

    // الشرر والحطام
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.Y += b.vy * dt;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      const X = Math.round(b.x), Yy = Math.round(camTopB - b.Y), bv = b.v || 1;
      put(X, Yy, bv,b.v?6:3);
      if (b.big) { put(X + 1, Yy, 1); put(X, Yy + 1, 1); put(X + 1, Yy + 1, 1); }
    }
    drawWeather(true);

    // Transparent pixels show the panorama, -2 preserves the character's own colours.
    for(let i=0;i<buf.length;i++){
      const v=buf[i];
      if(v===-2) continue;
      data32[i]=v<0?0:tables[(material[i]<<8)+(v>=1?255:(v*255)|0)];
    }
    ctx.putImageData(img,0,0);
    schedule();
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
