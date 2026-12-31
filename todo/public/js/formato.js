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
// Lo que se pega desde una página, Word o un correo llega como líneas de Markdown; el resto del formato se descarta
function pegado(html) {
  if (!/<(a\s[^>]*href|h[1-6]|li|b|strong|em|i|mark)\b/i.test(html)) return null;
  const L = [''], fin = () => { if (L.at(-1).trim()) L.push(''); }, envuelve = (n, m, w) => { const a = L.length, p = L.at(-1); L[a - 1] = ''; w(n); const x = L.at(-1); if (L.length > a || !x.trim()) { L[a - 1] = p + L[a - 1]; return; } L[a - 1] = p + x.match(/^\s*/)[0] + m[0] + x.trim() + m[1] + x.match(/\s*$/)[0]; };
  const w = n => { for (const c of n.childNodes) {
    if (c.nodeType === 3) { L[L.length - 1] += c.data.replace(/\s+/g, ' '); continue; } if (c.nodeType !== 1) continue; const t = c.tagName, st = c.getAttribute('style') || '';
    if (/^(SCRIPT|STYLE|TITLE|HEAD|TEMPLATE)$/.test(t)) continue; if (t === 'BR') { L.push(''); continue; }
    if (/^H[1-6]$/.test(t)) { fin(); L[L.length - 1] = '#'.repeat(Math.min(3, +t[1])) + ' '; w2(c); fin(); continue; }
    if (t === 'LI') { fin(); L[L.length - 1] = c.parentNode.tagName === 'OL' ? '1. ' : '- '; w(c); fin(); continue; } if (t === 'BLOCKQUOTE') { fin(); L[L.length - 1] = '> '; w(c); fin(); continue; } if (t === 'HR') { fin(); L[L.length - 1] = '---'; fin(); continue; }
    if (t === 'A' && /^https?:/i.test(c.getAttribute('href') || '') && c.textContent.trim()) { const u = c.getAttribute('href').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20'), x = c.textContent.replace(/[\s[\]]+/g, ' ').trim(); L[L.length - 1] += x === c.getAttribute('href') ? x : `[${x}](${u})`; continue; }
    if (/^(B|STRONG)$/.test(t) && !/font-weight:\s*(normal|[1-4]00)/.test(st)) { envuelve(c, ['**', '**'], w); continue; } if (/^(I|EM)$/.test(t)) { envuelve(c, ['_', '_'], w); continue; } if (t === 'MARK') { envuelve(c, ['==', '=='], w); continue; }
    const b = /^(P|DIV|UL|OL|TR|TABLE|SECTION|ARTICLE|PRE|HEADER|FOOTER)$/.test(t); if (b && !/^([#>-]+|1\.) $/.test(L.at(-1))) fin(); w(c); if (/^T[DH]$/.test(t)) L[L.length - 1] += ' '; if (b) fin();
  } }, w2 = c => { L[L.length - 1] += c.textContent.replace(/\s+/g, ' ').trim(); };
  w(new DOMParser().parseFromString(html, 'text/html').body); return L.map(x => x.trim()).filter(Boolean);
}
