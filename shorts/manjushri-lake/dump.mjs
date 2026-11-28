import fs from 'fs';
import * as S from './web/story.js';
fs.writeFileSync('work/story.json', JSON.stringify({ FPS: S.FPS, TOTAL: S.TOTAL, CUES: S.CUES, PHRASES: S.PHRASES, TITLE: S.TITLE, SUBTITLE: S.SUBTITLE, SCRIPT: S.SCRIPT }, null, 1));
console.log('dumped', S.TOTAL, 'frames');
