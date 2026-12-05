// Base de los bocetos de identidad (revision-5.md): arma Hoy, la hoja
// Anotar y las piezas sueltas con las variables de cada concepto.
// Uso: window.IDENT = { name, sub, icon, iconText, arrowW }; luego este script.
;(function () {
  const P = {
    gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    apple: '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    syringe: '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  }
  const I = window.IDENT
  const sw = I.stroke || 2
  const ic = (n, w) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`

  // ---- gráfico: 361 x 250, de 40 a 300 mg/dL ----
  const W = 361, H = 250, L = 40, R = 6
  const y = (v) => 8 + ((300 - v) * 214) / 260
  const vals = [170, 182, 160, 120, 82, 74, 92, 108, 96, 120, 175, 197, 185, 178, 190, 150, 95, null, 110, 86, 98, 150, 188, 176, 168, 186, 172, 135]
  const step = (W - L - R) / (vals.length - 1)
  const pts = vals.map((v, i) => (v === null ? null : [L + i * step, y(v)]))
  function path(seg) {
    let d = `M${seg[0][0].toFixed(1)},${seg[0][1].toFixed(1)}`
    for (let i = 0; i < seg.length - 1; i++) {
      const p0 = seg[i - 1] || seg[i], p1 = seg[i], p2 = seg[i + 1], p3 = seg[i + 2] || p2
      const t = I.tension ?? 6
      d += ` C${(p1[0] + (p2[0] - p0[0]) / t).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / t).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / t).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / t).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
    }
    return d
  }
  const segs = [[]]
  pts.forEach((p) => (p === null ? segs.push([]) : segs[segs.length - 1].push(p)))
  const curve = segs.filter((s) => s.length > 1).map((s) => `<path d="${path(s)}" fill="none" stroke="var(--glucose-line)" stroke-width="var(--curve)" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const last = pts[pts.length - 1]
  const grid = [300, 250, 200]
    .map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text class="axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`)
    .join('')
  const band = `<rect x="${L}" y="${y(170)}" width="${W - L - R}" height="${y(80) - y(170)}" fill="var(--range)"/>
    <line x1="${L}" x2="${W - R}" y1="${y(170)}" y2="${y(170)}" stroke="var(--range-line)" stroke-width="1.5"/>
    <line x1="${L}" x2="${W - R}" y1="${y(80)}" y2="${y(80)}" stroke="var(--range-line)" stroke-width="1.5"/>
    <text class="axis" x="${L - 8}" y="${y(170) + 4}" text-anchor="end">170</text>
    <text class="axis" x="${L - 8}" y="${y(80) + 4}" text-anchor="end">80</text>`
  const xs = [['06 h', 0.2], ['12 h', 0.45], ['18 h', 0.7], ['13:10', 1]]
    .map(([t, f]) => `<text class="axis" x="${L + f * (W - L - R)}" y="${H - 4}" text-anchor="${f === 1 ? 'end' : 'middle'}">${t}</text>`)
    .join('')
  const marks = [[0.42, '2'], [0.5, '4'], [0.84, '4'], [0.96, '2']]
    .map(([f, n]) => {
      const x = L + f * (W - L - R)
      return `<line x1="${x}" x2="${x}" y1="26" y2="${H - 22}" stroke="var(--mark-line)" stroke-width="1" stroke-dasharray="${I.markDash || '3 3'}"/>
      <foreignObject x="${x - 14}" y="-2" width="28" height="28"><div class="mk num" style="font-size:14px">${n}</div></foreignObject>`
    })
    .join('')
  const chart = `<svg width="${W + 16}" height="${H}" viewBox="-16 -2 ${W + 16} ${H + 2}">${grid}${band}${marks}${curve}
    <line x1="${L}" x2="${W - R}" y1="${H - 20}" y2="${H - 20}" stroke="var(--line-strong)" stroke-width="1"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="5" fill="var(--glucose-line)" stroke="var(--paper)" stroke-width="2"/>${xs}</svg>`

  const tabs = (on) => `<nav class="tabs">${[['sun', 'Hoy'], ['history', 'Historial'], ['apple', 'Alimentos']]
    .map(([n, t]) => `<a class="${t === on ? 'on' : ''}"><span class="ic">${ic(n)}</span>${t}</a>`)
    .join('')}</nav>`

  const header = `<header class="gh"><div class="top">
      <span class="big num">135</span>
      <span class="side"><span style="display:${I.arrowShow === false ? 'none' : 'block'}">${ic('arrow', I.arrowW || 2.5)}</span><span class="unit">mg/dL</span></span>
      <span class="ago">hace 3 min</span>
      <span class="gear">${ic('gear')}</span></div>
      <div class="periods"><span>6 h</span><span>12 h</span><span class="on">24 h</span><span>Día</span></div></header>`

  const hoy = `<div class="phone"><div class="status"></div>${header}
    <div class="chart">${chart}</div>
    <div class="cta">${ic(I.ctaIcon || 'pencil')}${I.ctaText || 'Anotar'}</div>
    ${tabs('Hoy')}</div>`

  const anotar = `<div class="phone"><div class="status"></div>${header}<div class="veil"></div>
    <div class="sheet"><div class="grab"></div>
      <div class="shead"><div><h2 class="title">Anotar</h2><div class="when">Hoy, 13:10</div></div><span class="x">${ic('x')}</span></div>
      <div class="sec">${ic('utensils')}Qué comiste</div>
      <div class="items">
        <div class="item"><div class="nm">Arroz largo fino<small>75,0 g de HC</small></div><div class="qty num">250<span>g cocidos</span></div><span class="rm">${ic('x')}</span></div>
        <div class="item"><div class="nm">Banana<small>24,3 g de HC</small></div><div class="qty num">120<span>g</span></div><span class="rm">${ic('x')}</span></div>
      </div>
      <div class="add">${ic('plus')}Agregar alimento</div>
      <div class="sec">${ic('syringe')}Insulina que te pusiste</div>
      <div class="ins">
        <div class="r"><span class="lbl"><span class="mk">${ic('syringe', 2)}</span>Rápida</span><div class="qty num">7<span>unidades</span></div></div>
        <div class="hint">99,3 g de HC · la cuenta da <b class="num">6,62</b> unidades</div>
        <div class="r"><span class="lbl"><span class="mk fill">${ic('syringe', 2)}</span>Lenta</span><div class="qty num">&nbsp;<span>unidades</span></div></div>
      </div>
      <div class="save"><div class="btn">Guardar</div></div>
    </div></div>`

  const pieces = `<div class="pieces">
      <h3>Ícono</h3><div class="iconrow">${I.icon}<p>${I.iconText}</p></div>
      <h3>Botones</h3><div class="btn">Guardar</div><div class="b2">Corregir</div>
      <h3>Atajos y campo</h3><div class="chips"><span class="chip num">1</span><span class="chip num on">2</span><span class="chip num">3</span></div>
      <div class="qty num" style="width:100%">500<span>g</span></div>
      <h3>Aviso</h3><div class="warn">${ic('alert')}Más que tu alerta de 500 g por alimento.</div>
      <h3>Visor de la dosis (detalle de una comida)</h3>
      <div class="visor"><div class="l">128,3 g de HC · la cuenta daba</div><div class="d"><span class="n num">8,55</span><span class="u">unidades</span></div><div class="s">1 unidad cada 15 g de HC</div></div>
    </div>`

  document.getElementById('app').innerHTML = `<div class="intro"><h1>${I.name}</h1><p>${I.sub}</p></div>
    <div class="row"><div class="col"><p class="cap">Hoy</p>${hoy}</div><div class="col"><p class="cap">La hoja Anotar</p>${anotar}</div><div class="col"><p class="cap">Piezas</p>${pieces}</div></div>`
})()
