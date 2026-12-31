'use strict';
/* ---------- formato dentro de una línea ---------- */
// Lo guardado siempre es texto plano con marcas de Markdown. Aquí se pinta sin quitarle un solo carácter:
// las marcas quedan en <i class="mk"> y solo se ven en la línea que se está escribiendo.
const escF = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const conMarca = /[*_=[]|https?:|www\./i, letra = /[\p{L}\p{N}]/u;
const TF = () => /\[\[([^[\]]{1,160})\]\]|\[([^[\]]+)\]\((https?:\/\/[^\s()]+(?:\([^\s()]*\)[^\s()]*)*)\)|((?:https?:\/\/|www\.)[^\s<>]+)|\*\*(\S(?:.*?\S)?)\*\*|==(\S(?:.*?\S)?)==|\*([^\s*](?:[^*]*[^\s*])?)\*|_([^\s_](?:[^_]*[^\s_])?)_/gi;
const sinCola = u => { u = u.replace(/[.,;:!?'"»”\]]+$/, ''); return u.endsWith(')') && !u.includes('(') ? sinCola(u.slice(0, -1)) : u; };
// ir: a dónde lleva un [[nombre]]. Sin ir (la nota compartida) queda como texto
function rica(s, ir) {
  if (!conMarca.test(s)) return escF(s);
  const re = TF(), mk = x => `<i class="mk">${escF(x)}</i>`, a = (u, x) => `<a href="${escF(u)}" target="_blank" rel="noopener noreferrer">${x}</a>`; let r = '', n = 0, m;
  while ((m = re.exec(s))) {
    const [t, pag, tx, url, dir, neg, res, c1, c2] = m, i = m.index; let fin = i + t.length, h;
    if (pag) { const d = ir?.(pag); h = ir ? `<a data-l="${escF(pag)}" href="${escF(d || '#')}"${d ? '' : ' class="no"'}>${mk('[[')}${escF(pag)}${mk(']]')}</a>` : mk('[[') + escF(pag) + mk(']]'); }
    else if (url) h = a(url, mk('[') + escF(tx) + mk(`](${url})`));
    else if (dir) { const u = sinCola(dir); fin = i + u.length; h = a(/^www/i.test(u) ? 'https://' + u : u, escF(u)); }
    else if (neg) h = `<b>${mk('**')}${rica(neg, ir)}${mk('**')}</b>`;
    // Un guion bajo o un asterisco dentro de una palabra no es formato: nombre_de_archivo, 5*3*2
    else if (letra.test(s[i - 1] || '') || letra.test(s[fin] || '')) { re.lastIndex = i + 1; continue; }
    else if (res) h = `<mark>${mk('==')}${rica(res, ir)}${mk('==')}</mark>`;
    else h = `<em>${mk(t[0])}${rica(c1 || c2, ir)}${mk(t[0])}</em>`;
    r += escF(s.slice(n, i)) + h; n = re.lastIndex = fin;
  }
  return r + escF(s.slice(n));
}
// El mismo texto sin marcas, para buscar y para mostrar un fragmento
const limpio = s => !conMarca.test(s) ? s : s.replace(TF(), (t, pag, tx, url, dir, neg, res, c1, c2, i) => pag || tx || dir || (neg && limpio(neg)) || (letra.test(s[i - 1] || '') || letra.test(s[i + t.length] || '') ? t : limpio(res || c1 || c2)));
/* ---------- tablas ---------- */
// Una tabla se guarda como texto: una fila por renglón y las celdas separadas por tabulación. Así se busca, se une y se comparte igual que cualquier línea.
// «on» dice si la primera fila es de títulos.
const filasT = x => { const f = String(x || '').split('\n').map(l => l.split('\t')), n = Math.max(...f.map(l => l.length)); return f.map(l => [...l, ...Array(n - l.length).fill('')]); };
const textoT = f => f.map(l => l.map(c => String(c).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n');
const esNum = c => /^[-+−]?\s*(?:US\$|[$€]|COP|USD)?\s*\d[\d.,\s]*(?:%|COP|USD|€)?$/.test(c.trim());
// En Colombia el punto separa miles y la coma decimales; también se entiende al revés cuando no hay duda
const valor = c => { let n = c.replace(/−/g, '-').replace(/[^\d.,-]/g, ''); n = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(n) ? n.replace(/\./g, '').replace(',', '.') : /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(n) ? n.replace(/,/g, '') : n.replace(',', '.'); return parseFloat(n); };
// Las columnas de solo números van a la derecha
const numericas = (f, on) => f[0].map((_, c) => { const l = f.slice(on ? 1 : 0).map(r => r[c].trim()).filter(Boolean); return l.length > 0 && l.every(esNum); });
const conTitulos = f => f.length > 1 && f[0].every(c => c.trim() && !esNum(c));
function tablaH(x, on, ir, ed, marca) {
  const f = filasT(x), nu = numericas(f, on);
  return `<div class="tw"${ed ? '' : ' tabindex="0" role="region" aria-label="Tabla"'}><table>${f.map((r, i) => `<tr>${r.map((c, j) => { const h = on && !i, t = h ? 'th' : 'td', k = [nu[j] && 'nu', marca?.(i, j, c) && 'va-c'].filter(Boolean).join(' '); return `<${t}${h ? ' scope="col"' : ''}${k ? ` class="${k}"` : ''}>${ed ? `<div class="c" role="textbox" aria-label="${escF(`${(on && !h && r.length > 1 && f[0][j].trim()) || `Columna ${j + 1}`}, fila ${i + 1}`)}"${h ? ` data-ph="Título"` : ''}>${escF(c)}</div>` : `<div class="c">${rica(c, ir) || '&nbsp;'}</div>`}</${t}>`; }).join('')}</tr>`).join('')}</table></div>`;
}
// En Markdown toda tabla lleva una fila de títulos; si no tenía, va vacía
const mdT = (x, on) => { const f = filasT(x), l = r => '| ' + r.map(c => c.replace(/\|/g, '\\|')).join(' | ') + ' |', s = '|' + ' --- |'.repeat(f[0].length); return on ? [l(f[0]), s, ...f.slice(1).map(l)] : [l(f[0].map(() => '')), s, ...f.map(l)]; };
// Junta los renglones «| a | b |» en una sola tabla. Lo demás sale como {l: renglón}
function agrupa(ls) {
  const r = []; let t = null; const parte = x => x.trim().replace(/\\\|/g, '\u0001').replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim().replace(/\u0001/g, '|'));
  for (const x of ls) { if (!/^\s*\|.*\|\s*$/.test(x)) { t = null; r.push({ l: x }); continue; } if (!t) r.push(t = { t: 'tab', f: [], ls: [], on: false }); t.ls.push(x); if (/^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(x)) { if (t.f.length === 1) { t.on = t.f[0].some(Boolean); if (!t.on) t.f = []; } } else t.f.push(parte(x)); }
  return r.flatMap(b => b.t !== 'tab' ? [b] : b.f.length && Math.max(...b.f.map(l => l.length)) > 1 ? [{ t: 'tab', x: textoT(b.f), on: b.on }] : b.ls.map(l => ({ l })));
}
// Lo copiado de Excel u otra hoja de cálculo cuando solo llega como texto
const deHoja = t => { const l = t.replace(/\r/g, '').replace(/\n+$/, '').split('\n'); if (l.length < 2 || !l.every(x => x.includes('\t')) || !l.some(x => x.split('\t')[0].trim())) return null; const f = filasT(l.join('\n')); return { t: 'tab', x: textoT(f), on: conTitulos(f) }; };

// Una línea que solo se lee: nota compartida, historial y plantillas
const soloB = (b, dentro) => { const t = b.t === 'todo' ? 'chk' : b.t, on = t === 'chk' && b.on; return `<div class="bl${on ? ' done' : ''}" data-t="${escF(String(t))}">${t === 'tab' ? dentro ?? tablaH(b.x, b.on) : t === 'hr' ? '' : `${t === 'chk' ? `<span class="ck${on ? ' si' : ''}" role="img" aria-label="${on ? 'Hecha' : 'Pendiente'}"></span>` : ''}<div class="c">${dentro ?? ((b.t === 'todo' ? escF(b.x || '') : rica(b.x || '')) || '&nbsp;')}</div>`}</div>`; };

// Lo que se pega desde una página, Word o un correo llega como líneas de Markdown; el resto del formato se descarta
function pegado(html) {
  if (!/<(a\s[^>]*href|h[1-6]|li|b|strong|em|i|mark|table)\b/i.test(html)) return null;
  const L = [''], fin = () => { if (L.at(-1).trim()) L.push(''); }, envuelve = (n, m, w) => { const a = L.length, p = L.at(-1); L[a - 1] = ''; w(n); const x = L.at(-1); if (L.length > a || !x.trim()) { L[a - 1] = p + L[a - 1]; return; } L[a - 1] = p + x.match(/^\s*/)[0] + m[0] + x.trim() + m[1] + x.match(/\s*$/)[0]; };
  const w = n => { for (const c of n.childNodes) {
    if (c.nodeType === 3) { L[L.length - 1] += c.data.replace(/\s+/g, ' '); continue; } if (c.nodeType !== 1) continue; const t = c.tagName, st = c.getAttribute('style') || '';
    if (/^(SCRIPT|STYLE|TITLE|HEAD|TEMPLATE)$/.test(t)) continue; if (t === 'BR') { L.push(''); continue; }
    if (/^H[1-6]$/.test(t)) { fin(); L[L.length - 1] = '#'.repeat(Math.min(3, +t[1])) + ' '; w2(c); fin(); continue; }
    // Una tabla de datos se conserva; las que solo acomodan la página se leen de corrido
    if (t === 'TABLE') { const tr = [...c.rows], n = Math.max(0, ...tr.map(r => r.cells.length)); if (tr.length && n > 1 && !c.querySelector('table,h1,h2,h3,ul,ol,img')) { const f = tr.map(r => [...r.cells].flatMap(k => { const g = L.splice(0); L.push(''); w(k); const x = L.map(y => y.trim()).filter(Boolean).join(' '); L.splice(0, L.length, ...g); return [x, ...Array(Math.min(20, k.colSpan) - 1).fill('')]; })).filter(r => r.some(Boolean)); if (f.length) { const x = filasT(textoT(f)), on = !!c.querySelector('th') || conTitulos(x); fin(); L.pop(); L.push(...mdT(textoT(x), on), ''); } continue; } }
    if (t === 'LI') { fin(); L[L.length - 1] = c.parentNode.tagName === 'OL' ? '1. ' : '- '; w(c); fin(); continue; } if (t === 'BLOCKQUOTE') { fin(); L[L.length - 1] = '> '; w(c); fin(); continue; } if (t === 'HR') { fin(); L[L.length - 1] = '---'; fin(); continue; }
    if (t === 'A' && /^https?:/i.test(c.getAttribute('href') || '') && c.textContent.trim()) { const u = c.getAttribute('href').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20'), x = c.textContent.replace(/[\s[\]]+/g, ' ').trim(); L[L.length - 1] += x === c.getAttribute('href') ? x : `[${x}](${u})`; continue; }
    if (/^(B|STRONG)$/.test(t) && !/font-weight:\s*(normal|[1-4]00)/.test(st)) { envuelve(c, ['**', '**'], w); continue; } if (/^(I|EM)$/.test(t)) { envuelve(c, ['_', '_'], w); continue; } if (t === 'MARK') { envuelve(c, ['==', '=='], w); continue; }
    const b = /^(P|DIV|UL|OL|TR|TABLE|SECTION|ARTICLE|PRE|HEADER|FOOTER)$/.test(t); if (b && !/^([#>-]+|1\.) $/.test(L.at(-1))) fin(); w(c); if (/^T[DH]$/.test(t)) L[L.length - 1] += ' '; if (b) fin();
  } }, w2 = c => { L[L.length - 1] += c.textContent.replace(/\s+/g, ' ').trim(); };
  w(new DOMParser().parseFromString(html, 'text/html').body); return L.map(x => x.trim()).filter(Boolean);
}
