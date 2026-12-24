// Comprueba que el contenido es coherente antes de publicar:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, experience, education, skills, projects } from '../js/data.js';
import { UI } from '../js/i18n.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['es', 'en'];
const isText = (x) => typeof x === 'string' && x.trim().length > 0;
// Un texto es una cadena (igual en los dos idiomas) o { es, en } con los dos rellenos
const bilingual = (x) => isText(x) || (x && LANGS.every((l) => (Array.isArray(x[l]) ? x[l].length > 0 : isText(x[l]))));

test('perfil, experiencia y formación están en español y en inglés', () => {
  for (const k of ['role', 'location', 'headline', 'bio', 'focus', 'principles']) assert.ok(bilingual(profile[k]), `profile.${k}`);
  assert.equal(profile.bio.es.length, profile.bio.en.length);
  assert.equal(profile.focus.es.length, profile.focus.en.length);
  assert.equal(profile.principles.es.length, profile.principles.en.length);
  for (const e of experience) for (const k of ['role', 'date', 'text']) assert.ok(bilingual(e[k]), `experiencia ${e.org}.${k}`);
  for (const e of education) assert.ok(bilingual(e.title) && bilingual(e.org));
  for (const [k, v] of skills) assert.ok(bilingual(k) && Array.isArray(v) && v.length, 'stack: área bilingüe con tecnologías');
});

for (const p of projects) {
  test(`${p.id}: textos completos en los dos idiomas`, () => {
    for (const k of ['name', 'plain', 'tagline', 'kind', 'metric', 'url']) assert.ok(bilingual(p[k]), `${p.id}.${k}`);
    for (const l of LANGS) {
      assert.equal(p.stats[l].length, 3, 'tres cifras por proyecto');
      for (const [a, b] of p.stats[l]) assert.ok(isText(a) && isText(b));
    }
    assert.equal(p.proves.es.length, p.proves.en.length);
    const c = p.case;
    for (const k of ['role', 'problem', 'solution', 'next']) assert.ok(bilingual(c[k]), `${p.id}.case.${k}`);
    for (const x of c.extra || []) assert.ok(bilingual(x.h) && bilingual(x.p), `${p.id}.case.extra`);
    if (p.linkText) assert.ok(bilingual(p.linkText));
    for (const k of ['arch', 'decisions', 'impact']) assert.equal(c[k].es.length, c[k].en.length, `${p.id}.case.${k}: mismo número de puntos en ES y EN`);
  });

  test(`${p.id}: capturas y logo existen`, () => {
    assert.ok(existsSync(join(SITE, p.logo)), p.logo);
    for (const n of [...p.shots.map(([s]) => s), p.phone].filter(Boolean)) assert.ok(existsSync(join(SITE, 'img', 'shots', `${n}.webp`)), n);
    // Un vídeo necesita su mp4 y su póster .webp
    for (const n of [...p.shots.filter(([, fx]) => /\bvid\b/.test(fx)).map(([s]) => s), p.phoneVid ? p.phone : null].filter(Boolean)) assert.ok(existsSync(join(SITE, 'img', 'shots', `${n}.mp4`)), `${n}.mp4`);
  });

  test(`${p.id}: «En producción» solo con enlace público`, () => {
    if (p.live) assert.match(p.link ?? '', /^https:\/\//, 'un proyecto en producción necesita su URL');
    else assert.ok(!p.link || p.linkText, 'sin «En producción», el enlace tiene que decir qué es (p. ej. «Probar la demo»)');
    if (p.link) assert.ok(isText(p.linkLabel));
    if (p.repo) assert.match(p.repo, /^https:\/\/github\.com\//);
  });
}

test('la interfaz tiene las mismas claves en español y en inglés', () => {
  const keys = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${pre}${k}.`) : [`${pre}${k}`]));
  assert.deepEqual(keys(UI.es).sort(), keys(UI.en).sort());
});

test('la vista clásica generada incluye todos los proyectos', () => {
  for (const f of ['clasica.html', 'classic.html']) {
    const html = readFileSync(join(SITE, f), 'utf8');
    assert.doesNotMatch(html, /\{(brands|products~?)\}/, `${f}: cifra de LOOKIT sin rellenar`);
    for (const p of projects) assert.ok(html.includes(`id="${p.id}"`), `${f} · ${p.id}`);
  }
});
