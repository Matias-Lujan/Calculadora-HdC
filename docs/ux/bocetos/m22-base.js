/*
 * Base de los bocetos del ejercicio en el gráfico (docs/ux/revision-6.md,
 * UX-138 en adelante). Sin dependencias: cada HTML m22-*.html carga este
 * archivo y se abre directo en el navegador. Los colores son los tokens de
 * src/index.css (concepto D, azul tinta), más la familia activity-* que
 * propone UX-138. Datos inventados.
 */
const M = {}

M.css = `
:root{color-scheme:light;
--paper:#f5f4f1;--surface:#ffffff;--sunken:#eae9e5;--ink:#161a20;--ink-soft:#535862;--line:#e2e1dc;--line-strong:#82868e;--line-raised:#e2e1dc;
--accent:#1d3d6e;--accent-soft:#e7edf6;--on-accent:#ffffff;
--glucose-line:#1d3d6e;--glucose-range:#ddefeb;--glucose-range-line:#2e7d73;--glucose-low:#d32f2f;--glucose-level-in:#d7ece6;
--activity:#5e4a8c;--activity-soft:#ebe7f2;
--status:#000;--shadow-2:0 8px 24px rgb(12 18 28 / .16)}
.dark{color-scheme:dark;
--paper:#101317;--surface:#1a1e24;--sunken:#0b0d10;--ink:#eef1f5;--ink-soft:#aab1bb;--line:#2f343b;--line-strong:#858c96;--line-raised:#646b75;
--accent:#9dbbeb;--accent-soft:#1e2c42;--on-accent:#0f1a2b;
--glucose-line:#9dbbeb;--glucose-range:#18332f;--glucose-range-line:#6cc3b4;--glucose-low:#ff6b6b;--glucose-level-in:#183a34;
--activity:#b7a8de;--activity-soft:#2a2638;
--status:#fff;--shadow-2:0 8px 24px rgb(0 0 0 / .5)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#d9d8d3;color:#161a20;padding:32px}
.intro{max-width:900px;margin:0 0 32px;line-height:1.5;font-size:16px}
.intro h1{font-size:24px;margin-bottom:8px}
.intro p+p{margin-top:8px}
.intro a{color:#1d3d6e}
.frames{display:flex;flex-wrap:wrap;gap:48px 40px;align-items:flex-start}
figure{display:flex;flex-direction:column;gap:16px;width:393px}
figcaption{font-size:15px;line-height:1.4;padding:0 8px}
figcaption b{display:block;font-size:16px;margin-bottom:2px}
.phone{position:relative;width:393px;height:852px;overflow:hidden;border-radius:54px;background:var(--paper);color:var(--ink);
  box-shadow:0 0 0 10px #1b1b1b,0 24px 60px rgb(0 0 0 / .35);display:flex;flex-direction:column;font-size:17px}
.statusbar{position:absolute;top:0;left:0;right:0;height:54px;display:flex;align-items:center;justify-content:space-between;
  padding:0 30px 0 48px;color:var(--status);font:600 17px/1 system-ui,-apple-system,sans-serif;z-index:20}
.island{position:absolute;left:50%;top:11px;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000}
.band{background:var(--glucose-level-in);padding:70px 16px 16px;flex:none}
.now{display:flex;align-items:flex-start;justify-content:space-between}
.big{display:flex;align-items:flex-start;gap:8px}
.big .n{font-size:72px;font-weight:600;line-height:.9;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.big .u{display:flex;flex-direction:column;justify-content:space-between;height:62px;font-size:13px;font-weight:600}
.big .u span:first-child{font-size:28px;line-height:1}
.side{display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;height:66px;color:var(--ink-soft);font-size:15px}
.seg{display:grid;grid-template-columns:repeat(4,1fr);margin-top:16px;gap:4px}
.seg span{height:44px;display:flex;align-items:center;justify-content:center;border-radius:10px;font-weight:600;font-size:17px;color:var(--ink-soft)}
.seg span.on{background:var(--accent);color:var(--on-accent)}
.panel{position:relative;background:var(--surface);flex:1;min-height:0}
.panel svg{display:block}
.cta{flex:none;padding:12px 16px;background:var(--paper)}
.cta div{height:52px;border-radius:12px;background:var(--accent);color:var(--on-accent);display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:18px}
.tabbar{flex:none;height:83px;border-top:1px solid var(--line);background:var(--paper);display:grid;grid-template-columns:repeat(3,1fr);padding-top:8px}
.tab{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--ink-soft)}
.tab.on{color:var(--accent);font-weight:600}
.bubble{position:absolute;width:212px;background:var(--surface);border:1px solid var(--line-raised);border-radius:12px;box-shadow:var(--shadow-2);
  padding:10px 12px;font-size:15px;line-height:20px;z-index:5}
.bubble .t{display:flex;align-items:center;gap:6px;font-weight:600;font-size:17px;line-height:22px}
.bubble .t svg{color:var(--activity)}
.bubble .s{color:var(--ink-soft)}
.bubble .row+.row{border-top:1px solid var(--line);margin-top:8px;padding-top:8px}
.readout{position:absolute;top:0;height:32px;display:flex;align-items:baseline;gap:4px;white-space:nowrap;transform:translateX(-50%);padding-top:4px}
.readout .v{font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}
.readout .u{font-size:13px;color:var(--ink-soft)}
.readout .x{display:inline-flex;align-items:center;gap:4px;font-size:15px;font-weight:600}
.readout .x svg{color:var(--activity);align-self:center}
/* Detalle de la comida */
.detail{flex:1;overflow:hidden;padding:62px 16px 0}
.back{color:var(--accent);font-size:17px;display:flex;align-items:center;gap:4px;height:44px}
.detail h1{font-size:28px;font-weight:600;margin:4px 0 16px}
.dose{background:#14233a;color:#fff8ec;border-radius:14px;padding:16px;margin-bottom:24px}
.dose .a{font-size:20px;font-weight:600}.dose .b{margin-top:8px;font-size:17px}.dose .b b{font-size:24px}
.h2{display:flex;align-items:center;gap:8px;font-size:20px;font-weight:600;margin-bottom:12px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:8px 0 16px;position:relative}
.sum{padding:8px 16px 0;font-size:15px;line-height:24px}
.sum .r{display:flex;align-items:center;gap:6px;margin-left:-14px}
.sum .r i{width:8px;height:8px;border-radius:4px;flex:none}
.sum .p{padding-left:0}
`
document.head.insertAdjacentHTML('beforeend', `<style>${M.css}</style>`)

