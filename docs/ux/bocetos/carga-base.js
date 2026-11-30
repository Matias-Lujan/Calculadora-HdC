/*
 * Base de los bocetos de carga (docs/ux/revision-4.md, M17). Se carga
 * después de hoy-base.js (usa B.css, B.icon y B.statusBar) y agrega las
 * piezas de Comida, Historial y el detalle. Sin dependencias: cada HTML se
 * abre directo en el navegador. Colores: los tokens de src/index.css.
 */
const C = {}

Object.assign(B.ICONS, {
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  syringe: '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
})

C.css = `
.scr{flex:1;overflow:hidden;padding:62px 16px 16px;display:flex;flex-direction:column;gap:16px;position:relative}
.ptitle{font-family:var(--font-display);font-size:28px;line-height:34px;font-weight:700}
.lbl{font-size:15px;line-height:20px;color:var(--ink-soft)}
.row{display:flex;gap:8px;align-items:center}
.field{height:48px;border:1.5px solid var(--line-strong);border-radius:12px;background:var(--surface);display:flex;align-items:center;gap:8px;padding:0 12px;font-size:17px;color:var(--ink-soft)}
.field.focus{border:2px solid var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.field .v{font-family:var(--font-display);font-weight:600;font-size:20px;color:var(--ink);font-variant-numeric:tabular-nums}
.btn2{height:48px;border:1.5px solid var(--accent);border-radius:12px;color:var(--accent);display:flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;font-weight:600;font-size:17px;background:var(--surface)}
.btnsoft{height:48px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;font-weight:600;font-size:17px}
.btn1{height:52px;border-radius:14px;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:17px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{height:40px;border:1.5px solid var(--line-strong);border-radius:20px;padding:0 14px;display:inline-flex;align-items:center;font-size:15px;font-weight:500;background:var(--surface)}
.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.pen{width:44px;height:44px;border-radius:22px;border:1.5px solid var(--line-strong);display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-display);font-weight:700;font-size:17px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow-1);padding:12px 16px}
.visor{background:#2b1b33;color:#fff6e0;border-radius:20px;padding:16px 16px 12px;box-shadow:var(--shadow-2)}
.visor .k{font-size:13px;color:#cdbfd3}
.visor .n{font-family:var(--font-display);font-weight:700;font-variant-numeric:tabular-nums;line-height:1}
.iname{font-weight:600;font-size:17px}
.ibrand{font-size:15px;color:var(--ink-soft)}
.ihc{font-weight:600;font-size:18px;display:flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums;white-space:nowrap}
.ihc svg{color:var(--accent)}
.seg{display:inline-flex;background:var(--sunken);border-radius:10px;padding:2px;font-size:15px}
.seg span{height:40px;display:flex;align-items:center;padding:0 12px;border-radius:8px;color:var(--ink-soft)}
.seg span.on{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:var(--shadow-1)}
.dock{flex:none;background:var(--surface);border-top:1px solid var(--line);padding:12px 16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 -6px 16px rgb(34 27 31 / .06);position:relative;z-index:9}
.scrim{position:absolute;inset:0;background:rgb(20 12 18 / .38);z-index:30}
.sheet{position:absolute;left:0;right:0;bottom:0;z-index:31;background:var(--paper);border-radius:20px 20px 0 0;padding:8px 16px 34px;display:flex;flex-direction:column;gap:16px;box-shadow:var(--shadow-2)}
.grab{width:36px;height:5px;border-radius:3px;background:var(--line-strong);opacity:.5;margin:0 auto 4px}
.shead{display:flex;align-items:center;justify-content:space-between;min-height:44px}
.shead h2{font-family:var(--font-display);font-size:24px;font-weight:700}
.link{color:var(--accent);font-size:17px;height:44px;display:flex;align-items:center}
.big{height:88px;border:2px solid var(--accent);box-shadow:0 0 0 3px var(--accent-soft);border-radius:16px;background:var(--surface);display:flex;align-items:baseline;justify-content:center;gap:10px;padding-top:14px}
.big .v{font-family:var(--font-display);font-weight:700;font-size:48px;font-variant-numeric:tabular-nums;line-height:1}
.big .u{font-size:20px;color:var(--ink-soft)}
.big .caret{display:inline-block;width:2px;height:44px;background:var(--accent);align-self:center;margin-left:-6px}
.note{font-size:15px;line-height:20px;color:var(--ink-soft)}
.kb{position:absolute;left:0;right:0;bottom:0;height:290px;background:#d1d3d9;z-index:40;display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:8px 6px 40px}
.kb span{background:#fff;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:24px;color:#000;box-shadow:0 1px 0 #898a8d}
.kb span.f{background:transparent;box-shadow:none}
.hrow{display:grid;grid-template-columns:52px 1fr auto;column-gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
.hrow .t{font-weight:600;font-variant-numeric:tabular-nums}
.hrow .m{font-size:17px;line-height:22px}
.hrow .s{font-size:15px;color:var(--ink-soft);margin-top:2px}
.hrow .d{text-align:right}
.hrow .d b{display:block;font-family:var(--font-display);font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.hrow .d small{font-size:13px;color:var(--ink-soft)}
.tag{display:inline-flex;align-items:center;gap:6px;color:var(--ink-soft)}
.ann{position:absolute;z-index:50;background:#ffe14d;color:#221b1f;font:600 13px/1.3 system-ui,sans-serif;padding:4px 8px;border-radius:6px;box-shadow:0 2px 6px rgb(0 0 0 / .2);max-width:220px}
.tab .pill.plus{width:52px;height:52px;border-radius:26px;background:var(--accent);color:#fff;margin-top:-14px;box-shadow:0 4px 12px rgb(91 42 110 / .35)}
.tab.anotar{color:var(--accent);font-weight:600}
.dot{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:6px;background:var(--accent);border:2px solid var(--paper)}
`
document.head.insertAdjacentHTML('beforeend', `<style>${C.css}</style>`)

