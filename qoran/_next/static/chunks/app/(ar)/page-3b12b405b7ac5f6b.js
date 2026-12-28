(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[3489,5081,7637],{196:(e,s,l)=>{"use strict";const requireChunk=l;
const {useState,useEffect,useRef,useMemo}=requireChunk(2115);
const useAtomValue=requireChunk(7202).md, SURAHS=requireChunk(4253).T;
const selectedReciterAtom=requireChunk(2009).xe;
l.d(s,{default:()=>ArabicHome});
const useReciters=l(5258).x,ReciterSelector=l(3147).A,NetworkStatusIndicator=l(5624).A,
      reciterRouteFor=l(5932).Bh,useNetworkStatus=l(4256).M5;

'use client';

const {jsx:_jsx, jsxs:_jsxs}=requireChunk(5155);
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem('qoran:v2:' + key) || 'null');
  } catch {
    return null;
  }
}
const picks = ['118', '89', '97', '107', '113', '29'];
function suggested(list) {
  const selected = [];
  const add = item => {
    if (item && selected.length < 8 && !selected.some(r => r.name === item.name)) selected.push(item);
  };
  for (const id of ['archive.org-maytham-al-tammar', 'archive.org-amer-al-kazemi']) add(list.find(r => r.id === id));
  const limit = selected.length + 6;
  for (const id of picks) add(list.find(r => r.source === 'mp3quran.v4' && r.moshaf.id === id));
  for (const r of list) if (+r.moshaf.surah_total === 114) add(r);
  for (const r of list) add(r);
  return selected.slice(0, limit);
}
function soundWave(seed) {
  return /*#__PURE__*/_jsx("svg", {
    viewBox: "0 0 50 36",
    width: "50",
    height: "36",
    "aria-hidden": "true",
    fill: "none",
    children: Array.from({
      length: 13
    }, (_, n) => {
      const h = (1 + Math.sin(n * Math.PI / 12) * 12) * (.36 + .64 * Math.sin(n * 5 + seed) ** 2);
      return /*#__PURE__*/_jsx("path", {
        d: `M${1 + n * 4} ${18 - h}v${2 * h}`,
        stroke: "currentColor",
        strokeLinecap: "round",
        strokeWidth: "1.9"
      }, n);
    })
  });
}
function ArabicHome() {
  var _readLocal;
  const [ready, setReady] = useState(false);
  const {
    reciters,
    loading,
    error
  } = useReciters();
  const last = useAtomValue(selectedReciterAtom);
  const online = useNetworkStatus();
  useEffect(() => setReady(true), []);
  if (!ready) return /*#__PURE__*/_jsx("div", {
    className: "flex w-full justify-center",
    children: /*#__PURE__*/_jsx("div", {
      className: "flex min-h-16 w-full max-w-lg items-center rounded-2xl border border-border bg-surface p-1.5",
      children: /*#__PURE__*/_jsx("span", {
        className: "h-4 w-40 rounded-full bg-surface-sunken"
      })
    })
  });
  const pos = (_readLocal = readLocal('reader')) === null || _readLocal === void 0 ? void 0 : _readLocal.pos;
  const chap = Number.isInteger(pos === null || pos === void 0 ? void 0 : pos.s) ? SURAHS[pos.s - 1] : null;
  const saved = chap && Number.isInteger(pos.a) && pos.a >= 1 && pos.a <= chap.ayahCount;
  const resume = last && reciters.some(i => i.id === last.id && i.moshaf.id === last.moshaf.id);
  const track = readLocal('last-surah');
  const current = resume && (track === null || track === void 0 ? void 0 : track.id) === last.id && (track === null || track === void 0 ? void 0 : track.moshaf) === last.moshaf.id && Number.isInteger(track.s) ? SURAHS[track.s - 1] : null;
  const chosen = Number(new URLSearchParams(location.search).get('surah'));
  const request = Number.isInteger(chosen) && chosen > 0 && chosen <= 114 ? chosen : 0;
  const cards = suggested(reciters.filter(r => {
    var _r$moshaf$surahIds;
    return !request || ((_r$moshaf$surahIds = r.moshaf.surahIds) === null || _r$moshaf$surahIds === void 0 ? void 0 : _r$moshaf$surahIds.split(',').includes(String(request)));
  }));
  return /*#__PURE__*/_jsxs("div", {
    className: "q-library",
    children: [/*#__PURE__*/_jsx(NetworkStatusIndicator, {}), request ? /*#__PURE__*/_jsx("div", {
      className: "q-resume",
      children: /*#__PURE__*/_jsxs("a", {
        href: "/qoran/",
        children: [/*#__PURE__*/_jsxs("b", {
          children: ["\u0633\u0648\u0631\u0629 ", SURAHS[request - 1].name]
        }), "\u0625\u0644\u063A\u0627\u0621 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0633\u0648\u0631\u0629"]
      })
    }) : (saved || resume) && /*#__PURE__*/_jsxs("div", {
      className: "q-resume",
      children: [saved && /*#__PURE__*/_jsxs("a", {
        href: "/qoran/read/",
        children: [/*#__PURE__*/_jsx("b", {
          children: "\u062A\u0627\u0628\u0639 \u0627\u0644\u0642\u0631\u0627\u0621\u0629"
        }), "\u0633\u0648\u0631\u0629 ", chap.name, " \xB7 \u0627\u0644\u0622\u064A\u0629 ", pos.a.toLocaleString('ar-IQ')]
      }), resume && /*#__PURE__*/_jsxs("a", {
        href: '/qoran' + reciterRouteFor(last) + (current ? '&surah=' + current.id : ''),
        children: [/*#__PURE__*/_jsx("b", {
          children: "\u062A\u0627\u0628\u0639 \u0627\u0644\u0627\u0633\u062A\u0645\u0627\u0639"
        }), last.name, current ? ' · ' + current.name : '']
      })]
    }), !request && /*#__PURE__*/_jsxs("form", {
      className: "q-videos",
      action: "/qoran/videos/",
      method: "get",
      role: "search",
      children: [/*#__PURE__*/_jsx("svg", {
        width: "21",
        height: "21",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.9",
        strokeLinecap: "round",
        "aria-hidden": "true",
        children: /*#__PURE__*/_jsx("path", {
          d: "M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0"
        })
      }), /*#__PURE__*/_jsx("input", {
        type: "search",
        name: "q",
        maxLength: 120,
        "aria-label": "\u0627\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u062F\u064A\u0646\u064A\u0629",
        placeholder: "\u0642\u0631\u0622\u0646\u060C \u0623\u062F\u0639\u064A\u0629\u060C \u0642\u0635\u0627\u0626\u062F \u062D\u0633\u064A\u0646\u064A\u0629\u2026",
        autoComplete: "off"
      }), /*#__PURE__*/_jsx("button", {
        type: "submit",
        children: "\u0628\u062D\u062B \u0627\u0644\u0641\u064A\u062F\u064A\u0648"
      })]
    }), !request && /*#__PURE__*/_jsxs("div", {
      className: "q-shelves",
      children: [/*#__PURE__*/_jsxs("a", {
        href: "/qoran/duas/",
        children: [/*#__PURE__*/_jsx("svg", {
          viewBox: "0 0 24 24",
          width: "21",
          height: "21",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          children: /*#__PURE__*/_jsx("path", {
            d: "M5 4v8l4 3-2-4q-.5-1 .5-1.5T9 10l2 3q1 1 1 4v4H8l-5-6V5q0-2 2-1ZM19 4v8l-4 3 2-4q.5-1-.5-1.5T15 10l-2 3q-1 1-1 4v4h4l5-6V5q0-2-2-1Z"
          })
        }), /*#__PURE__*/_jsx("strong", {
          children: "\u0627\u0644\u0623\u062F\u0639\u064A\u0629"
        }), /*#__PURE__*/_jsx("svg", {
          viewBox: "0 0 24 24",
          width: "21",
          height: "21",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          children: /*#__PURE__*/_jsx("path", {
            d: "m14 6-6 6 6 6"
          })
        })]
      }), /*#__PURE__*/_jsxs("a", {
        href: "/qoran/poems/",
        children: [/*#__PURE__*/_jsx("svg", {
          viewBox: "0 0 24 24",
          width: "21",
          height: "21",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          children: /*#__PURE__*/_jsx("path", {
            d: "M5 22V3m0 1C11 0 13 8 21 3v11c-8 5-10-3-16 1"
          })
        }), /*#__PURE__*/_jsx("strong", {
          children: "\u0627\u0644\u0642\u0635\u0627\u0626\u062F \u0627\u0644\u062D\u0633\u064A\u0646\u064A\u0629"
        }), /*#__PURE__*/_jsx("svg", {
          viewBox: "0 0 24 24",
          width: "21",
          height: "21",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          children: /*#__PURE__*/_jsx("path", {
            d: "m14 6-6 6 6 6"
          })
        })]
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "q-bar",
      children: [/*#__PURE__*/_jsx("h2", {
        children: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u062A\u0644\u0627\u0648\u0627\u062A"
      }), /*#__PURE__*/_jsx("span", {
        className: "q-rule",
        "aria-hidden": "true"
      }), /*#__PURE__*/_jsx(ReciterSelector, {})]
    }), error && /*#__PURE__*/_jsxs("p", {
      className: "q-message",
      role: "alert",
      children: ["\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0642\u0631\u0651\u0627\u0621. ", /*#__PURE__*/_jsx("button", {
        type: "button",
        onClick: () => location.reload(),
        children: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629"
      }), " \xB7 ", /*#__PURE__*/_jsx("a", {
        href: "/qoran/settings/",
        children: "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u0635\u062F\u0631"
      })]
    }), loading && /*#__PURE__*/_jsx("p", {
      className: "q-message",
      role: "status",
      children: "\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062A\u0644\u0627\u0648\u0627\u062A\u2026"
    }), online && cards.length > 0 && /*#__PURE__*/_jsx("div", {
      className: cards.length === 8 ? 'q-grid q-eight' : 'q-grid',
      children: cards.map((r, i) => /*#__PURE__*/_jsxs("a", {
        href: '/qoran' + reciterRouteFor(r) + (request ? '&surah=' + request : ''),
        "aria-label": 'فتح تلاوات ' + r.name + '، ' + r.moshaf.name,
        children: [/*#__PURE__*/_jsx("span", {
          className: "q-listen",
          "aria-hidden": "true",
          children: /*#__PURE__*/_jsx("svg", {
            width: "22",
            height: "22",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "1.7",
            strokeLinejoin: "round",
            strokeLinecap: "round",
            children: /*#__PURE__*/_jsx("path", {
              d: "M3 15v-3a9 9 0 0 1 18 0v3M3 14c0-1 .7-1.5 1.5-1.5H7v8H5a2 2 0 0 1-2-2zM21 14c0-1-.7-1.5-1.5-1.5H17v8h2a2 2 0 0 0 2-2z"
            })
          })
        }), /*#__PURE__*/_jsxs("span", {
          children: [/*#__PURE__*/_jsx("strong", {
            children: r.name
          }), /*#__PURE__*/_jsxs("small", {
            children: [r.moshaf.riwaya ? 'رواية ' + r.moshaf.riwaya : r.moshaf.name, r.moshaf.style === 'mujawwad' ? ' · مجوّد' : r.moshaf.style === 'murattal' ? ' · مرتّل' : r.moshaf.style === 'muallim' ? ' · معلّم' : '']
          })]
        }), soundWave(i)]
      }, r.id + ':' + r.moshaf.id))
    })]
  });
}

},2646:(e,s,l)=>{Promise.resolve().then(l.t.bind(l,2619,23)),Promise.resolve().then(l.bind(l,1541)),Promise.resolve().then(l.bind(l,196))}},e=>{e.O(0,[5479,8087,844,6446,4878,1356,3501,2619,9665,5376,5649,1880,735,4253,4144,8441,1255,7358],()=>e(e.s=2646)),_N_E=e.O()}]);