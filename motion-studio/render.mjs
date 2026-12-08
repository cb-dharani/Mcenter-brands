// node render.mjs                      -> full film, out/red-thread.mp4 (60 fps, H.264 yuv420p CRF 16, mix.wav)
// node render.mjs --sheet              -> one frame per measured beat, tiled into out/contact.png
// node render.mjs --stills 1.2,8.4     -> full-res PNGs at those times in out/stills/
// options: --fps 30  --from 0 --to 45  --out out/x.mp4  --film x-launch/tapri.html  --size 1080x1920  --audio path.wav
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const FPS = +opt('fps', 60), FROM = +opt('from', 0), TO = +opt('to', 45);
const FILM = opt('film', 'film/index.html'), [VW, VH] = String(opt('size', '1920x1080')).split('x').map(Number);
const beats = JSON.parse(readFileSync(path.join(ROOT, opt('beats', 'beats.json')), 'utf8'));
mkdirSync(path.join(ROOT, 'out'), { recursive: true });

const run = (cmd, a, input) => new Promise((res, rej) => {
  const p = spawn(cmd, a, { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  p.on('close', c => c === 0 ? res() : rej(new Error(`${cmd} exited ${c}`)));
  if (input) input(p.stdin);
});

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1; });
await page.goto('file://' + path.join(ROOT, FILM));
await page.evaluate(() => window.ready);
const shot = async t => { await page.evaluate(t => window.seek(t), t); return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: VW, height: VH } }); };

if (opt('sheet', false)) {
  const dir = path.join(ROOT, 'out', 'sheet'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const times = beats.beats.filter(b => b < TO).map(b => b + beats.period * 0.45);   // mid-beat: after the hit lands
  for (let i = 0; i < times.length; i++) writeFileSync(path.join(dir, `f${String(i).padStart(3, '0')}.png`), await shot(times[i]));
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(dir, 'f%03d.png'), '-vf',
    `scale=384:216,tile=10x${Math.ceil(times.length / 10)}:padding=4:color=black`,
    '-frames:v', '1', path.join(ROOT, 'out', 'contact.png')]);
  console.log(`contact sheet: ${times.length} beats -> out/contact.png`);
} else if (opt('stills', false)) {
  const dir = path.join(ROOT, 'out', 'stills'); mkdirSync(dir, { recursive: true });
  for (const t of String(opt('stills')).split(',').map(Number)) writeFileSync(path.join(dir, `t${t.toFixed(2)}.png`), await shot(t));
  console.log('stills written to out/stills/');
} else {
  const out = path.join(ROOT, opt('out', 'out/red-thread.mp4'));
  const n = Math.round((TO - FROM) * FPS), t0 = Date.now();
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-ss', String(FROM), '-i', path.join(ROOT, opt('audio', 'audio/mix.wav')),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', '-tune', 'animation',
    '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', out], async stdin => {
    for (let f = 0; f < n; f++) {
      const buf = await shot(FROM + f / FPS);
      if (!stdin.write(buf)) await new Promise(r => stdin.once('drain', r));
      if (f % 300 === 0) console.log(`frame ${f}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    stdin.end();
  });
  console.log(`wrote ${path.relative(ROOT, out)} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close();
