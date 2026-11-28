// usage: node sheet.mjs <dir> <out.jpg> <cols> [which frames comma list]
import fs from 'fs'; import path from 'path';
import { createCanvas, loadImage } from '@napi-rs/canvas';
const [,, dir, out, cols = '6', list] = process.argv;
const files = (list ? list.split(',').map((f) => `f${String(+f).padStart(4, '0')}.jpg`) : fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort());
const cw = 270, ch = 480, C = +cols, R = Math.ceil(files.length / C);
const cv = createCanvas(C * cw, R * ch), g = cv.getContext('2d');
g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
for (let i = 0; i < files.length; i++) {
  const img = await loadImage(path.join(dir, files[i]));
  g.drawImage(img, (i % C) * cw, Math.floor(i / C) * ch, cw - 4, ch - 4);
  g.fillStyle = '#ff0'; g.font = '16px sans-serif'; g.fillText(files[i].match(/\d+/)[0], (i % C) * cw + 6, Math.floor(i / C) * ch + 20);
}
fs.writeFileSync(out, cv.toBuffer('image/jpeg', 90));
console.log(out, files.length, 'tiles');