/* La barra de abajo. active: 'Hoy', 'Comida', 'Anotar', 'Historial' o
   'Alimentos'. anotar: true dibuja el botón Anotar del concepto B en el
   lugar de Comida. dot: la comida a medio cargar. */
C.tabBar = (active, o = {}) => {
  const second = o.anotar ? ['plus', 'Anotar'] : ['utensils', o.second ?? 'Comida']
  const tabs = [['sun', 'Hoy'], second, ['history', 'Historial'], ['apple', 'Alimentos']]
  return (
    `<nav class="tabbar">` +
    tabs
      .map(([i, l]) => {
        const plus = o.anotar && l === 'Anotar'
        const on = l === active && !plus
        return (
          `<div class="tab ${on ? 'on' : ''} ${plus ? 'anotar' : ''}"><span class="pill ${plus ? 'plus' : ''}" style="position:relative">` +
          B.icon(i, plus ? 28 : 24, plus ? 2.5 : 2) +
          (o.dot && (l === 'Comida' || plus) ? '<span class="dot"></span>' : '') +
          `</span>${l}</div>`
        )
      })
      .join('') +
    `<span class="home"></span></nav>`
  )
}

C.frame = (inner, caption, active = 'Comida', o = {}) =>
  `<figure><div class="phone">${B.statusBar()}${inner}${o.noTabs ? '' : C.tabBar(active, o)}${o.over ?? ''}</div><figcaption>${caption}</figcaption></figure>`

C.ann = (text, top, left) => `<span class="ann" style="top:${top}px;left:${left}px">${text}</span>`

C.search = (photo = true) =>
  `<div class="row"><div class="field" style="flex:1">${B.icon('search', 20)}Buscar alimento</div>` +
  (photo ? `<div class="btn2">${B.icon('camera', 20)}Con foto</div>` : '') +
  `</div>`

C.chips = (list, on = []) =>
  `<div class="chips">${list.map((c) => `<span class="chip ${on.includes(c) ? 'on' : ''}">${c}</span>`).join('')}</div>`

C.RECENT = ['Alfajor de chocolate', 'Arroz largo fino', 'Banana', 'Yogur bebible', 'Pan lactal']

C.visor = (hc = '104,0 g', dose = '6,93') =>
  `<div class="visor"><div style="display:grid;grid-template-columns:auto 1fr;column-gap:28px;align-items:end">` +
  `<div><p class="k">Hidratos</p><p class="n" style="font-size:24px;margin-top:10px">${hc}</p></div>` +
  `<div><p class="k">Dosis calculada</p><p style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n" style="font-size:48px">${dose}</span><span style="font-size:17px">unidades</span></p></div></div>` +
  `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:13px;color:#cdbfd3">Ratio: 1 unidad cada 15 g de HC<span style="width:44px;height:32px;display:flex;justify-content:flex-end;align-items:center;color:#fff6e0">${B.icon('down', 20)}</span></div></div>`

/* Una tarjeta de alimento. o.seg: el control Unidades/Gramos (arriba, como
   hoy) o 'inline' (dentro del campo, UX-94). o.last: la cantidad de la
   última vez (UX-93). */
C.item = (name, brand, qty, suffix, hc, o = {}) =>
  `<div class="card" style="display:flex;flex-direction:column;gap:8px">` +
  `<div style="display:flex;justify-content:space-between;align-items:flex-start"><div><p class="iname">${name}</p>${brand ? `<p class="ibrand">${brand}</p>` : ''}</div><span class="ib" style="margin:-8px -12px 0 0;color:var(--ink-soft)">${B.icon('x', 20)}</span></div>` +
  (o.seg === true ? `<div class="seg" style="display:grid;grid-template-columns:1fr 1fr;text-align:center"><span class="on" style="justify-content:center">Unidades</span><span style="justify-content:center">Gramos</span></div>` : '') +
  `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">` +
  `<div class="field ${o.focus ? 'focus' : ''}" style="width:176px;justify-content:space-between"><span class="v">${qty}</span><span style="font-size:15px;${o.seg === 'inline' ? 'color:var(--accent);font-weight:600;display:flex;align-items:center;gap:2px' : ''}">${suffix}${o.seg === 'inline' ? B.icon('down', 16) : ''}</span></div>` +
  (hc ? `<span class="ihc">${hc} ${B.icon('down', 16)}</span>` : '') +
  `</div>` +
  (o.hint ? `<p class="note">${o.hint}</p>` : '') +
  (o.last ? `<div class="row"><span class="note">La última vez:</span><span class="chip" style="height:36px">${o.last}</span></div>` : '') +
  `</div>`

