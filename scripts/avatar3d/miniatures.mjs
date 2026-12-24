/**
 * Étape 7 : miniatures des choix de l'éditeur, une planche par sexe et par caractéristique, et portraits du bandeau « Invitation ».
 *
 *   npm i --no-save esbuild playwright && node scripts/avatar3d/miniatures.mjs [filtre]
 *
 * Les planches viennent du même moteur de rendu que l'appli : à relancer après toute modification
 * des modèles, des options ou des nuanceurs. L'ordre des vignettes est celui des listes d'options.
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const only = process.argv[2];
const SIZE = 168;
const page_ = `
import { AvatarRenderer, TEXTURE_NAMES } from './src/avatar3d/rendu';
import * as D from './src/domain/avatar3d';
import { WARDROBE, wear } from './src/domain/vetements';
const files = { pilosite: 'masque-pilosite.jpg', visage: 'masque-visage.jpg', details: 'masque-details.jpg', teint: 'masque-teint.jpg', bruit: 'bruit.png', racines: 'racines.png' };
const bin = async (n) => new Uint8Array(await (await fetch('/a/' + n)).arrayBuffer());
// Cadrages en unités du modèle : [centre sous le haut du crâne (négatif : au-dessus du sol), hauteur visible, angle, décalage horizontal].
const FRAMES = {
  face: [1.3, 3.3, 0, 0], hairStyle: [1.75, 4.9, .4, .25], eyeShape: [1.2, 1.75, 0, 0], browShape: [1.05, 1.75, 0, 0], nose: [1.42, 1.7, .4, .62], lips: [1.78, 1.05, 0, 0], mouthWidth: [1.78, 1.2, 0, 0],
  ears: [1.5, 2.9, .2, .1], beard: [1.65, 2.5, .3, .4], scar: [1.65, 2.1, .3, .4],
  top: [5.1, 5.9, .35, 0], jacket: [5.2, 6.1, .35, 0], bottom: [-4.6, 9.6, .35, 0], dress: [-7.2, 14.2, .35, 0], shoes: [-.75, 3.8, .75, .25],
};
// Bandeau « Invitation » : six adultes, cadrés comme les portraits de l'appli.
const FRIENDS = [
  { sex: 'femme', skinTone: .78, face: 'ovale', hairStyle: 'tresses', hairLength: .5, eyeSize: .4, lips: 'epaisses', wrinkles: .35, top: 'elegant', topColor: 'bordeaux' },
  { sex: 'homme', skinTone: .2, face: 'carre', hairStyle: 'raie', hairTone: .27, beard: 'courte', eyeSize: .35, wrinkles: .5, browThickness: .65, jacket: 'classique', jacketColor: 'bleu' },
  { sex: 'femme', skinTone: .5, face: 'diamant', hairStyle: 'ondule', hairTone: .15, eyeSize: .4, wrinkles: .3, top: 'chemisier', topColor: 'blanc' },
  { sex: 'homme', skinTone: .82, face: 'rectangulaire', hairStyle: 'degrade', beard: 'pleine', eyeSize: .35, nose: 'large', wrinkles: .45, jacket: 'elegante', jacketColor: 'noir' },
  { sex: 'femme', skinTone: .16, face: 'ovale', hairStyle: 'carre', hairTone: .45, eyeSize: .4, eyeColor: 'bleu', wrinkles: .45, top: 'long', topColor: 'vert' },
  { sex: 'homme', skinTone: .5, face: 'ovale', hairStyle: 'crepus', hairTone: .9, beard: 'bouc', eyeSize: .35, wrinkles: .75, top: 'ouvert', topColor: 'beige' },
];
window.go = async () => {
  const c = document.createElement('canvas'); c.width = ${SIZE * 4}; c.height = ${SIZE * 2};
  const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true });
  const textures = {};
  for (const n of TEXTURE_NAMES) { const i = new Image(); i.src = '/a/' + files[n]; await i.decode(); textures[n] = i; }
  const r = new AvatarRenderer(gl, { body: await bin('corps.bin'), hair: await bin('cheveux.bin'), clothes: await bin('vetements.bin'), textures });
  const camera = r.camera.bind(r);
  let view = null;
  r.camera = (v, aspect) => {
    if (!view) return camera(v, aspect);
    const { floor, top } = r.frame, y = (view[0] > 0 ? top : floor) - view[0] + .6;
    r.frame.floor = y - view[1] / 2.6; r.frame.top = y + view[1] / 2.6;
    const m = camera({ ...v, zoom: 0 }, aspect);
    r.frame.floor = floor; r.frame.top = top;
    return m;
  };
  const sheets = {};
  const only = ${JSON.stringify(only ?? '')};
  if ('amis'.includes(only)) {
    const sheet = document.createElement('canvas'); sheet.width = ${SIZE} * FRIENDS.length; sheet.height = ${SIZE};
    const x = sheet.getContext('2d'); x.imageSmoothingQuality = 'high';
    FRIENDS.forEach((f, i) => {
      r.setAvatar(D.normalize3D({ ...D.DEFAULT_3D[f.sex], ...f }));
      r.render({ yaw: .25, pitch: 0, zoom: .87 }, c.width, c.height, 0);
      x.drawImage(c, (c.width - c.height) / 2, 0, c.height, c.height, i * ${SIZE}, 0, ${SIZE}, ${SIZE});
    });
    sheets.amis = sheet.toDataURL('image/jpeg', .88);
  }
  for (const sex of ['homme', 'femme']) {
    const list = {
      face: D.FACES[sex], hairStyle: D.HAIR_STYLES[sex], eyeShape: D.EYE_SHAPES, browShape: D.BROW_SHAPES, nose: D.NOSES, lips: D.LIPS, mouthWidth: D.MOUTH_WIDTHS, ears: D.EARS, scar: D.SCARS,
      ...(sex === 'homme' ? { beard: D.FACIAL_HAIRS } : {}), ...Object.fromEntries(Object.entries(WARDROBE[sex]).map(([k, v]) => [k, v.items])),
    };
    for (const [key, options] of Object.entries(list)) {
      const name = sex + '-' + key;
      if (!name.includes(only)) continue;
      const sheet = document.createElement('canvas'); sheet.width = ${SIZE} * options.length; sheet.height = ${SIZE};
      const x = sheet.getContext('2d'); x.imageSmoothingQuality = 'high';
      const base = { ...D.DEFAULT_3D[sex], ...(key === 'hairStyle' || key === 'beard' ? { hairTone: .2 } : { hairStyle: sex === 'homme' ? 'degrade' : 'chignon' }) };
      options.forEach((o, i) => {
        const garment = key in WARDROBE[sex];
        r.setAvatar({ ...base, ...(garment ? { ...(key === 'shoes' && sex === 'homme' ? { bottom: 'decontracte', bottomColor: 'gris' } : key === 'shoes' ? { dress: 'unie' } : {}), ...wear(sex, key, o.id) } : { [key]: o.id }) });
        view = FRAMES[key];
        r.render({ yaw: view[2], pitch: 0, zoom: 0 }, c.width, c.height, 0);
        x.drawImage(c, (c.width - c.height) / 2 + view[3] / view[1] * c.height, 0, c.height, c.height, i * ${SIZE}, 0, ${SIZE}, ${SIZE});
      });
      sheets[name] = sheet.toDataURL('image/jpeg', .86);
    }
  }
  return sheets;
};`;

const { outputFiles } = await build({ stdin: { contents: page_, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife' });
const server = http.createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); res.end('<script src="/p.js"></script>'); }
  else if (req.url === '/p.js') res.end(outputFiles[0].text);
  else { const f = path.join(root, 'assets/avatar', path.basename(req.url)); fs.existsSync(f) ? res.end(fs.readFileSync(f)) : (res.statusCode = 404, res.end()); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${server.address().port}/`);
const sheets = await page.evaluate(() => window.go());
for (const [name, url] of Object.entries(sheets)) {
  const data = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(root, 'assets/avatar/miniatures', `${name}.jpg`), data);
  console.log(name, `${Math.round(data.length / 1024)} Ko`);
}
await browser.close();
server.close();
