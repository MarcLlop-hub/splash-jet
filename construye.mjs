// Junta todo en un solo HTML (dist/splash-jet.html). Uso: npx esbuild debe estar disponible.
import { execSync } from 'node:child_process'; import fs from 'node:fs';
process.chdir(new URL('.', import.meta.url).pathname); const lee = f => fs.readFileSync(f, 'utf8');
const js = execSync(`${process.env.ESBUILD || 'npx esbuild'} js/main.js --bundle --format=esm --external:three --charset=utf8`, { maxBuffer: 1e8 }).toString();
const css = lee('estilo.css').replace(/url\((fuentes\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')})`);
let html = lee('index.html').replace('<link rel="stylesheet" href="estilo.css">', () => `<style>\n${css}</style>`).replace('./vendor/three.module.min.js', 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js').replace('<script type="module" src="js/main.js"></script>', () => `<script type="module">\n${js.replace(/<\/script/g, '<\\/script')}</script>`);
html = html.replace(/<link rel="apple-touch-icon".*?<link rel="manifest"[^>]*>/, () => `<link rel="apple-touch-icon" href="data:image/png;base64,${fs.readFileSync('iconos/icono-180.png').toString('base64')}">`); fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/splash-jet.html', html); console.log('dist/splash-jet.html', (html.length / 1024).toFixed(0) + ' KB');