// Íconos de lucide (los de la app), en el color del texto que los rodea.
const ICON = {
  shoe: '<path d="m15 10.42 4.8-5.07"/><path d="M19 18h3"/><path d="M9.5 22 21.414 9.415A2 2 0 0 0 21.2 6.4l-5.61-4.208A1 1 0 0 0 14 3v2a2 2 0 0 1-1.394 1.906L8.677 8.053A1 1 0 0 0 8 9c-.155 6.393-2.082 9-4 9a2 2 0 0 0 0 4h14"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  gear: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  apple: '<path d="M12 6.528V3a1 1 0 0 1 1-1h0"/><path d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
}
const icon = (name, size = 16, sw = 1.75) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`
// Dentro de un SVG: el ícono centrado en (cx, cy).
const svgIcon = (name, cx, cy, size, color, sw = 2) =>
  `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="${(sw * 24) / size}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</g>`

// ---- Datos inventados (minutos desde las 00:00 de hoy; ayer, negativos) ----
const NOW = 21 * 60 + 40
M.day = {
  anchors: [
    [-150, 150], [-130, 152], [-105, 174], [-80, 168], [-40, 150], [30, 138], [120, 128], [240, 118], [360, 112],
    [420, 110], [445, 96], [470, 92], [480, 104], [540, 172], [600, 192], [660, 152], [720, 126], [780, 118],
    [840, 186], [900, 201], [960, 160], [1020, 140], [1060, 168], [1090, 164], [1110, 128], [1132, 94],
    [1150, 76], [1172, 63], [1192, 69], [1215, 88], [1245, 104], [1275, 148], [1300, 166],
  ],
  meals: [480, 780, 1020, 1245],
  workouts: [
    { start: -130, end: -80, name: 'Fuerza', time: '21:50 a 22:40', min: 50, kcal: 220 },
    { start: 430, end: 460, name: 'Caminar', time: '07:10 a 07:40', min: 30, kcal: 140, km: '2,4' },
    { start: 1090, end: 1132, name: 'Correr', time: '18:10 a 18:52', min: 42, kcal: 380, km: '5,2' },
  ],
}
// La comida de anoche del detalle (como la captura 54): cena 21:00,
// caminata de 22:30 a 23:15 y la baja después de las 00.
M.detail = {
  anchors: [
    [1200, 118], [1230, 114], [1260, 116], [1290, 150], [1335, 192], [1350, 194], [1365, 186], [1395, 150],
    [1410, 132], [1440, 118], [1470, 110], [1490, 80], [1500, 62], [1510, 54], [1525, 60], [1540, 96], [1560, 110], [1590, 112],
  ],
  meals: [1260, 1320],
  workouts: [{ start: 1350, end: 1395, name: 'Caminar', time: '22:30 a 23:15', min: 45, kcal: 190, km: '3,6' }],
}