C.applied = (val = '6,93', pens = ['6', '6,5', '7'], on = '') =>
  `<div style="display:flex;flex-direction:column;gap:8px"><p class="lbl">Me apliqué</p>` +
  `<div class="field" style="width:176px;justify-content:space-between"><span class="v">${val}</span><span style="font-size:15px">unidades</span></div>` +
  (pens.length ? `<div class="row">${pens.map((p) => `<span class="pen" style="${p === on ? 'background:var(--accent);border-color:var(--accent);color:#fff' : ''}">${p}</span>`).join('')}</div>` : '') +
  `</div>`

/* "¿Cuándo?": como hoy, o con los atajos de UX-95. */
C.when = (quick = false, on = 'Ahora') =>
  quick
    ? `<div style="display:flex;flex-direction:column;gap:8px"><p class="lbl">¿Cuándo?</p>${C.chips(['Ahora', 'Hace 15 min', 'Hace 30 min', 'Otra hora'], [on])}</div>`
    : `<div style="display:flex;justify-content:space-between;align-items:center;height:44px"><span><span class="lbl">¿Cuándo?</span> Ahora</span><span class="link" style="text-decoration:underline">Cambiar</span></div>`

C.sheet = (inner, o = {}) =>
  `<div class="scrim"></div><div class="sheet" style="${o.top != null ? `top:${o.top}px` : ''}"><div class="grab"></div>${inner}</div>`

/* El teclado numérico de iOS (de mentira), para mostrar qué queda a la vista. */
C.keyboard = () =>
  `<div class="kb">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((k) => `<span class="${k === ',' || k === '⌫' ? 'f' : ''}">${k}</span>`).join('')}</div>`

/* Una fila del historial. kind: 'counted', 'insulin' o 'uncounted'. */
C.hrow = (t, kind, main, sub, dose) => {
  let mid
  if (kind === 'insulin') mid = `<p class="m tag" style="color:var(--ink)">${B.icon('syringe', 18)}Insulina sola</p>${sub ? `<p class="s">${sub}</p>` : ''}`
  else if (kind === 'uncounted') mid = `<p class="m">${main}</p><p class="s tag">${B.icon('bag', 16)}Sin contar los HC</p>`
  else mid = `<p class="m">${main}</p><p class="s">${sub}</p>`
  const d = dose ? `<b>${dose}</b><small>${dose === '1' ? 'unidad' : 'unidades'}</small>` : `<b style="color:var(--ink-soft)">—</b>`
  return `<div class="hrow"><span class="t">${t}</span><div>${mid}</div><div class="d">${d}</div></div>`
}

C.history = (rows, dayLine) =>
  `<div class="scr" style="gap:8px"><h1 class="ptitle">Historial</h1>` +
  `<div style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><span style="color:var(--ink-soft);margin-top:2px">${B.icon('down', 20)}</span><div><p style="font-weight:600;font-size:18px">Hoy</p><p class="note">${dayLine}</p></div></div>` +
  `<div style="padding-left:28px">${rows.join('')}</div></div>`

/* El resumen oscuro del detalle, para los tres tipos. */
C.detailSummary = (kind) => {
  const applied = (n) => `<p style="display:flex;align-items:baseline;gap:8px;margin-top:8px"><span style="font-size:17px">Te aplicaste</span><span class="n" style="font-size:36px">${n}</span><span style="font-size:17px">unidades</span></p>`
  if (kind === 'insulin')
    return `<div class="visor"><p class="k tag" style="color:#cdbfd3">${B.icon('syringe', 16)}Insulina sola, sin comida</p>${applied('2')}</div>`
  if (kind === 'uncounted')
    return `<div class="visor"><p class="k tag" style="color:#cdbfd3">${B.icon('bag', 16)}Comida sin contar los HC</p>${applied('6')}<p class="k" style="margin-top:8px">La app no calculó una dosis para esta comida.</p></div>`
  return `<div class="visor"><p class="n" style="font-size:24px">104,0 g de HC</p>${applied('7')}<p class="k" style="margin-top:8px">Calculada: 6,93 unidades<br>Ratio: 1 unidad cada 15 g de HC</p></div>`
}

C.detail = (kind, extra = '') =>
  `<div class="scr" style="gap:16px"><span class="link" style="margin:-8px 0 -12px;gap:4px">${B.icon('back', 20)}Historial</span>` +
  `<h1 class="ptitle">Hoy, ${kind === 'insulin' ? '22:40' : '13:10'}</h1>${C.detailSummary(kind)}${extra}</div>`
