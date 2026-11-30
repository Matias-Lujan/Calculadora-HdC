/*
 * Piezas de los bocetos de la tercera vuelta (docs/ux/revision-4.md,
 * "Tercera vuelta (una pantalla)"). Se carga después de hoy-base.js y
 * carga-base.js. No crea variables globales nuevas: todo cuelga de C.v3.
 */
;(function () {
  const css = `
  .v3{flex:1;overflow:hidden;padding:62px 16px 12px;display:flex;flex-direction:column;gap:12px;position:relative}
  .v3 .visor{padding:14px 16px}
  .v3k{font-size:13px;color:#cdbfd3}
  .lines{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}
  .ln{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:6px 14px;position:relative}
  .ln+.ln::before{content:"";position:absolute;top:0;left:14px;right:0;border-top:1px solid var(--line)}
  .ln.on{box-shadow:inset 0 0 0 2px var(--accent);border-radius:16px}
  .ln .nm{font-size:17px}
  .ln .nm small{display:block;font-size:13px;color:var(--ink-soft)}
  .ln .val{display:flex;align-items:baseline;gap:6px;white-space:nowrap}
  .ln .val b{font-family:var(--font-display);font-size:22px;font-variant-numeric:tabular-nums}
  .ln .val span{font-size:15px;color:var(--ink-soft)}
  .ln .val .unit{color:var(--accent);font-weight:600}
  .ln .ph{color:var(--line-strong)}
  .strip{display:flex;gap:8px;overflow:hidden;white-space:nowrap;margin:0 -16px;padding:0 16px}
  .strip .chip{flex:none}
  .strip .chip.dash{border-style:dashed}
  .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .pad span{height:52px;border-radius:14px;background:var(--surface);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:26px;font-weight:600;color:var(--ink);box-shadow:var(--shadow-1)}
  .pad span.f{background:transparent;border-color:transparent;box-shadow:none;font-size:22px}
  .saverow{display:grid;grid-template-columns:auto 1fr;gap:8px}
  .when{height:52px;border-radius:14px;border:1.5px solid var(--line-strong);display:flex;align-items:center;gap:4px;padding:0 12px;font-size:15px;font-weight:600}
  .save{height:52px;border-radius:14px;background:var(--accent);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}
  .save b{font-size:17px}
  .save small{font-size:13px;opacity:.85}
  .save.off{background:var(--sunken);color:var(--ink-soft)}
  `
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`)

  // Una línea del registro. o.on: la que recibe el teclado.
  const line = (name, sub, val, unit, o = {}) =>
    `<div class="ln ${o.on ? 'on' : ''}"><span class="nm">${name}${sub ? `<small>${sub}</small>` : ''}</span>` +
    `<span class="val">${val === '' ? '<b class="ph">0</b>' : val === null ? '' : `<b>${val}</b>`}${unit ? `<span class="${o.unitBtn ? 'unit' : ''}">${unit}</span>` : ''}</span></div>`

  const lines = (list) => `<div class="lines">${list.join('')}</div>`

  const strip = (chips) =>
    `<div class="strip">${chips
      .map((c) => (typeof c === 'string' ? `<span class="chip">${c}</span>` : `<span class="chip ${c.cls ?? ''}">${c.icon ? B.icon(c.icon, 18) + '&nbsp;' : ''}${c.t}</span>`))
      .join('')}</div>`

  const pad = () =>
    `<div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((k) => `<span class="${k === ',' || k === '⌫' ? 'f' : ''}">${k}</span>`).join('')}</div>`

  const save = (main, sub, off = false) =>
    `<div class="saverow"><span class="when">Ahora${B.icon('down', 16)}</span><span class="save ${off ? 'off' : ''}"><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`

  // El visor de la app, con lo que se va a guardar.
  const visor = (label, big, unit, extra = '') =>
    `<div class="visor"><p class="v3k">${label}</p><p style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span class="n" style="font-size:48px">${big}</span><span style="font-size:17px">${unit}</span>${extra}</p></div>`

  C.v3 = { line, lines, strip, pad, save, visor }
})()