function glucoseAt(anchors, t) {
  for (let i = 0; i < anchors.length - 1; i++) {
    const [t0, v0] = anchors[i]
    const [t1, v1] = anchors[i + 1]
    if (t >= t0 && t <= t1) {
      const k = (1 - Math.cos(((t - t0) / (t1 - t0)) * Math.PI)) / 2
      return v0 + (v1 - v0) * k
    }
  }
  return anchors[anchors.length - 1][1]
}

const pad = (n) => String(n).padStart(2, '0')
const hhmm = (t) => {
  const m = ((t % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

let uid = 0

/**
 * El gráfico. concept: 'actual' | 'A' | 'B' | 'C'. Devuelve el HTML del
 * panel (SVG más lo que flota encima: el globo y la lectura marcada).
 */
M.chart = function ({ W = 393, H, from, to, data, concept, pick, bubble, hourStep, labelStep, nowLabel = true, compact = false }) {
  const id = `c${uid++}`
  const LANE = 32
  const LEFT = 58
  const RIGHT = 16
  const TOP = 12
  const floorH = concept === 'B' ? 12 : 0 // la cinta, debajo del piso
  const storeyH = concept === 'C' ? 52 : 0 // el segundo piso
  const BOTTOM = 26 + floorH
  const plotTop = LANE + TOP
  const plotBottom = H - BOTTOM - storeyH
  const pw = W - LEFT - RIGHT
  const x = (t) => LEFT + ((t - from) / (to - from)) * pw
  const y = (v) => plotBottom - ((Math.max(40, v) - 40) / 260) * (plotBottom - plotTop)
  const css = (v) => `var(--${v})`
  let s = ''

  // Guías y números del eje.
  for (const v of [100, 150, 200, 250, 300]) {
    s += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(v)}" y2="${y(v)}" stroke="${css('line')}" stroke-width="1"/>`
    if (Math.abs(y(v) - y(170)) >= 24 && Math.abs(y(v) - y(80)) >= 24)
      s += `<text x="16" y="${y(v) + 4.5}" font-size="13" fill="${css('ink-soft')}">${v}</text>`
  }
  // La franja de 80 a 170.
  s += `<rect x="${LEFT}" y="${y(170)}" width="${pw}" height="${y(80) - y(170)}" fill="${css('glucose-range')}" opacity=".7"/>`

  // B: el telón detrás de la curva, del alto de todo el dibujo.
  const ws = data.workouts
    .filter((w) => w.end > from && w.start < to)
    .map((w) => ({ ...w, x1: x(Math.max(w.start, from)), x2: x(Math.min(w.end, to)) }))
  if (concept === 'B')
    for (const w of ws)
      s += `<rect x="${w.x1}" y="${plotTop - 4}" width="${Math.max(w.x2 - w.x1, 3)}" height="${plotBottom - plotTop + 4}" fill="${css('activity-soft')}" opacity=".9"/>`

  s += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(170)}" y2="${y(170)}" stroke="${css('glucose-range-line')}" stroke-width="1.5"/>`
  s += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(80)}" y2="${y(80)}" stroke="${css('glucose-range-line')}" stroke-width="1.5"/>`
  s += `<text x="16" y="${y(170) + 4}" font-size="11" fill="${css('ink-soft')}" opacity=".7">170</text>`
  s += `<text x="16" y="${y(80) + 4}" font-size="11" fill="${css('ink-soft')}" opacity=".7">80</text>`
  if (!pick) s += `<text x="16" y="${LANE - 9}" font-size="13" fill="${css('ink-soft')}">mg/dL</text>`

  // Horas: líneas y rótulos.
  const hoursY = H - 8
  const lineBottom = concept === 'C' ? plotBottom + storeyH : plotBottom
  const firstHour = Math.ceil(from / hourStep) * hourStep
  for (let t = firstHour; t < to; t += hourStep) {
    const xx = x(t)
    s += `<line x1="${xx}" x2="${xx}" y1="${plotTop - 4}" y2="${lineBottom}" stroke="${css('line')}" stroke-width="1"/>`
    const showLabel = ((t % labelStep) + labelStep) % labelStep === 0
    if (!pick && showLabel && x(to) - xx > 44 && xx - LEFT > 4)
      s += `<text x="${xx}" y="${hoursY}" font-size="13" text-anchor="middle" fill="${css('ink-soft')}">${pad(Math.floor((((t % 1440) + 1440) % 1440) / 60))} h</text>`
  }
  if (!pick && nowLabel) s += `<text x="${x(to)}" y="${hoursY}" font-size="13" text-anchor="end" fill="${css('ink-soft')}">${hhmm(to)}</text>`
  s += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${plotBottom}" y2="${plotBottom}" stroke="${css('line-strong')}" stroke-width="1"/>`

  // Líneas de las comidas.
  const meals = data.meals.filter((t) => t >= from && t <= to)
  for (const t of meals)
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="${LANE}" y2="${plotBottom}" stroke="${css('line-strong')}" stroke-opacity=".6" stroke-width="1" stroke-dasharray="3 3"/>`

  // La curva (roja debajo de 70).
  let d = ''
  for (let t = Math.max(from, data.anchors[0][0]); t <= Math.min(to, data.anchors.at(-1)[0]); t += 5)
    d += `${d ? 'L' : 'M'}${x(t).toFixed(1)} ${y(glucoseAt(data.anchors, t)).toFixed(1)}`
  s += `<clipPath id="${id}hi"><rect x="0" y="0" width="${W}" height="${y(70)}"/></clipPath>`
  s += `<clipPath id="${id}lo"><rect x="0" y="${y(70)}" width="${W}" height="${H}"/></clipPath>`
  s += `<path d="${d}" fill="none" stroke="${css('glucose-line')}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#${id}hi)"/>`
  s += `<path d="${d}" fill="none" stroke="${css('glucose-low')}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#${id}lo)"/>`
  const lastT = Math.min(to, data.anchors.at(-1)[0])
  const lastV = glucoseAt(data.anchors, lastT)
  s += `<circle cx="${x(lastT)}" cy="${y(lastV)}" r="5" fill="${css('glucose-line')}" stroke="${css('surface')}" stroke-width="2"/>`

  // B: la cinta del ejercicio, debajo del piso, y su zapatilla en la
  // columna del eje.
  if (concept === 'B' && ws.length) {
    for (const w of ws) {
      const width = Math.max(w.x2 - w.x1, 6)
      const cx = (w.x1 + w.x2) / 2
      s += `<rect x="${cx - width / 2}" y="${plotBottom + 4}" width="${width}" height="6" rx="3" fill="${css('activity')}"/>`
    }
    s += svgIcon('shoe', 22, plotBottom + 7, 14, css('activity'), 1.75)
  }

  // C: el segundo piso, con un bloque por ejercicio (alto: qué tan fuerte).
  if (concept === 'C' && ws.length) {
    const base = plotBottom + storeyH - 6
    s += `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${base}" y2="${base}" stroke="${css('line')}" stroke-width="1"/>`
    s += svgIcon('shoe', 22, base - 12, 16, css('activity'), 1.75)
    for (const w of ws) {
      const perMin = w.kcal / w.min
      const h = Math.min(30, 8 + perMin * 2.4)
      const width = Math.max(w.x2 - w.x1, 6)
      s += `<rect x="${w.x1}" y="${base - h}" width="${width}" height="${h}" rx="3" fill="${css('activity')}"/>`
      if (!compact) {
        const label = `${w.name} · ${w.min} min`
        const right = w.x1 + width + 6
        const fits = right + label.length * 6.6 < W - RIGHT
        s += `<text x="${fits ? right : w.x1 - 6}" y="${base - h + 10}" font-size="12" font-weight="600" text-anchor="${fits ? 'start' : 'end'}" fill="${css('ink')}">${label}</text>`
      }
    }
  }

  // La lectura marcada (al arrastrar).
  let over = ''
  let hideFrom = -1
  let hideTo = -1
  if (pick) {
    const v = Math.round(glucoseAt(data.anchors, pick))
    s += `<line x1="${x(pick)}" x2="${x(pick)}" y1="${LANE}" y2="${plotBottom}" stroke="${css('ink')}" stroke-width="1"/>`
    s += `<circle cx="${x(pick)}" cy="${y(v)}" r="6" fill="${v < 70 ? css('glucose-low') : css('glucose-line')}" stroke="${css('surface')}" stroke-width="2"/>`
    s += `<text x="${x(pick)}" y="${hoursY}" font-size="13" font-weight="600" text-anchor="middle" fill="${css('ink')}">${hhmm(pick)}</text>`
    const during = ws.find((w) => pick >= w.start && pick <= w.end)
    const halfW = during ? 105 : 50
    const cx = Math.min(Math.max(x(pick), halfW + 8), W - halfW - 8)
    hideFrom = cx - halfW - 4
    hideTo = cx + halfW + 4
    over += `<div class="readout" style="left:${cx}px"><span class="v">${v}</span><span class="u">mg/dL</span>${
      during ? `<span class="u">·</span><span class="x">${icon('shoe', 16)}${during.name}</span>` : ''
    }</div>`
  }

  // El carril de arriba: comidas (y, en A, el ejercicio).
  let lane = ''
  if (concept === 'A')
    for (const w of ws) {
      const width = Math.max(w.x2 - w.x1, 28)
      const left = Math.min(w.x1, W - RIGHT - width)
      lane += `<rect x="${left}" y="2" width="${width}" height="28" rx="14" fill="${css('activity-soft')}" stroke="${css('activity')}" stroke-width="1.5"/>`
      lane += svgIcon('shoe', width < 44 ? left + width / 2 : left + 16, 16, 16, css('activity'), 2)
      if (width > 96) lane += `<text x="${left + 30}" y="20.5" font-size="13" font-weight="600" fill="${css('activity')}">${w.name}</text>`
    }
  for (const t of meals) {
    if (x(t) > hideFrom && x(t) < hideTo) continue
    lane += `<circle cx="${x(t)}" cy="16" r="14" fill="${css('accent-soft')}" stroke="${css('accent')}" stroke-width="1.5"/>`
    lane += svgIcon('utensils', x(t), 16, 16, css('accent'), 2)
  }
  s += lane

  // El globo de un ejercicio.
  if (bubble !== undefined) {
    const w = ws.find((item) => item.name === bubble)
    const cx = (w.x1 + w.x2) / 2
    const left = Math.min(Math.max(cx - 106, 8), W - 220)
    // Encima del gráfico, sin tapar la cinta (B) o debajo del carril (A).
    const pos = concept === 'A' ? `top:${LANE + 6}px` : `top:${plotBottom - 112}px`
    over += `<div class="bubble" style="left:${left}px;${pos}"><div class="row"><div class="t">${icon('shoe', 18)}${w.name}</div>
      <div>De ${w.time} · ${w.min} min</div><div class="s">${w.kcal} calorías${w.km ? ` · ${w.km} km` : ''}</div></div></div>`
  }

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui,-apple-system,'Segoe UI',sans-serif">${s}</svg>${over}`
}

