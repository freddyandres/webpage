// Une todo en un solo archivo: dist/index.html
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const o = { bundle: true, minify: true, write: false, target: 'es2022', logLevel: 'warning' };
const js = (await build({ ...o, entryPoints: ['src/main.js'], format: 'esm' })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = (await build({ ...o, entryPoints: ['src/style.css'], loader: { '.woff2': 'dataurl' } })).outputFiles[0].text;
const html = (await readFile('src/index.html', 'utf8')).replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
await mkdir('dist', { recursive: true }); await writeFile('dist/index.html', html);
console.log(`dist/index.html · ${(html.length / 1024).toFixed(0)} KB`);
