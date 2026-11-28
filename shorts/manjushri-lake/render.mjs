// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
import fs from 'fs'; import path from 'path';
import { GlobalFonts } from '@napi-rs/canvas';
GlobalFonts.registerFromPath(path.resolve('node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2'), 'Caveat');
GlobalFonts.registerFromPath(path.resolve('node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-700-normal.woff2'), 'Deva');
GlobalFonts.registerFromPath(path.resolve('node_modules/@fontsource/caveat/files/caveat-latin-400-normal.woff2'), 'CaveatReg');
const S = await import('./web/story.js');
const { renderFrame } = await import('./web/scene.js');
const [,, outdir, spec, step = '1', qual = '0.95'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const frames = [];
for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+part); }
const t0 = Date.now();
for (const f of frames) {
  const p = path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`);
  if (process.env.RESUME && fs.existsSync(p)) continue;
  const c = renderFrame(f);
  fs.writeFileSync(p, c.toBuffer('image/jpeg', +qual));
}
console.log(`done ${frames.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s (${((Date.now() - t0) / frames.length).toFixed(2)} s/frame)`);