const PERIODS = {
  '6 h': { from: NOW - 360, hourStep: 60, labelStep: 60 },
  '12 h': { from: NOW - 720, hourStep: 180, labelStep: 180 },
  '24 h': { from: NOW - 1440, hourStep: 360, labelStep: 360 },
}

/** Un iPhone con Hoy. */
M.hoy = function ({ concept, period = "6 h", dark = false, pick, bubble, title, text, vars = "" }) {
  const p = PERIODS[period]
  const chart = M.chart({ H: 457, from: p.from, to: NOW, data: M.day, concept, pick, bubble, hourStep: p.hourStep, labelStep: p.labelStep })
  return `<figure><div class="phone ${dark ? "dark" : ""}" style="${vars}">
    <div class="statusbar"><span>21:40</span><span class="island"></span><span></span></div>
    <div class="band"><div class="now"><div class="big"><span class="n">135</span><span class="u"><span>→</span><span>mg/dL</span></span></div>
      <div class="side">${icon('gear', 24)}<span>hace 3 min</span></div></div>
      <div class="seg">${['6 h', '12 h', '24 h', 'Día'].map((x) => `<span class="${x === period ? 'on' : ''}">${x}</span>`).join('')}</div></div>
    <div class="panel">${chart}</div>
    <div class="cta"><div>${icon('pencil', 20, 2)}Anotar</div></div>
    <div class="tabbar"><div class="tab on">${icon('sun', 24)}Hoy</div><div class="tab">${icon('history', 24)}Historial</div><div class="tab">${icon('apple', 24)}Alimentos</div></div>
  </div><figcaption><b>${title}</b>${text}</figcaption></figure>`
}

