/*
 * Base de los bocetos de Hoy (docs/ux/revision-3.md, "Hoy: el encabezado,
 * rediseño", UX-79 en adelante). Sin dependencias: cada HTML de esta
 * carpeta carga este archivo y se abre directo en el navegador.
 * Los colores son los tokens de src/index.css, más la familia
 * glucose-level-* que propone UX-80.
 */
const B = {}

B.css = `
:root{color-scheme:light;
--paper:#faf6ef;--surface:#ffffff;--sunken:#f1ebe0;--ink:#221b1f;--ink-soft:#5f555a;--line:#e4dccf;--line-strong:#857a80;
--accent:#5b2a6e;--accent-soft:#efe4f2;--success:#1e6b3c;--success-soft:#e5f3e8;
--glucose-line:#5b2a6e;--glucose-range:#ddefeb;--glucose-range-line:#2e7d73;--glucose-low:#d32f2f;
--glucose-level-in:#d7ece6;--glucose-level-out:#fbe3a6;--glucose-level-very-high:#f8c79a;--glucose-level-low:#c62f2a;--on-glucose-level-low:#ffffff;
--status:#000;--shadow-1:0 1px 2px rgb(34 27 31 / .06);--shadow-2:0 8px 24px rgb(34 27 31 / .16);
--font-display:ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif}
.dark{color-scheme:dark;
--paper:#171216;--surface:#221b21;--sunken:#120e11;--ink:#f4ede4;--ink-soft:#b9adb3;--line:#3a3037;--line-strong:#8c8087;
--accent:#d9a8e8;--accent-soft:#3a2542;--success:#9eddb0;--success-soft:#12301c;
--glucose-line:#d9a8e8;--glucose-range:#18332f;--glucose-range-line:#6cc3b4;--glucose-low:#ff6b6b;
--glucose-level-in:#183a34;--glucose-level-out:#4a3500;--glucose-level-very-high:#5a2a10;--glucose-level-low:#c62f2a;
--status:#fff;--shadow-1:0 1px 2px rgb(0 0 0 / .3);--shadow-2:0 8px 24px rgb(0 0 0 / .5)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#d8d2c8;color:#221b1f;padding:32px}
.intro{max-width:880px;margin:0 0 32px;line-height:1.5;font-size:16px}
.intro h1{font-size:24px;margin-bottom:8px}
.intro p+p{margin-top:8px}
.frames{display:flex;flex-wrap:wrap;gap:48px 40px;align-items:flex-start}
figure{display:flex;flex-direction:column;gap:16px;width:402px}
figcaption{font-size:15px;line-height:1.4;padding:0 8px}
figcaption b{display:block;font-size:16px}
.phone{position:relative;width:402px;height:874px;overflow:hidden;border-radius:56px;background:var(--paper);color:var(--ink);
  box-shadow:0 0 0 10px #1b1b1b,0 24px 60px rgb(0 0 0 / .35);display:flex;flex-direction:column;font-size:17px}
.statusbar{position:absolute;top:0;left:0;right:0;height:54px;display:flex;align-items:center;justify-content:space-between;
  padding:0 30px 0 50px;color:var(--status);font:600 17px/1 system-ui,-apple-system,sans-serif;z-index:20;pointer-events:none}
.island{position:absolute;left:50%;top:11px;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000}
.sb-right{display:flex;gap:6px;align-items:center}
.tabbar{flex:none;height:98px;border-top:1px solid var(--line);background:var(--paper);display:grid;grid-template-columns:repeat(4,1fr);
  padding-top:6px;position:relative;z-index:10}
.tab{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--ink-soft);font-weight:500}
.tab .pill{width:56px;height:32px;border-radius:16px;display:flex;align-items:center;justify-content:center}
.tab.on{color:var(--ink);font-weight:600}.tab.on .pill{background:var(--accent-soft);color:var(--accent)}
.home{position:absolute;bottom:8px;left:50%;width:134px;margin-left:-67px;height:5px;border-radius:3px;background:var(--ink)}
.num{font-family:var(--font-display);font-weight:700;font-variant-numeric:tabular-nums;line-height:1;letter-spacing:-.02em}
.ib{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:22px;flex:none}
.saved{position:absolute;left:16px;right:16px;bottom:110px;z-index:15;display:grid;grid-template-columns:24px 1fr 44px;column-gap:8px;
  padding:12px 4px 12px 16px;border-radius:16px;background:var(--success-soft);color:var(--success);box-shadow:var(--shadow-2);
  border:1px solid color-mix(in srgb,var(--success) 25%,transparent);font-size:15px;line-height:20px}
.saved .x{margin-top:-10px}
.saved strong{font-family:var(--font-display);font-variant-numeric:tabular-nums}
.empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:0 32px}
.empty p:first-child{font-size:17px;color:var(--ink)}
.empty p+p{font-size:15px;color:var(--ink-soft)}
.skel{background:var(--line);border-radius:12px;animation:pulse 1.4s ease-in-out infinite}
@keyframes pulse{50%{opacity:.5}}
`
document.head.insertAdjacentHTML('beforeend', `<style>${B.css}</style>`)

