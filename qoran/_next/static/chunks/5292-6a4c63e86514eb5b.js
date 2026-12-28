(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[5292],{696:(e,t,r)=>{"use strict";r.d(t,{CC:()=>o,Lc:()=>i,Xn:()=>s,l1:()=>c});let s="ar",n=new Set(["en","de"]),l=e=>e?e.startsWith("/")?e:"/".concat(e):"/",i=(e,t)=>{let r=l(t);if(e===s)return r;let n="/".concat(e);return r===n||r.startsWith("".concat(n,"/"))?r:"/"===r?n:"".concat(n).concat(r)},o=e=>{let t=l(e).split("/")[1];return t&&n.has(t)?t:s},c=e=>{let t=l(e),r=o(t);return r===s?t:t.slice(r.length+1)||"/"}},2009:(e,t,r)=>{"use strict";r.d(t,{$5:()=>C,DM:()=>N,Dc:()=>y,Eg:()=>b,Hs:()=>g,JK:()=>v,Oi:()=>z,Ox:()=>m,Sn:()=>u,VI:()=>i,Vq:()=>f,WB:()=>B,ed:()=>x,ev:()=>A,gD:()=>k,gg:()=>j,kj:()=>I,n3:()=>E,nX:()=>O,pE:()=>M,sE:()=>S,uV:()=>d,v_:()=>w,vj:()=>c,xe:()=>p,zV:()=>o});var s=r(74),n=r(9061),l=r(5445);let i=(0,l.B)("favorite-reciter",[]);(0,l.B)("selected-riwaya","all");let o=(0,l.B)("fullscreen",!1),c=(0,l.B)("show-visualizer",!0),d=(0,s.eU)(0),u=(0,l.B)("playback-speed-value",1),m=(0,l.B)("playback-mode","off"),h=e=>"number"==typeof e&&e>=0&&e<=1,b=(0,l.B)("volume-value",1,{validate:h}),x=(0,l.B)("last-volume-value",1,{validate:e=>h(e)&&e>0}),f=(0,l.B)("reciters-sort-atom","alphabetical"),p=(0,l.B)("selected-reciter",null,{getOnInit:!0,validate:e=>{if(null===e)return!0;if("object"!=typeof e)return!1;let t=e.moshaf;return"string"==typeof e.id&&"string"==typeof e.name&&"string"==typeof e.source&&"object"==typeof t&&null!==t&&"string"==typeof t.id&&"string"==typeof t.name&&Array.isArray(t.playlist)}}),g=(0,l.B)("theme-preference","system"),v=(0,l.B)("theme-palette","warm"),y=(0,l.B)("visualizer-model","ribbon"),j=(0,l.B)("spectrum-enabled",!0),N=(0,l.B)("ahkam-tags",!0),w=(0,l.B)("filters-sources-open",!0),k=(0,l.B)("filters-riwayat-open",!0),S=(0,s.eU)("listening"),C=(0,l.B)("enabled-sources",[n.G.MP3QURAN_V4,n.G.MP3QURAN,n.G.ITQAN]),A=(0,s.eU)(!1),I=(0,l.B)("reciters-list-pinned",!1),B=(0,l.B)("follow-along-line",!0,{getOnInit:!0}),O=(0,l.B)("warsh-follow-along",!1,{getOnInit:!0}),z=(0,l.B)("scripture-font","digitalkhatt",{getOnInit:!0,validate:e=>"amiri"===e||"digitalkhatt"===e}),E=(0,l.B)("warsh-scripture-font","warsh",{getOnInit:!0,validate:e=>"amiri"===e||"warsh"===e}),M=(0,l.B)("word-anticipation",0,{getOnInit:!0,validate:e=>0===e||500===e||1e3===e});(0,s.eU)(!1)},3011:(e,t,r)=>{"use strict";Object.defineProperty(t,"__esModule",{value:!0}),Object.defineProperty(t,"useMergedRef",{enumerable:!0,get:function(){return n}});let s=r(2115);function n(e,t){let r=(0,s.useRef)(null),n=(0,s.useRef)(null);return(0,s.useCallback)(s=>{if(null===s){let e=r.current;e&&(r.current=null,e());let t=n.current;t&&(n.current=null,t())}else e&&(r.current=l(e,s)),t&&(n.current=l(t,s))},[e,t])}function l(e,t){if("function"!=typeof e)return e.current=t,()=>{e.current=null};{let r=e(t);return"function"==typeof r?r:()=>e(null)}}("function"==typeof t.default||"object"==typeof t.default&&null!==t.default)&&void 0===t.default.__esModule&&(Object.defineProperty(t.default,"__esModule",{value:!0}),Object.assign(t.default,t),e.exports=t.default)},3320:(e,t,r)=>{Promise.resolve().then(r.bind(r,4741))},4083:(e,t,r)=>{"use strict";r.d(t,{ek:()=>l,pM:()=>n.pM});var s=r(5929),n=r(8146);async function l(e){var t;let r=arguments.length>1&&void 0!==arguments[1]?arguments[1]:{};if(!Number.isInteger(e)||e<1||e>114)throw RangeError("surah out of range: ".concat(e));let n=null!=(t=r.basePath)?t:"/qoran/data/quran";return(0,s.jP)(n,e,r.signal)}},4139:(e,t,r)=>{"use strict";r.d(t,{j:()=>l});var s=r(4878),n=r(696);function l(){let{locale:e}=(0,s.A)();return t=>(0,n.Lc)(e,t)}},4172:(e,t,r)=>{"use strict";r.d(t,{w:()=>l});var s=r(1208);let n={getItem:e=>localStorage.getItem(e),setItem:(e,t)=>{localStorage.setItem(e,t)},removeItem:e=>{localStorage.removeItem(e)}};function l(e){let t=(0,s.KU)(()=>n);return e?{...t,getItem:(r,s)=>{let n=t.getItem(r,s);return e(n)?n:s}}:t}},4741:(e,t,r)=>{"use strict";const requireChunk=r;
const {useState,useEffect,useRef,useMemo}=requireChunk(2115);
const useAtomValue=requireChunk(7202).md, SURAHS=requireChunk(4253).T;
const selectedReciterAtom=requireChunk(2009).xe;
r.d(t,{default:()=>QuranReader});
const useIntl=r(4878).A,useLocalePath=r(4139).j, scriptureFontAtom=r(2009).Oi,loadSurah=r(4083).ek;

const {jsx:_jsx, jsxs:_jsxs, Fragment:_Fragment}=requireChunk(5155);
const dayKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const markKey = p => p.s + ':' + p.a;
function validMark(p) {
  if (!p || typeof p !== 'object') return false;
  const {
    s,
    a
  } = p;
  return Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(a) && a >= 1 && a <= SURAHS[s - 1].ayahCount;
}
const validKey = k => {
  if (typeof k !== 'string' || !/^\d+:\d+$/.test(k)) return false;
  const [s, a] = k.split(':').map(Number);
  return validMark({
    s,
    a
  }) && k === markKey({
    s,
    a
  });
};
function readProgress(raw, date = dayKey()) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const unique = x => Array.isArray(x) ? [...new Set(x.filter(validKey))] : [];
  return {
    goal: Number.isInteger(p.goal) && p.goal >= 1 && p.goal <= 1000 ? p.goal : 20,
    done: unique(p.done),
    today: p.date === date ? unique(p.today) : [],
    date
  };
}
function confirmRead(p, m, date = dayKey()) {
  const current = readProgress(p, date);
  if (!validMark(m)) return current;
  const k = markKey(m);
  return {
    ...current,
    done: [...new Set([...current.done, k])],
    today: [...new Set([...current.today, k])]
  };
}
function nextUnread(done) {
  const read = new Set(done);
  for (const s of SURAHS) for (let a = 1; a <= s.ayahCount; a++) if (!read.has(markKey({
    s: s.id,
    a
  }))) return {
    s: s.id,
    a
  };
  return null;
}
'use client';
const KEY = 'qoran:v2:reader';
const norm = s => numberText(s).normalize('NFKD').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim().replace(/^سوره\s+/, '');
const numberText = s => s.replace(/[٠-٩۰-۹]/g, n => String(n.charCodeAt(0) & 15));
const digits = n => n.toLocaleString('ar-IQ', {
  useGrouping: false
});
const units = n => digits(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' آيات' : ' آية');
const titleOf = s => s.normalize('NFC').replace(/[\u0640\u064b-\u0652\u0653\u0670\u06d6-\u06ed]/g, '').replace(/ٱ/g, 'ا');
const basmala = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
function stored() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function save(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      ...stored(),
      ...value
    }));
  } catch {}
}
function QuranReader() {
  var _data$ayahs, _reciter$moshaf$playl, _reciter$moshaf$surah;
  const locale = useIntl().locale,
    ar = locale === 'ar',
    de = locale === 'de';
  const t = (a, e, g = e) => ar ? a : de ? g : e;
  const lp = useLocalePath(),
    reciter = useAtomValue(selectedReciterAtom),
    font = useAtomValue(scriptureFontAtom);
  const [position, setPosition] = useState({
    s: 1,
    a: 1
  });
  const [saved, setSaved] = useState([]),
    [size, setSize] = useState(31),
    [view, setView] = useState('continuous');
  const [progress, setProgress] = useState(() => readProgress(null)),
    [notes, setNotes] = useState({});
  const [showActions, setShowActions] = useState(false),
    [resetPrompt, setResetPrompt] = useState(false);
  const [noteAyah, setNoteAyah] = useState(null),
    [noteDraft, setNoteDraft] = useState('');
  const [ready, setReady] = useState(false),
    [data, setData] = useState(null),
    [error, setError] = useState(false);
  const [query, setQuery] = useState(''),
    [index, setIndex] = useState(null),
    [searchStatus, setSearchStatus] = useState('');
  const [notice, setNotice] = useState(''),
    [downloading, setDownloading] = useState(false),
    [goAyah, setGoAyah] = useState('1');
  const [tools, setTools] = useState(false),
    [focus, setFocus] = useState(false);
  const [target, setTarget] = useState(0);
  const modal = useRef(null);
  const lastVisible = useRef({
    s: 1,
    a: 1
  });
  const anchorY = useRef(null);
  const searchPromise = useRef(null);
  useEffect(() => {
    const state = stored();
    const q = new URLSearchParams(location.search);
    const mark = {
      s: Number(q.get('surah')),
      a: Number(q.get('ayah') || 1)
    };
    const start = validMark(mark) ? mark : validMark(state.pos) ? state.pos : {
      s: 1,
      a: 1
    };
    setPosition(start);
    save({
      pos: start
    });
    if (mark.s || start.a > 1) setTarget(start.a);
    lastVisible.current = start;
    setGoAyah(String(start.a));
    if (Array.isArray(state.saved)) setSaved(state.saved.filter(validMark));
    if (Number.isFinite(state.size) && state.size >= 22 && state.size <= 46) setSize(state.size);
    if (state.view === 'continuous' || state.view === 'verses') setView(state.view);
    setProgress(readProgress(state.progress));
    if (state.notes && typeof state.notes === 'object' && !Array.isArray(state.notes)) setNotes(Object.fromEntries(Object.entries(state.notes).filter(([, v]) => typeof v === 'string')));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save({
      saved,
      size,
      view,
      progress,
      notes
    });
  }, [ready, saved, size, view, progress, notes]);
  useEffect(() => {
    if (!ready) return;
    const refresh = () => setProgress(p => readProgress(p));
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    const c = new AbortController();
    setData(null);
    setError(false);
    setNoteAyah(null);
    setShowActions(false);
    loadSurah(position.s, {
      signal: c.signal
    }).then(setData).catch(() => {
      if (!c.signal.aborted) setError(true);
    });
    return () => c.abort();
  }, [position.s, ready]);
  useEffect(() => {
    if (!ready || !data || data.surah !== position.s || target) return;
    const verses = Array.from(document.querySelectorAll('.q-page .q-verse'));
    if (!verses.length) return;
    // A jump, resize, or initial layout is not a reader scrolling through the page.
    // Use the actual viewport height. IntersectionObserver percentage margins are
    // relative to viewport width and its callbacks can arrive out of reading order.
    if (anchorY.current === null) anchorY.current = window.scrollY;
    let timer = 0,
      pending = false;
    const remember = () => {
      var _modal$current;
      if (!pending || (_modal$current = modal.current) !== null && _modal$current !== void 0 && _modal$current.open) return;
      pending = false;
      if (anchorY.current !== null && Math.abs(window.scrollY - anchorY.current) < 24) return;
      const at = Math.max(100, Math.min(window.innerHeight * .32, 225)) + 12;
      let lo = 0,
        hi = verses.length - 1;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (verses[mid].getBoundingClientRect().bottom < at) lo = mid + 1;else hi = mid;
      }
      const mark = {
        s: data.surah,
        a: lo + 1
      };
      if (!validMark(mark) || markKey(mark) === markKey(lastVisible.current)) return;
      lastVisible.current = mark;
      save({
        pos: mark
      });
    };
    const scrolled = () => {
      pending = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(remember, 140);
    };
    window.addEventListener('scroll', scrolled, {
      passive: true
    });
    window.addEventListener('pagehide', remember);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', scrolled);
      window.removeEventListener('pagehide', remember);
    };
  }, [data, ready, view, position.s, target]);
  useEffect(() => {
    if ((data === null || data === void 0 ? void 0 : data.surah) !== position.s || !target) return;
    const id = requestAnimationFrame(() => {
      const el = document.getElementById('ayah-' + target);
      if (el) {
        const box = el.getClientRects()[0] || el.getBoundingClientRect();
        window.scrollBy({
          top: box.top - Math.max(100, Math.min(window.innerHeight * .32, 225)),
          behavior: 'instant'
        });
        anchorY.current = window.scrollY;
        lastVisible.current = {
          s: position.s,
          a: target
        };
        save({
          pos: {
            s: position.s,
            a: target
          }
        });
      }
      setTarget(0);
    });
    return () => cancelAnimationFrame(id);
  }, [data, position.s, target, view]);
  useEffect(() => {
    if (norm(query).length < 2 || /^\d+$/.test(norm(query)) || index) {
      setSearchStatus('');
      return;
    }
    let active = true;
    setSearchStatus('loading');
    if (!searchPromise.current) searchPromise.current = Promise.all(SURAHS.map(s => loadSurah(s.id).then(d => d.ayahs.map((a, i) => [s.id, i + 1, a.t])))).then(a => a.flat()).catch(e => {
      searchPromise.current = null;
      throw e;
    });
    searchPromise.current.then(a => {
      if (active) {
        setIndex(a);
        setSearchStatus('');
      }
    }).catch(() => {
      if (active) setSearchStatus('error');
    });
    return () => {
      active = false;
    };
  }, [query, index]);
  const normalizedIndex = useMemo(() => index === null || index === void 0 ? void 0 : index.map(row => norm(row[2])), [index]);
  const matching = useMemo(() => {
    const q = norm(query);
    return q.length < 2 || !index || !normalizedIndex ? [] : index.filter((_, i) => normalizedIndex[i].includes(q)).slice(0, 60);
  }, [index, normalizedIndex, query]);
  const jump = (s, a = 1) => {
    const mark = {
      s,
      a
    };
    if (!validMark(mark)) return;
    setPosition(mark);
    lastVisible.current = mark;
    setGoAyah(String(a));
    setQuery('');
    setNoteAyah(null);
    setShowActions(false);
    save({
      pos: mark
    });
    history.replaceState(null, '', '?surah=' + s + '&ayah=' + a);
    setTarget(a);
    setTools(false);
  };
  const bookmark = a => {
    setSaved(old => old.some(r => r.s === position.s && r.a === a) ? old.filter(r => r.s !== position.s || r.a !== a) : [...old, {
      s: position.s,
      a
    }]);
    setNotice(t('تم تحديث العلامة', 'Bookmark updated', 'Lesezeichen aktualisiert'));
  };
  const savePosition = a => {
    anchorY.current = window.scrollY;
    const mark = {
      s: position.s,
      a
    };
    lastVisible.current = mark;
    save({
      pos: mark
    });
    setPosition(mark);
    setGoAyah(String(a));
    history.replaceState(null, '', '?surah=' + mark.s + '&ayah=' + a);
    setNotice(t('تم حفظ موضع القراءة', 'Reading position saved', 'Leseposition gespeichert'));
  };
  const copy = async (a, text) => {
    try {
      await navigator.clipboard.writeText(text + ' — ' + SURAHS[position.s - 1].name + ' ' + a + ' (Tanzil.net)');
      setNotice(t('تم نسخ الآية', 'Verse copied', 'Vers kopiert'));
    } catch {
      setNotice(t('تعذر النسخ', 'Copy unavailable'));
    }
  };
  const share = async a => {
    const url = location.origin + '/qoran' + lp('/read/') + '?surah=' + position.s + '&ayah=' + a;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'القرآن الكريم',
          url
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(t('تم نسخ رابط الآية', 'Verse link copied', 'Verslink kopiert'));
    } catch {
      setNotice(t('لم تتم المشاركة', 'Share cancelled'));
    }
  };
  const saveOffline = async () => {
    setDownloading(true);
    try {
      var _navigator$serviceWor;
      if (!('caches' in window) || !((_navigator$serviceWor = navigator.serviceWorker) !== null && _navigator$serviceWor !== void 0 && _navigator$serviceWor.controller)) throw Error();
      const c = await caches.open('qoran-reader-text-v1');
      let count = 0;
      for (let a = 1; a <= 114; a += 10) {
        const url = '/qoran/data/quran/pack-' + a + '.gz';
        if (!(await c.match(url))) {
          const r = await fetch(url);
          if (!r.ok) throw Error();
          await c.put(url, r);
        }
        setNotice(t('تحميل المصحف ' + ++count + '/12', 'Downloading Quran ' + count + '/12'));
      }
      setNotice(t('تم حفظ النص الكامل على جهازك', 'Full Quran text saved on this device', 'Korantext gespeichert'));
    } catch {
      setNotice(t('تعذر حفظ المصحف، أعد تحميل الصفحة وحاول مجدداً', 'Unable to save. Reload and retry.'));
    } finally {
      setDownloading(false);
    }
  };
  const markRead = a => {
    setProgress(p => confirmRead(p, {
      s: position.s,
      a
    }));
    setNotice(t('سُجلت الآية في ورد اليوم', 'Verse recorded in daily reading'));
  };
  const openNote = a => {
    setNoteAyah(a);
    setNoteDraft(notes[markKey({
      s: position.s,
      a
    })] || '');
  };
  const saveNote = () => {
    if (noteAyah === null) return;
    const k = markKey({
      s: position.s,
      a: noteAyah
    });
    setNotes(old => {
      const next = {
        ...old
      };
      if (noteDraft.trim()) next[k] = noteDraft.trim();else delete next[k];
      return next;
    });
    setNoteAyah(null);
    setNotice(t('تم حفظ الملاحظة على جهازك', 'Note saved locally'));
  };
  const surah = SURAHS[position.s - 1],
    pct = Math.min(100, Math.round(progress.done.length / 6236 * 1000) / 10),
    dailyPct = Math.min(100, progress.today.length / progress.goal * 100);
  const next = nextUnread(progress.done);
  const scripture = {
    fontFamily: font === 'digitalkhatt' ? 'DigitalKhatt,Amiri,serif' : 'Amiri,serif',
    fontSize: size,
    lineHeight: 2.15
  };
  const active = !!(showActions || resetPrompt || noteAyah !== null);
  const close = () => {
    setShowActions(false);
    setNoteAyah(null);
    setResetPrompt(false);
  };
  useEffect(() => {
    var _d$querySelector;
    if (!active) return;
    const d = modal.current;
    if (d && !d.open) d.showModal();
    if (noteAyah !== null) d === null || d === void 0 || (_d$querySelector = d.querySelector('textarea')) === null || _d$querySelector === void 0 || _d$querySelector.focus();
    return () => d === null || d === void 0 ? void 0 : d.close();
  }, [active, noteAyah]);
  useEffect(() => {
    if (!notice || downloading) return;
    const id = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(id);
  }, [notice, downloading]);
  useEffect(() => {
    const onKey = e => {
      var _modal$current2;
      if (e.key === 'Escape' && !((_modal$current2 = modal.current) !== null && _modal$current2 !== void 0 && _modal$current2.open)) setFocus(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!ready) return /*#__PURE__*/_jsx("div", {
    className: "q-wait",
    role: "status",
    children: "\u062C\u0627\u0631\u064D \u0641\u062A\u062D \u0627\u0644\u0645\u0635\u062D\u0641\u2026"
  });
  const q = norm(query);
  const matches = q ? SURAHS.filter(s => norm(s.name).includes(q) || s.englishName.toLowerCase().includes(q.toLowerCase()) || String(s.id) === q) : [];
  const valid = validMark({
    s: position.s,
    a: +goAyah
  });
  const a = position.a,
    k = markKey(position),
    verse = data === null || data === void 0 || (_data$ayahs = data.ayahs[a - 1]) === null || _data$ayahs === void 0 ? void 0 : _data$ayahs.t;
  const pinned = saved.some(m => markKey(m) === k);
  const done = progress.today.includes(k);
  const reciterAvailable = (reciter === null || reciter === void 0 || (_reciter$moshaf$playl = reciter.moshaf.playlist) === null || _reciter$moshaf$playl === void 0 ? void 0 : _reciter$moshaf$playl.some(x => Number(x.surahId) === position.s)) || (reciter === null || reciter === void 0 || (_reciter$moshaf$surah = reciter.moshaf.surahIds) === null || _reciter$moshaf$surah === void 0 ? void 0 : _reciter$moshaf$surah.split(',').includes(String(position.s)));
  const pick = n => {
    setPosition({
      s: position.s,
      a: n
    });
    setGoAyah(String(n));
    setShowActions(true);
  };
  const line = (v, i) => {
    const separate = !i && position.s !== 1 && position.s !== 9 && v.startsWith(basmala + ' ');
    const n = i + 1;
    return /*#__PURE__*/_jsxs("span", {
      id: 'ayah-' + n,
      tabIndex: 0,
      role: "button",
      "aria-label": 'الآية ' + digits(n) + '، ' + v,
      className: 'q-verse' + (a === n ? ' q-chosen' : '') + (saved.some(m => m.s === position.s && m.a === n) ? ' q-pinned' : ''),
      onClick: () => pick(n),
      onKeyDown: e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick(n);
        }
      },
      children: [separate && /*#__PURE__*/_jsxs("span", {
        className: "q-basmala",
        children: [v.slice(0, basmala.length), ' ']
      }), separate ? v.slice(basmala.length + 1) : v, '\u00a0', /*#__PURE__*/_jsxs("span", {
        className: "q-num",
        children: ["\uFD3F", digits(n), "\uFD3E"]
      }), ' ']
    }, n);
  };
  const clearTools = () => {
    setTools(false);
    setQuery('');
  };
  return /*#__PURE__*/_jsxs("section", {
    className: 'q-reader' + (focus ? ' q-focus' : ''),
    dir: "rtl",
    children: [!focus && /*#__PURE__*/_jsxs("div", {
      className: "q-heading",
      children: [/*#__PURE__*/_jsx("h1", {
        children: "\u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0634\u0631\u064A\u0641"
      }), /*#__PURE__*/_jsx("button", {
        onClick: saveOffline,
        disabled: downloading,
        children: downloading ? 'جارٍ الحفظ…' : 'حفظ دون إنترنت'
      })]
    }), !focus && /*#__PURE__*/_jsxs("details", {
      className: "q-daily",
      children: [/*#__PURE__*/_jsxs("summary", {
        children: [/*#__PURE__*/_jsx("b", {
          children: "\u0648\u0650\u0631\u062F \u0627\u0644\u064A\u0648\u0645"
        }), /*#__PURE__*/_jsx("progress", {
          value: dailyPct,
          max: 100,
          "aria-label": "\u062A\u0642\u062F\u0651\u0645 \u0627\u0644\u0648\u0631\u062F"
        }), /*#__PURE__*/_jsxs("bdi", {
          children: [digits(progress.today.length), " \u0645\u0646 ", units(progress.goal)]
        })]
      }), /*#__PURE__*/_jsxs("div", {
        children: [/*#__PURE__*/_jsxs("label", {
          children: ["\u0627\u0644\u0647\u062F\u0641 \u0627\u0644\u064A\u0648\u0645\u064A ", /*#__PURE__*/_jsx("select", {
            "aria-label": "\u0627\u0644\u0647\u062F\u0641 \u0627\u0644\u064A\u0648\u0645\u064A",
            value: progress.goal,
            onChange: e => setProgress(p => ({
              ...p,
              goal: +e.target.value
            })),
            children: [5, 10, 20, 30, 50, 100, 200].map(n => /*#__PURE__*/_jsx("option", {
              value: n,
              children: units(n)
            }, n))
          })]
        }), /*#__PURE__*/_jsxs("p", {
          children: ["\u062A\u0642\u062F\u0651\u0645 \u0627\u0644\u062E\u062A\u0645\u0629 ", /*#__PURE__*/_jsxs("b", {
            children: [digits(progress.done.length), " \u0645\u0646 \u0666\u0662\u0663\u0666"]
          }), " (", pct.toLocaleString('ar-IQ'), "\u066A)"]
        }), /*#__PURE__*/_jsx("p", {
          children: "\u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0622\u064A\u0629 \u062B\u0645 \u0627\u062E\u062A\u0631 \xAB\u0642\u0631\u0623\u062A \u0627\u0644\u0622\u064A\u0629\xBB \u0644\u062A\u0633\u062C\u064A\u0644\u0647\u0627 \u0641\u064A \u0648\u0631\u062F\u0643."
        }), next && /*#__PURE__*/_jsx("button", {
          onClick: () => jump(next.s, next.a),
          children: "\u062A\u0627\u0628\u0639 \u0648\u0631\u062F\u0643"
        }), /*#__PURE__*/_jsx("button", {
          onClick: () => setResetPrompt(true),
          children: "\u0628\u062F\u0621 \u062E\u062A\u0645\u0629 \u062C\u062F\u064A\u062F\u0629"
        })]
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "q-toolbar",
      children: [!focus ? /*#__PURE__*/_jsxs(_Fragment, {
        children: [/*#__PURE__*/_jsx("select", {
          value: position.s,
          "aria-label": "\u0627\u062E\u062A\u0631 \u0627\u0644\u0633\u0648\u0631\u0629",
          onChange: e => jump(+e.target.value),
          children: SURAHS.map(s => /*#__PURE__*/_jsxs("option", {
            value: s.id,
            children: [digits(s.id), " \xB7 ", titleOf(s.name)]
          }, s.id))
        }), /*#__PURE__*/_jsxs("form", {
          onSubmit: e => {
            e.preventDefault();
            if (valid) jump(position.s, +goAyah);
          },
          children: [/*#__PURE__*/_jsxs("label", {
            children: ["\u0622\u064A\u0629 ", /*#__PURE__*/_jsx("input", {
              value: goAyah,
              inputMode: "numeric",
              "aria-label": "\u0631\u0642\u0645 \u0627\u0644\u0622\u064A\u0629",
              "aria-invalid": !valid,
              maxLength: 3,
              onChange: e => setGoAyah(numberText(e.target.value).replace(/\D/g, ''))
            })]
          }), /*#__PURE__*/_jsx("button", {
            disabled: !valid,
            children: "\u0627\u0630\u0647\u0628"
          })]
        }), /*#__PURE__*/_jsx("button", {
          className: "q-trigger",
          "aria-expanded": tools,
          onClick: () => tools ? clearTools() : setTools(true),
          children: tools ? 'إغلاق' : 'بحث وخيارات'
        })]
      }) : /*#__PURE__*/_jsxs("b", {
        children: ["\u0633\u0648\u0631\u0629 ", titleOf(surah.name)]
      }), /*#__PURE__*/_jsx("button", {
        className: "q-focus-toggle",
        onClick: () => {
          clearTools();
          setFocus(x => !x);
        },
        "aria-label": focus ? 'إنهاء وضع القراءة' : 'وضع القراءة',
        title: "\u0648\u0636\u0639 \u0627\u0644\u0642\u0631\u0627\u0621\u0629",
        children: focus ? 'إظهار الأدوات' : /*#__PURE__*/_jsx("svg", {
          "aria-hidden": "true",
          viewBox: "0 0 24 24",
          stroke: "currentColor",
          strokeWidth: "1.8",
          fill: "none",
          width: "20",
          height: "20",
          children: /*#__PURE__*/_jsx("path", {
            d: "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"
          })
        })
      }), tools && /*#__PURE__*/_jsxs("div", {
        className: "q-options",
        children: [/*#__PURE__*/_jsx("input", {
          type: "search",
          autoFocus: true,
          placeholder: "\u0627\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u0623\u0648 \u0628\u0631\u0642\u0645\u0647\u0627 \u0623\u0648 \u0628\u0646\u0635 \u0627\u0644\u0622\u064A\u0629",
          "aria-label": "\u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0635\u062D\u0641",
          value: query,
          onChange: e => setQuery(e.target.value)
        }), query.trim() ? /*#__PURE__*/_jsxs("section", {
          className: "q-results",
          children: [matches.map(s => /*#__PURE__*/_jsxs("button", {
            onClick: () => jump(s.id),
            children: [digits(s.id), " \xB7 \u0633\u0648\u0631\u0629 ", titleOf(s.name)]
          }, s.id)), searchStatus === 'loading' && /*#__PURE__*/_jsx("p", {
            role: "status",
            children: "\u062C\u0627\u0631\u064D \u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0622\u064A\u0627\u062A\u2026"
          }), searchStatus === 'error' && /*#__PURE__*/_jsx("p", {
            children: "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0641\u0647\u0631\u0633 \u0627\u0644\u0622\u064A\u0627\u062A. \u062A\u062D\u0642\u0651\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644."
          }), !matches.length && !matching.length && !searchStatus && /*#__PURE__*/_jsx("p", {
            role: "status",
            children: "\u0644\u0645 \u0646\u062C\u062F \u0646\u062A\u0627\u0626\u062C \u0645\u0637\u0627\u0628\u0642\u0629."
          }), matching.map(([s, a, v]) => /*#__PURE__*/_jsxs("button", {
            onClick: () => jump(s, a),
            children: [/*#__PURE__*/_jsxs("b", {
              children: [titleOf(SURAHS[s - 1].name), " \xB7 \u0627\u0644\u0622\u064A\u0629 ", digits(a)]
            }), /*#__PURE__*/_jsx("span", {
              children: v
            })]
          }, s + ':' + a)), matching.length === 60 && /*#__PURE__*/_jsx("p", {
            children: "\u062A\u0638\u0647\u0631 \u0623\u0648\u0644 \u0666\u0660 \u0646\u062A\u064A\u062C\u0629. \u0623\u0636\u0641 \u0643\u0644\u0645\u0629 \u0644\u062A\u0636\u064A\u064A\u0642 \u0646\u0637\u0627\u0642 \u0627\u0644\u0628\u062D\u062B."
          })]
        }) : /*#__PURE__*/_jsxs(_Fragment, {
          children: [/*#__PURE__*/_jsxs("div", {
            className: "q-display",
            children: [/*#__PURE__*/_jsxs("label", {
              children: ["\u062D\u062C\u0645 \u0627\u0644\u062E\u0637 ", /*#__PURE__*/_jsx("input", {
                type: "range",
                min: "22",
                max: "46",
                value: size,
                onChange: e => setSize(+e.target.value)
              })]
            }), /*#__PURE__*/_jsxs("div", {
              children: [/*#__PURE__*/_jsx("button", {
                "aria-pressed": view === 'continuous',
                onClick: () => setView('continuous'),
                children: "\u0645\u062A\u0635\u0644"
              }), /*#__PURE__*/_jsx("button", {
                "aria-pressed": view === 'verses',
                onClick: () => setView('verses'),
                children: "\u0622\u064A\u0629 \u0628\u0622\u064A\u0629"
              })]
            })]
          }), /*#__PURE__*/_jsxs("details", {
            children: [/*#__PURE__*/_jsxs("summary", {
              children: ["\u0627\u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 (", digits(saved.length), ")"]
            }), saved.length ? saved.map(m => /*#__PURE__*/_jsxs("button", {
              onClick: () => jump(m.s, m.a),
              children: [titleOf(SURAHS[m.s - 1].name), " \xB7 ", digits(m.a)]
            }, markKey(m))) : /*#__PURE__*/_jsx("p", {
              children: "\u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0622\u064A\u0629 \u0644\u0625\u0636\u0627\u0641\u0629 \u0639\u0644\u0627\u0645\u0629."
            })]
          }), /*#__PURE__*/_jsxs("details", {
            children: [/*#__PURE__*/_jsxs("summary", {
              children: ["\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u064A (", digits(Object.keys(notes).length), ")"]
            }), Object.entries(notes).map(([key, v]) => {
              const [s, a] = key.split(':').map(Number);
              return validMark({
                s,
                a
              }) ? /*#__PURE__*/_jsxs("button", {
                className: "q-note",
                onClick: () => jump(s, a),
                children: [/*#__PURE__*/_jsxs("b", {
                  children: [titleOf(SURAHS[s - 1].name), " \xB7 ", digits(a)]
                }), " ", v]
              }, key) : null;
            }), !Object.keys(notes).length && /*#__PURE__*/_jsx("p", {
              children: "\u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0622\u064A\u0629 \u0644\u0625\u0636\u0627\u0641\u0629 \u0645\u0644\u0627\u062D\u0638\u0629."
            })]
          })]
        })]
      })]
    }), !valid && !focus && /*#__PURE__*/_jsxs("p", {
      role: "alert",
      children: ["\u0623\u062F\u062E\u0644 \u0631\u0642\u0645 \u0622\u064A\u0629 \u0628\u064A\u0646 \u0661 \u0648", digits(surah.ayahCount), "."]
    }), /*#__PURE__*/_jsxs("article", {
      className: "q-page",
      children: [/*#__PURE__*/_jsxs("header", {
        children: [/*#__PURE__*/_jsxs("h2", {
          children: ["\u0633\u0648\u0631\u0629 ", titleOf(surah.name)]
        }), /*#__PURE__*/_jsxs("p", {
          children: [units(surah.ayahCount), " \xB7 \u0631\u0648\u0627\u064A\u0629 \u062D\u0641\u0635 \u0639\u0646 \u0639\u0627\u0635\u0645"]
        })]
      }), !focus && /*#__PURE__*/_jsxs("div", {
        className: "q-help",
        children: [/*#__PURE__*/_jsx("span", {
          children: "\u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0622\u064A\u0629 \u0644\u0639\u0631\u0636 \u062E\u064A\u0627\u0631\u0627\u062A\u0647\u0627"
        }), /*#__PURE__*/_jsx("a", {
          href: reciter && reciterAvailable ? '/qoran/reciter/?id=' + encodeURIComponent(reciter.id) + '&moshafId=' + encodeURIComponent(reciter.moshaf.id) + '&surah=' + position.s : '/qoran/?surah=' + position.s,
          children: reciter && reciterAvailable ? 'استمع للسورة' : 'اختر قارئًا للسورة'
        })]
      }), error ? /*#__PURE__*/_jsx("button", {
        onClick: () => location.reload(),
        children: "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0633\u0648\u0631\u0629. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629"
      }) : (data === null || data === void 0 ? void 0 : data.surah) !== position.s ? /*#__PURE__*/_jsx("p", {
        children: "\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0633\u0648\u0631\u0629\u2026"
      }) : /*#__PURE__*/_jsx("p", {
        dir: "rtl",
        className: 'q-text ' + view,
        style: scripture,
        children: data.ayahs.map((v, i) => line(v.t, i))
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "q-next",
      children: [/*#__PURE__*/_jsx("button", {
        disabled: position.s === 1,
        onClick: () => jump(position.s - 1),
        children: "\u0627\u0644\u0633\u0648\u0631\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629"
      }), /*#__PURE__*/_jsx("button", {
        disabled: position.s === 114,
        onClick: () => jump(position.s + 1),
        children: "\u0627\u0644\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629"
      })]
    }), /*#__PURE__*/_jsxs("p", {
      className: "q-credit",
      children: ["\u0627\u0644\u0646\u0635 \u0627\u0644\u0642\u0631\u0622\u0646\u064A \xA9 ", /*#__PURE__*/_jsx("a", {
        href: "https://tanzil.net",
        children: "\u0645\u0634\u0631\u0648\u0639 \u062A\u0646\u0632\u064A\u0644"
      }), " \xB7 ", /*#__PURE__*/_jsx("a", {
        href: "/qoran/QURAN-DATA-SOURCES.md",
        children: "\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"
      }), /*#__PURE__*/_jsx("br", {}), "\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0646\u0633\u062E\u0629 \xB7 \u0623\u0628\u0648\u0627\u0644\u062D\u0633\u0646 \u0639\u0628\u062F\u0627\u0644\u0647\u0627\u062F\u064A \xA9 \u0662\u0660\u0662\u0666"]
    }), notice && /*#__PURE__*/_jsx("div", {
      role: "status",
      className: "q-toast",
      children: notice
    }), active && /*#__PURE__*/_jsx("dialog", {
      "aria-labelledby": "q-prompt",
      className: "q-dialog",
      ref: modal,
      onCancel: close,
      onClick: e => {
        if (e.target === e.currentTarget) close();
      },
      children: /*#__PURE__*/_jsxs("div", {
        children: [/*#__PURE__*/_jsxs("header", {
          children: [/*#__PURE__*/_jsx("h3", {
            id: "q-prompt",
            children: resetPrompt ? 'بدء ختمة جديدة؟' : titleOf(surah.name) + ' · الآية ' + digits(noteAyah !== null && noteAyah !== void 0 ? noteAyah : a)
          }), /*#__PURE__*/_jsx("button", {
            onClick: close,
            children: "\u0625\u063A\u0644\u0627\u0642"
          })]
        }), resetPrompt ? /*#__PURE__*/_jsxs(_Fragment, {
          children: [/*#__PURE__*/_jsx("p", {
            children: "\u0633\u064A\u064F\u0635\u0641\u0651\u0631 \u062A\u0642\u062F\u0651\u0645 \u0627\u0644\u062E\u062A\u0645\u0629 \u0648\u0648\u0631\u062F \u0627\u0644\u064A\u0648\u0645 \u0641\u0642\u0637. \u0633\u062A\u0628\u0642\u0649 \u0639\u0644\u0627\u0645\u0627\u062A\u0643 \u0648\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629."
          }), /*#__PURE__*/_jsx("button", {
            className: "q-yes",
            onClick: () => {
              setProgress(p => ({
                ...p,
                done: [],
                today: [],
                date: dayKey()
              }));
              close();
              setNotice('بدأت ختمة جديدة');
            },
            children: "\u0627\u0628\u062F\u0623 \u0645\u0646 \u062C\u062F\u064A\u062F"
          })]
        }) : noteAyah !== null ? /*#__PURE__*/_jsxs(_Fragment, {
          children: [/*#__PURE__*/_jsxs("label", {
            children: ["\u0645\u0644\u0627\u062D\u0638\u062A\u064A \u0627\u0644\u062E\u0627\u0635\u0629", /*#__PURE__*/_jsx("textarea", {
              maxLength: 2000,
              placeholder: "\u062A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632",
              value: noteDraft,
              onChange: e => setNoteDraft(e.target.value)
            })]
          }), /*#__PURE__*/_jsx("button", {
            className: "q-yes",
            onClick: () => {
              saveNote();
              close();
            },
            children: "\u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0629"
          })]
        }) : /*#__PURE__*/_jsxs("div", {
          className: "q-actions",
          children: [/*#__PURE__*/_jsx("button", {
            disabled: done,
            onClick: () => {
              markRead(a);
              close();
            },
            className: "q-yes",
            children: done ? 'تمت القراءة' : 'قرأت الآية'
          }), /*#__PURE__*/_jsx("button", {
            onClick: () => {
              bookmark(a);
              close();
            },
            children: pinned ? 'حذف العلامة' : 'إضافة علامة'
          }), /*#__PURE__*/_jsx("button", {
            onClick: () => {
              savePosition(a);
              close();
            },
            children: "\u062D\u0641\u0638 \u0645\u0648\u0636\u0639\u064A"
          }), /*#__PURE__*/_jsx("button", {
            onClick: () => openNote(a),
            children: notes[k] ? 'تعديل ملاحظتي' : 'إضافة ملاحظة'
          }), /*#__PURE__*/_jsx("button", {
            onClick: () => {
              if (verse) void copy(a, verse);
              close();
            },
            children: "\u0646\u0633\u062E \u0627\u0644\u0622\u064A\u0629"
          }), /*#__PURE__*/_jsx("button", {
            onClick: () => {
              void share(a);
              close();
            },
            children: "\u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0622\u064A\u0629"
          })]
        })]
      })
    })]
  });
}

},5445:(e,t,r)=>{"use strict";r.d(t,{B:()=>l});var s=r(1208),n=r(4172);function l(e,t,r){return(0,s.tG)("qoran:v2:"+e,t,(0,n.w)(null==r?void 0:r.validate),(null==r?void 0:r.getOnInit)?{getOnInit:!0}:void 0)}},5929:(e,t,r)=>{"use strict";r.d(t,{Fx:()=>n,jP:()=>i,zx:()=>l});let s=new Map;async function n(e){let t=await fetch(e);if(!t.ok)throw Error("Data unavailable: "+t.status);let r=new Uint8Array(await t.arrayBuffer());if(31!==r[0]||139!==r[1])return JSON.parse(new TextDecoder().decode(r));let s=new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"));if(!s)throw Error("Data unavailable");return JSON.parse(await new Response(s).text())}function l(e,t){return e+"/pack-"+(10*Math.floor((t-1)/10)+1)+".gz"}async function i(e,t,r){let i=l(e,t);s.has(i)||s.set(i,n(i).catch(e=>{throw s.delete(i),e}));let o=await s.get(i);if(null==r?void 0:r.aborted)throw new DOMException("Aborted","AbortError");if(!o[String(t)])throw Error("Missing surah");return JSON.parse(o[String(t)])}},8146:(e,t,r)=>{"use strict";function s(e){let t=[],r=-1;for(let s=0;s<=e.length;s++){let n=s===e.length||" "===e[s];n||-1!==r?n&&-1!==r&&(t.push({start:r,end:s}),r=-1):r=s}return t}r.d(t,{cK:()=>s,pM:()=>l});let n={"2:181":3,"8:6":4,"13:37":8};function l(e,t){let r=n[e];return!r||t<r?t:t<=r+1?r:t-1}},9061:(e,t,r)=>{"use strict";r.d(t,{G:()=>s,o:()=>n});let s={MP3QURAN:"mp3quran.net",MP3QURAN_V4:"mp3quran.v4",ITQAN:"itqan.dev",QURANAI:"qurani.ai",QURAN_FOUNDATION:"quran.foundation"};var n=function(e){return e.Hafs="حفص",e.Warsh="ورش",e.Qaloon="قالون",e.Khalaf="خلف",e.AlBazzi="البزي",e.AlSoosi="السوسي",e.AlDooriKisai="الدوري-الكسائي",e.AlDooriAbuAmr="الدوري-أبي-عمرو",e.Shuaba="شعبة",e.IbnZakwan="ابن-ذكوان",e.Hisham="هشام",e.IbnJammaz="ابن-جماز",e.Yaqoub="يعقوب",e}({})}}]);