/** Un iPhone con el detalle de la comida de anoche y su gráfico. */
M.detalle = function ({ concept, title, text }) {
  const chart = M.chart({ W: 359, H: 300, from: 1200, to: 1590, data: M.detail, concept, hourStep: 60, labelStep: 60, nowLabel: false })
  const exRow =
    concept === 'actual'
      ? ''
      : `<div class="r"><i style="background:var(--activity)"></i><span>Ejercicio: <b>Caminar</b> de 22:30 a 23:15</span></div>`
  return `<figure><div class="phone">
    <div class="statusbar"><span>21:40</span><span class="island"></span><span></span></div>
    <div class="detail"><div class="back">${icon('chevL', 20, 2)}Historial</div><h1>Ayer, 21:00</h1>
      <div class="dose"><div class="a">128,3 g de HC</div><div class="b">La cuenta daba <b>8,55</b> unidades</div></div>
      <div class="h2">Glucosa antes y después <span style="color:var(--ink-soft)">${icon('info', 18)}</span></div>
      <div class="card"><div style="position:relative">${chart}</div>
        <div class="sum"><div>Al comer: <b>116</b> mg/dL</div><div>Más alta: <b>194</b> mg/dL a las 22:30</div>
        <div class="r"><i style="background:var(--glucose-low)"></i><span>Más baja: <b>54</b> mg/dL a las 01:10</span></div>${exRow}</div></div>
    </div>
    <div class="tabbar"><div class="tab">${icon('sun', 24)}Hoy</div><div class="tab on">${icon('history', 24)}Historial</div><div class="tab">${icon('apple', 24)}Alimentos</div></div>
  </div><figcaption><b>${title}</b>${text}</figcaption></figure>`
}

M.page = function ({ h1, intro, frames }) {
  document.body.innerHTML = `<div class="intro"><h1>${h1}</h1>${intro}</div><div class="frames">${frames.join('')}</div>`
}
