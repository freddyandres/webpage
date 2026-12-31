// Copia public/ a dist/ y le pone al trabajador sin conexión una versión que sale del contenido.
// Si cambia cualquier archivo cambia la versión, y cada dispositivo guarda la app completa otra vez.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
const h = createHash('sha256');
const l = readdirSync('dist', { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.replace(/^dist\//, '')).sort();
for (const f of l) h.update(f).update(readFileSync('dist/' + f));
const sw = readFileSync('dist/sw.js', 'utf8'), v = 'todo-' + h.digest('hex').slice(0, 12);
if (!sw.includes("'todo-local'")) throw new Error('sw.js no tiene la marca de versión');
for (const m of sw.match(/const F = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)) if (m[1] !== '/' && !l.includes(m[1].slice(1))) throw new Error('sw.js pide guardar un archivo que no existe: ' + m[1]);
writeFileSync('dist/sw.js', sw.replace("'todo-local'", `'${v}'`));
console.log(v, l.length, 'archivos');
