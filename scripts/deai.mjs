// scripts/deai.mjs
//
// Transforma el export "standalone" original (source/) en el index.html que se
// publica, aplicando retoques quirúrgicos para que el sitio no se vea tan
// "generado por IA": suaviza el verde neón, quita la numeración robótica de
// secciones, unifica el mantra en inglés a una línea en español y pule el
// <head> (título real, meta/OG, favicon, lang).
//
// El original NO se toca; todo es reemplazo de string sobre una copia.
// Re-ejecutable: `node scripts/deai.mjs`. Para ajustar look, edita las
// constantes de abajo y vuelve a correr.

import { readFileSync, writeFileSync } from 'node:fs';

const SRC = new URL('../source/Uptime - Sitio Web (standalone).html', import.meta.url);
const OUT = new URL('../index.html', import.meta.url);

// ── Ajustes de marca (cámbialos y re-corre el script) ───────────────────────
const ACCENT      = '#22B36B';      // verde acento (antes #00D451 neón)
const ACCENT_DARK = '#1A8C53';      // verde oscuro/gradiente (antes #00B546)
const ACCENT_RGB  = '34,179,107';   // = #22B36B en rgb() (antes 0,212,81)

const TAGLINE      = 'Siempre al aire';
const TAGLINE_LIVE = 'Siempre transmitiendo';

const TITLE = 'UPTIME — Estudio de contenido';
const DESC  = 'UPTIME es un estudio de contenido y producción audiovisual. Te entregamos un sistema que rinde: estrategia, producción y performance en una sola señal.';

// Bloque que reemplaza al <title> de relleno del export: título real + meta
// tags + Open Graph + favicon. Lo leen los crawlers/redes (no ejecutan el JS).
const HEAD = `<title>${TITLE}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${DESC}">
  <meta name="theme-color" content="#0A0A0A">
  <meta name="robots" content="index, follow">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${TITLE}">
  <meta property="og:description" content="${DESC}">
  <meta property="og:locale" content="es_ES">
  <meta name="twitter:card" content="summary">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">`;

// ── Mapa de reemplazos (orden importa: frases largas antes que cortas) ───────
const EDITS = [
  // a) Suavizar el verde neón
  ['#00D451', ACCENT],
  ['#00B546', ACCENT_DARK],
  ['0,212,81', ACCENT_RGB],

  // b) Quitar la numeración robótica de secciones (eyebrows "NN / …")
  ['01 / 09 · HERO',          'HERO'],
  ['01 / CAPACIDADES',        'CAPACIDADES'],
  ['02 / EL PROTOCOLO UPTIME','EL PROTOCOLO UPTIME'],
  ['03 / CASOS DE ÉXITO',     'CASOS DE ÉXITO'],
  ['03 / LECTURA DE SEÑAL',   'LECTURA DE SEÑAL'],
  ['05 / ESTABLECER CONEXIÓN','ESTABLECER CONEXIÓN'],
  ['01 / SEÑAL',              'SEÑAL'],
  ['02 / ESTRATEGIA',         'ESTRATEGIA'],
  ['03 / PRODUCCIÓN',         'PRODUCCIÓN'],
  ['04 / OPTIMIZACIÓN',       'OPTIMIZACIÓN'],

  // c) Unificar el mantra en inglés → español (ticker + hero + footer + splash)
  ['CONTENT ALWAYS ON — ALWAYS LIVE', `${TAGLINE} — siempre transmitiendo`],
  ['Content Always On — Always Live', `${TAGLINE} — siempre transmitiendo`],
  ['CONTENT ALWAYS ON.', `${TAGLINE}.`],
  ['CONTENT ALWAYS ON',  TAGLINE],
  ['ALWAYS ON.',  `${TAGLINE}.`],
  ['ALWAYS LIVE.', `${TAGLINE_LIVE}.`],
  ['ALWAYS ON',   TAGLINE, { optional: true }],   // catch-all: puede ser 0 si ya no quedan
  ['ALWAYS LIVE', TAGLINE_LIVE, { optional: true }],

  // d) Pulido del envoltorio (head + splash de carga)
  // OJO: lang solo en el documento EXTERNO. El <html> del template vive dentro
  // de un string JSON con comillas escapadas; inyectarle comillas crudas rompe
  // el JSON. Por eso usamos un ancla con saltos de línea reales (solo existe en
  // el HTML externo; el template está minificado dentro del JSON).
  ['<!DOCTYPE html>\n<html>\n<head>', '<!DOCTYPE html>\n<html lang="es">\n<head>'],
  ['<title>Bundled Page</title>', HEAD],
  ['Unpacking...', 'Cargando…'],
  // Mensajes de estado del cargador (parpadean en la esquina durante la carga)
  [`'Unpacking ' + uuids.length + ' assets...'`, `'Cargando…'`],
  [`'Rendering...'`, `'Cargando…'`],
  [`'Error: missing bundle data'`, `'Error al cargar'`],
  [`'Error unpacking: '`, `'Error al cargar: '`],
];

// ── Aplicar ─────────────────────────────────────────────────────────────────
let html = readFileSync(SRC, 'utf8');
let failed = false;

for (const [from, to, opts = {}] of EDITS) {
  const n = html.split(from).length - 1;
  const tag = from.length > 32 ? from.slice(0, 32) + '…' : from;
  if (n === 0) {
    if (opts.optional) { console.log(`·   0×  ${tag}  (opcional, nada que hacer)`); continue; }
    console.error(`✗ NO ENCONTRADO: "${tag}"`);
    failed = true;
    continue;
  }
  html = html.split(from).join(to);
  console.log(`✓ ${String(n).padStart(3)}×  ${tag}  →  ${to.length > 40 ? to.slice(0, 40) + '…' : to}`);
}

// Red de seguridad: no debe quedar inglés del mantra ni verde viejo
const leftovers = [];
for (const probe of ['#00D451', '#00B546', '0,212,81', 'ALWAYS', 'Bundled Page', 'Unpacking']) {
  const n = html.split(probe).length - 1;
  if (n > 0) leftovers.push(`${probe} (${n})`);
}
if (leftovers.length) {
  console.error('⚠  Quedan rastros sin transformar:', leftovers.join(', '));
  failed = true;
}

// Red de seguridad crítica: los islotes JSON del bundler deben seguir siendo
// JSON válido. Si un reemplazo metió comillas crudas u otra cosa que rompe el
// parseo, el sitio mostraría "Error al cargar". Abortamos antes de escribir.
for (const t of ['manifest', 'ext_resources', 'template']) {
  const m = html.match(new RegExp(`<script type="__bundler/${t}">([\\s\\S]*?)</script>`));
  if (!m) continue;
  try {
    JSON.parse(m[1]);
    console.log(`✓ JSON "${t}" válido`);
  } catch (e) {
    console.error(`✗ JSON "${t}" INVÁLIDO: ${e.message}`);
    failed = true;
  }
}

if (failed) {
  console.error('\n✗ Abortado: algún reemplazo no se aplicó. index.html NO se escribió.');
  process.exit(1);
}

writeFileSync(OUT, html);
console.log(`\n✓ index.html generado (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