// Íconos de lucide (los de la app), dibujados con el color del texto.
B.ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  apple: '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  steady: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  rising: '<path d="M7 7h10v10M7 17 17 7"/>',
  rising_fast: '<path d="m5 12 7-7 7 7M12 19V5"/>',
  falling: '<path d="m7 7 10 10M17 7v10H7"/>',
  falling_fast: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
}
B.icon = (name, size = 24, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${B.ICONS[name]}</svg>`

B.statusBar = () =>
  `<div class="statusbar"><span>16:13</span><span class="island"></span><span class="sb-right">` +
  `<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>` +
  `<span style="font-size:15px">5G</span>` +
  `<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="4" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="14" height="9" rx="2.5" fill="currentColor"/><rect x="25" y="4.5" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4"/></svg>` +
  `</span></div>`

B.tabBar = () =>
  `<nav class="tabbar">` +
  [
    ['sun', 'Hoy', true],
    ['utensils', 'Comida'],
    ['history', 'Historial'],
    ['apple', 'Alimentos'],
  ]
    .map(([i, l, on]) => `<div class="tab ${on ? 'on' : ''}"><span class="pill">${B.icon(i)}</span>${l}</div>`)
    .join('') +
  `<span class="home"></span></nav>`

// Una curva de 24 h (97 puntos, uno cada 15 min) que pasa por los valores
// dados, con interpolación suave.
B.series = (keys, n = 97) => {
  const out = []
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (keys.length - 1)
    const k = Math.floor(t)
    const f = t - k
    const a = keys[k]
    const b = keys[Math.min(k + 1, keys.length - 1)]
    out.push(a + (b - a) * ((1 - Math.cos(f * Math.PI)) / 2))
  }
  return out
}
B.base = [185, 150, 212, 160, 150, 240, 303, 250, 190, 130, 100, 160, 178, 150, 120, 95, 135, 110, 150]
B.vals = (pre, end) => B.series([...B.base, pre, end])

B.states = {
  in: { v: 124, trend: 'steady', vals: B.vals(150, 124) },
  high: { v: 212, trend: 'rising', vals: B.vals(165, 212) },
  veryHigh: { v: 284, trend: 'rising_fast', vals: B.vals(190, 284) },
  low: { v: 62, trend: 'falling', vals: B.vals(92, 62) },
  stale: { v: 143, trend: null, vals: B.vals(150, 143) },
}

// UX-80: el nivel de una lectura. Menos de 70, baja; de 70 a 79 y de 171 a
// 250, fuera de la franja; más de 250, muy alta; de 80 a 170, en la franja.
B.level = (v) => (v < 70 ? 'low' : v > 250 ? 'very-high' : v < 80 || v > 170 ? 'out' : 'in')

let clipN = 0
// El gráfico de 24 h, como GlucoseChart.tsx: franja de 80 a 170, rejilla
// de 50 en 50, horas de 6 en 6, carril de comidas arriba y la línea roja
// debajo de 70.
B.chart = (vals, o = {}) => {
  const w = o.w ?? 402
  const h = o.h ?? 480
  const padL = 48
  const padR = 16
  const padT = o.meals === false ? 16 : 44
  const padB = 28
  const yMin = 40
  const yMax = 350
  const iw = w - padL - padR
  const ih = h - padT - padB
  const X = (i) => padL + (iw * i) / (vals.length - 1)
  const Y = (v) => padT + ih * (1 - (v - yMin) / (yMax - yMin))
  const grid = o.grid ?? 'var(--line)'
  const lab = o.label ?? 'var(--ink-soft)'
  const band = o.band ?? 'var(--glucose-range)'
  const edge = o.edge ?? 'var(--glucose-range-line)'
  const line = o.line ?? 'var(--glucose-line)'
  const low = o.low ?? 'var(--glucose-low)'
  const id = 'lo' + ++clipN
  let s = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block" aria-hidden="true" font-family="system-ui,-apple-system,sans-serif">`
  s += `<rect x="${padL}" y="${Y(170)}" width="${iw}" height="${Y(80) - Y(170)}" fill="${band}"/>`
  for (let v = 100; v <= yMax; v += 50)
    s += `<line x1="${padL}" x2="${w - padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="${grid}"/><text x="${padL - 10}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="${lab}">${v}</text>`
  for (const v of [80, 170])
    s += `<line x1="${padL}" x2="${w - padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="${edge}" stroke-width="1.5"/><text x="${padL - 10}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="${lab}" opacity=".8">${v}</text>`
  for (const [t, hh] of [['18 h', 1.78], ['00 h', 7.78], ['06 h', 13.78], ['12 h', 19.78]]) {
    const x = padL + (iw * hh) / 24
    s += `<line x1="${x}" x2="${x}" y1="${padT}" y2="${h - padB}" stroke="${grid}"/><text x="${x}" y="${h - 8}" text-anchor="middle" font-size="11" fill="${lab}">${t}</text>`
  }
  s += `<text x="${w - padR}" y="${h - 8}" text-anchor="end" font-size="11" fill="${lab}">16:13</text>`
  s += `<line x1="${padL}" x2="${w - padR}" y1="${h - padB}" y2="${h - padB}" stroke="${o.axis ?? 'var(--line-strong)'}"/>`
  if (o.meals !== false)
    for (const [hh, u] of [[1.5, 4], [7.6, 8], [21.2, 5]]) {
      const x = padL + (iw * hh) / 24
      s += `<line x1="${x}" x2="${x}" y1="${padT - 12}" y2="${h - padB}" stroke="${line}" stroke-dasharray="2 3" opacity=".6"/>`
      s += `<circle cx="${x}" cy="${padT - 24}" r="12" fill="${o.markFill ?? 'var(--accent-soft)'}" stroke="${line}" stroke-width="1.5"/>`
      s += `<text x="${x}" y="${padT - 20}" text-anchor="middle" font-size="11" font-weight="600" fill="${o.markText ?? 'var(--accent)'}">${u}</text>`
    }
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')
  s += `<clipPath id="${id}"><rect x="0" y="${Y(70)}" width="${w}" height="${h}"/></clipPath>`
  s += `<path d="${d}" fill="none" stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
  s += `<path d="${d}" fill="none" stroke="${low}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#${id})"/>`
  const lv = vals[vals.length - 1]
  s += `<circle cx="${X(vals.length - 1)}" cy="${Y(lv)}" r="6" fill="${lv < 70 ? low : line}" stroke="${o.ring ?? 'var(--surface)'}" stroke-width="2"/>`
  return s + '</svg>'
}

B.savedNotice = () =>
  `<div class="saved" role="status"><span style="padding-top:-2px">${B.icon('check', 20)}</span>` +
  `<div><p style="font-weight:600;font-size:17px;line-height:24px">Listo, guardada.</p>` +
  `<p>Te aplicaste <strong>8,55 unidades</strong></p><p class="num" style="font-weight:400;letter-spacing:0">128,3 g de HC</p></div>` +
  `<span class="ib x">${B.icon('x', 20)}</span></div>`

B.frame = (inner, caption, dark = false) =>
  `<figure><div class="phone ${dark ? 'dark' : ''}">${B.statusBar()}${inner}${B.tabBar()}</div><figcaption>${caption}</figcaption></figure>`
