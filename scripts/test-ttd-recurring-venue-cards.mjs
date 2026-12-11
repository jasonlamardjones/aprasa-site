#!/usr/bin/env node
// Regression coverage for the EVERGREEN RECURRING-VENUE discovery cards
// Project03: Taverna/Nautilus (16 September2026), Le Metalo (11 December2026).
//
// scripts/test-things-to-do-event-schema.mjs proves the validator enforces the
// recurring-venue SHAPE. This file proves the shipped RESULT: what the approved
// records actually say, where they actually point, what media they actually
// use, that both locales resolve from governed copy with no English fallback,
// that the committed surfaces are exactly what the generator produces, and --
// most importantly -- that none of the claims this card type exists to avoid
// made it onto a public page.
//
// The CineMindelo and Jazzy Bird HOLD assertions remain. Project03 cleared
// Le Metalo on11 December2026; its exact positive expectations are pinned below.
//
// Usage: node scripts/test-ttd-recurring-venue-cards.mjs

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { t } from './lib/locale.mjs';
import { RECURRING_VENUE, OCCURRENCE_DATE_FIELDS } from './lib/things-to-do-kinds.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { passed += 1; console.log(`PASS — ${name}`); }
  else { failures.push(`${name}${detail ? `: ${detail}` : ''}`); console.log(`FAIL — ${name}${detail ? `: ${detail}` : ''}`); }
}
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const events = JSON.parse(read(path.join('data', 'things-to-do-events.json')));
const manifest = JSON.parse(read(path.join('internal', 'provider-media-manifest.json')));
const asOf = JSON.parse(read(path.join('data', 'things-to-do-currentness.json'))).as_of;

const SHARED_ASSET = 'assets/card-media/things-to-do/live-performance-category-fallback.webp';
const SOURCE_MASTER = 'assets/card-media/things-to-do/source/A_PRASA_TTD_Fallback_Live_Performance_4x3_v1.png';

const EXPECTED = {
  'taverna-live-music': {
    provider: 'Taverna',
    checkedAt: '2026-09-16',
    sourceUrl: 'https://cvcultural.cv/eventos/agenda-semanal-musica-ao-vivo-na-taverna-11',
    actionUrl: 'https://www.facebook.com/TavernaMindelo',
    sourceType: 'third-party-cultural-schedule-listing',
    en: {
      title: 'Live Music at Taverna / Rua Pedonal',
      where: 'Taverna · Rua Pedonal, Mindelo',
      body: 'Taverna hosts recurring live-music programming on Rua Pedonal in Mindelo. Check the current schedule source for the latest details.',
      action: 'View current schedule',
      checked: 'Checked 16 September 2026 against the approved current schedule source.',
    },
    pt: {
      title: 'Música ao vivo na Taverna / Rua Pedonal',
      where: 'Taverna · Rua Pedonal, Mindelo',
      body: 'A Taverna apresenta regularmente música ao vivo na Rua Pedonal, em Mindelo. Consulte a fonte da programação atual para ver as informações mais recentes.',
      action: 'Ver programação atual',
      checked: 'Revisto em 16 de setembro de 2026 com base na fonte aprovada da programação atual.',
    },
  },
  'nautilus-live-music': {
    provider: 'Nautilus',
    checkedAt: '2026-09-16',
    sourceUrl: 'https://cvcultural.cv/eventos/agenda-musica-ao-vivo-no-nautilus',
    actionUrl: 'https://www.facebook.com/Nautilus.Mindelo',
    sourceType: 'third-party-cultural-schedule-listing',
    en: {
      title: 'Live Music at Nautilus',
      where: 'Nautilus · Avenida Marginal, beside Centro Cultural do Mindelo',
      body: 'Nautilus hosts recurring live-music programming on Avenida Marginal in Mindelo. Check the current schedule source for the latest details.',
      action: 'View current schedule',
      checked: 'Checked 16 September 2026 against the approved current schedule source.',
    },
    pt: {
      title: 'Música ao vivo no Nautilus',
      where: 'Nautilus · Avenida Marginal, junto ao Centro Cultural do Mindelo',
      body: 'O Nautilus apresenta regularmente música ao vivo na Avenida Marginal, em Mindelo. Consulte a fonte da programação atual para ver as informações mais recentes.',
      action: 'Ver programação atual',
      checked: 'Revisto em 16 de setembro de 2026 com base na fonte aprovada da programação atual.',
    },
  },
  'le-metalo-live-music': {
    provider: 'Le Metalo',
    checkedAt: '2026-12-11',
    sourceUrl: 'https://lemetalo.cv/live-music-mindelo/',
    actionUrl: 'https://lemetalo.cv/live-music-mindelo/',
    sourceType: 'official-organizer-page',
    en: {
      title: 'Live Music at Le Metalo',
      where: 'Le Metalo – Restaurante Musical · Rua Capitão Heitor de Azevedo, Mindelo, São Vicente, Cabo Verde',
      body: "Recurring live music at Le Metalo restaurant in central Mindelo. Check the venue's current programme for performance dates and details.",
      action: 'View current programme',
      checked: 'Checked 11 December 2026 against the approved current programme source.',
    },
    pt: {
      title: 'Música ao vivo no Le Metalo',
      where: 'Le Metalo – Restaurante Musical · Rua Capitão Heitor de Azevedo, Mindelo, São Vicente, Cabo Verde',
      body: 'Música ao vivo recorrente no restaurante Le Metalo, no centro do Mindelo. Consulte a programação atual do espaço para conhecer as datas e os detalhes das atuações.',
      action: 'Ver programação atual',
      checked: 'Revisto em 11 de dezembro de 2026 com base na fonte aprovada da programação atual.',
    },
  },
};

const ids = Object.keys(EXPECTED);
const byId = new Map(events.records.map((r) => [r.id, r]));

// --- 1. canonical records ---------------------------------------------------
for (const id of ids) {
  const rec = byId.get(id);
  check(`${id}: canonical record exists`, Boolean(rec));
  if (!rec) continue;
  const spec = EXPECTED[id];
  check(`${id}: kind is ${RECURRING_VENUE}`, rec.kind === RECURRING_VENUE, rec.kind);
  check(`${id}: governed provider`, rec.provider === spec.provider, rec.provider);
  // The governed checked date, byte-exact. Nothing may derive it from a build
  // clock, a commit time, a file mtime or the source page.
  check(`${id}: governed checked_at is ${spec.checkedAt}`, rec.checked_at === spec.checkedAt, rec.checked_at);
  check(`${id}: evidence source_url remains the approved source`, rec.source_url === spec.sourceUrl, rec.source_url);
  // Project 03 classified these sources on 17 September 2026. cvcultural.cv is
  // a THIRD-PARTY cultural agenda, not the venue's own channel, and the
  // classification is what tells a later reader how much weight the linked
  // schedule carries. It is internal metadata and renders nowhere, which is
  // exactly why it needs pinning here: no public surface would ever reveal a
  // regression in it.
  check(`${id}: governed source_type classification`, rec.source_type === spec.sourceType, rec.source_type);
  // Evergreen gateway, never an occurrence: Event-family structured data is
  // invalid for this kind at the record level as well as at render time.
  check(`${id}: declares WebPage structured data`, rec.seo?.schema_type === 'WebPage', rec.seo?.schema_type);
  check(`${id}: card action points at the approved durable provider destination`, rec.card_action?.url === spec.actionUrl, rec.card_action?.url);
  check(`${id}: makes no admission claim`, rec.free_admission === null, String(rec.free_admission));
  check(`${id}: carries no occurrence field`,
    OCCURRENCE_DATE_FIELDS.every((f) => !(f in rec)),
    OCCURRENCE_DATE_FIELDS.filter((f) => f in rec).join(', '));
}

// --- 2. shared category media ----------------------------------------------
check('the approved Live Performance master is committed as the source asset', exists(SOURCE_MASTER));
check('the derived web asset is committed', exists(SHARED_ASSET));
for (const id of ids) {
  const rec = byId.get(id);
  check(`${id}: uses the shared Live Performance category asset`, rec?.media?.asset === SHARED_ASSET, rec?.media?.asset);
  check(`${id}: declares the master's 4:3 1200x900 geometry`,
    rec?.media?.width === 1200 && rec?.media?.height === 900, `${rec?.media?.width}x${rec?.media?.height}`);
  // Generic category art carries no alt-text claim about the specific record:
  // it depicts neither this venue nor any performance at it.
  check(`${id}: shared category art is decorative (empty alt)`, rec?.media?.alt === '', JSON.stringify(rec?.media?.alt));
}
const venueManifest = ids.map((id) => manifest.records.find((m) => m.title === byId.get(id)?.media_manifest_title));
check('each recurring record resolves to a media-manifest entry', venueManifest.every(Boolean));
for (const entry of venueManifest.filter(Boolean)) {
  check(`manifest "${entry.title}": declared as A PRASA category media, not provider-authentic`,
    entry.media_type === 'aprasa-category' && entry.media_state === 'fallback-final',
    `${entry.media_type}/${entry.media_state}`);
  check(`manifest "${entry.title}": points at the shared asset`, entry.media_asset === SHARED_ASSET, entry.media_asset);
}
check('all recurring manifest entries share one asset (it is a category fallback, not venue media)',
  new Set(venueManifest.filter(Boolean).map((m) => m.media_asset)).size === 1);

// --- 3. EN/PT resolve from governed copy, with no English fallback ----------
const GOVERNED_SUFFIXES = [
  'title', 'summary', 'display.status', 'display.meta', 'display.checked',
  'card_action.label', 'detail.body', 'detail.checked', 'detail.action_label',
  'detail.fact.where.label', 'detail.fact.where.value_display',
  'seo.description', 'seo.title',
];
for (const id of ids) {
  for (const suffix of GOVERNED_SUFFIXES) {
    const key = `event.${id}.${suffix}`;
    let en = null;
    let pt = null;
    let error = '';
    try { en = t(key, 'en'); pt = t(key, 'pt'); } catch (e) { error = e.message; }
    check(`${key}: resolves in EN and PT`, Boolean(en) && Boolean(pt), error);
  }
  // A PT page must never silently show the English string. Where the approved
  // PT copy legitimately equals the EN copy it is a proper name plus an
  // address, so the two are compared only on the prose keys.
  for (const suffix of ['title', 'summary', 'detail.body', 'card_action.label', 'seo.title', 'seo.description']) {
    const key = `event.${id}.${suffix}`;
    check(`${key}: PT differs from EN (no silent English fallback)`, t(key, 'en') !== t(key, 'pt'));
  }
}

// --- 4. rendered surfaces ---------------------------------------------------
for (const id of ids) {
  const spec = EXPECTED[id];
  for (const [locale, prefix] of [['en', ''], ['pt', 'pt/']]) {
    const rel = `${prefix}things-to-do/${id}/index.html`;
    check(`${rel}: exists`, exists(rel));
    if (!exists(rel)) continue;
    const html = read(rel);
    const want = spec[locale];
    check(`${rel}: renders the approved ${locale.toUpperCase()} title`, html.includes(`<h1>${want.title}</h1>`));
    check(`${rel}: renders the approved venue summary`, html.includes(want.where));
    check(`${rel}: renders the approved evergreen description`, html.includes(want.body.replaceAll("'", '&#039;')));
    check(`${rel}: renders the approved outbound action label`, html.includes(want.action));
    check(`${rel}: renders the approved checked line`, html.includes(want.checked));
    check(`${rel}: links the exact approved durable provider destination`, html.includes(`href="${spec.actionUrl}"`));
    check(`${rel}: uses the shared category asset`, html.includes('live-performance-category-fallback.webp'));
    // Evergreen cards state no occurrence, so no Event node may be serialized.
    check(`${rel}: serializes no Event structured data`,
      html.includes('"@type": "WebPage"') && !/"@type":\s*"\w*Event"/.test(html));
    check(`${rel}: publishes no startDate/endDate/eventStatus`,
      !/"(startDate|endDate|eventStatus)"/.test(html));
  }
}

// --- 5. no claim this card type exists to avoid ----------------------------
// Scoped to the record article, so unrelated site chrome cannot trip it, and
// with the governed provenance line removed from that scope.
//
// The checked line is the ONE place a date is authorized on this card type,
// and it is a verification date, not an occurrence: "Checked 16 September 2026
// against the approved current schedule source". Leaving it inside the scan
// would make the calendar-date rule fire on the very string Project 09
// approved. So it is excised here and asserted byte-exact immediately below --
// the rule being enforced is "no occurrence claim ANYWHERE OUTSIDE the
// governed provenance line", which is the actual product rule.
const CHECKED_LINE = /<p class="checked">[\s\S]*?<\/p>/g;
const FORBIDDEN = [
  [/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i, 'weekday name'],
  [/\b(segunda|terça|quarta|quinta|sexta|sábado|domingo)(-feira)?\b/i, 'PT weekday name'],
  [/\b\d{1,2}[h:]\d{2}\b/, 'clock time'],
  [/\b\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/i, 'calendar date'],
  [/\b\d{1,2}\s+de\s+(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i, 'PT calendar date'],
  [/\bevery\s+(week|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i, 'weekly-schedule promise'],
  [/\b(todas as semanas|todos os (sábados|domingos))\b/i, 'PT weekly-schedule promise'],
  [/\b(free admission|entrada livre|entrada gratuita|grátis)\b/i, 'admission claim'],
];
for (const id of ids) {
  for (const [locale, prefix] of [['en', ''], ['pt', 'pt/']]) {
    const rel = `${prefix}things-to-do/${id}/index.html`;
    if (!exists(rel)) continue;
    const html = read(rel);
    const article = html
      .slice(html.indexOf('<article'), html.indexOf('</article>'))
      .replace(CHECKED_LINE, '');
    for (const [pattern, what] of FORBIDDEN) {
      const hit = article.match(pattern);
      check(`${rel}: asserts no ${what}`, hit === null, hit ? `found ${JSON.stringify(hit[0])}` : '');
    }
    // Excised above, so prove it is present and is exactly the approved string.
    check(`${rel}: still carries its governed checked line`, html.includes(EXPECTED[id][locale].checked));
    // ...and prove the excision cannot hide a second, unapproved date: the
    // article must contain exactly one checked line.
    check(`${rel}: carries exactly one provenance line`,
      (html.slice(html.indexOf('<article'), html.indexOf('</article>')).match(CHECKED_LINE) || []).length === 1);
  }
}

// --- 6. HOLD venues stay absent --------------------------------------------
const HOLD = [
  ['CineMindelo', /cine\s*mindelo/i],
  ['Jazzy Bird', /jazzy/i],
];
const ttdSurfaces = [];
for (const rec of events.records) {
  for (const prefix of ['', 'pt/']) {
    const rel = `${prefix}${rec.detail_page}index.html`;
    if (exists(rel)) ttdSurfaces.push(rel);
  }
}
const homeThingsRegion = (rel) => {
  const html = read(rel);
  const start = html.indexOf('<!-- BEGIN GENERATED EVENT:');
  const end = html.lastIndexOf('<!-- END GENERATED EVENT:');
  return start === -1 || end === -1 ? '' : html.slice(start, end);
};
for (const [name, pattern] of HOLD) {
  check(`${name}: has no canonical Things-to-Do record`,
    !events.records.some((r) => pattern.test(r.id) || pattern.test(r.title)));
  check(`${name}: has no Things-to-Do detail route`,
    !ttdSurfaces.some((rel) => pattern.test(rel)));
  check(`${name}: appears on no Things-to-Do detail page`,
    !ttdSurfaces.some((rel) => pattern.test(read(rel))));
  check(`${name}: absent from the generated Home Things-to-Do regions`,
    !pattern.test(homeThingsRegion('index.html')) && !pattern.test(homeThingsRegion('pt/index.html')));
  check(`${name}: absent from the sitemap`, !pattern.test(read('sitemap.xml')));
}
// The Cinema master is approved future media. It must not have been installed,
// because installing it here would have no published record to belong to.
check('the Movie Night / Cinema master is not committed',
  !fs.existsSync(path.join(ROOT, 'assets', 'card-media', 'things-to-do', 'source',
    'A_PRASA_TTD_Fallback_Movie_Night_Cinema_4x3_v1.png')));

// --- 7. determinism / committed output is in sync --------------------------
// Runs the real generator for both locales into a throwaway copy of the
// repository and compares what it produces against what is committed. A
// difference means either the generator is non-deterministic or the committed
// surfaces drifted from their source of truth.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-recurring-venue-'));
  fs.cpSync(ROOT, dir, { recursive: true, filter: (src) => !src.includes(`${path.sep}.git`) });
  const runs = [
    ['--locale=en', '--write'],
    ['--locale=pt', '--home=pt/index.html', '--write'],
  ];
  let ok = true;
  let detail = '';
  for (const args of runs) {
    const r = spawnSync('node', [path.join(dir, 'scripts', 'generate-things-to-do.mjs'), `--as-of=${asOf}`, ...args],
      { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) { ok = false; detail = `generator exited ${r.status}: ${r.stderr}`; }
  }
  if (ok) {
    const compared = ['index.html', 'pt/index.html'];
    for (const id of ids) compared.push(`things-to-do/${id}/index.html`, `pt/things-to-do/${id}/index.html`);
    for (const rel of compared) {
      if (read(rel) !== fs.readFileSync(path.join(dir, rel), 'utf8')) {
        ok = false;
        detail = `${rel} differs from a fresh generation`;
        break;
      }
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  check('regenerating both locales reproduces the committed surfaces byte-for-byte', ok, detail);
}

// --- 8. the renderer never trusts a copied schema_type ---------------------
//
// Independent review (Codex, PR #105) found that the recurring-venue branch
// read `record.seo?.schema_type ?? 'WebPage'`, so a record created by copying a
// dated event -- the obvious way to add the next one -- could carry "Event" or
// "ExhibitionEvent" straight through into published JSON-LD.
//
// The canonical validator now rejects that record, but the validator is NOT a
// precondition of generation: scripts/build-all.mjs drives the generator
// directly and never invokes it. So this proves the renderer itself, by
// poisoning the corpus and generating WITHOUT validating -- exactly the path a
// real build would take.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-schema-type-'));
  fs.cpSync(ROOT, dir, { recursive: true, filter: (src) => !src.includes(`${path.sep}.git`) });
  const eventsPath = path.join(dir, 'data', 'things-to-do-events.json');
  const doc = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
  const poisoned = { 'taverna-live-music': 'Event', 'nautilus-live-music': 'ExhibitionEvent' };
  for (const rec of doc.records) {
    if (poisoned[rec.id]) rec.seo.schema_type = poisoned[rec.id];
  }
  fs.writeFileSync(eventsPath, `${JSON.stringify(doc, null, 2)}\n`);

  // Confirm the poisoned corpus is exactly what the validator is there to
  // catch -- otherwise this case could pass vacuously against clean data.
  const validated = spawnSync('node', [path.join(dir, 'scripts', 'validate-things-to-do-events.mjs')],
    { cwd: dir, encoding: 'utf8' });
  check('the canonical validator rejects a poisoned recurring-venue schema_type',
    validated.status !== 0 && /must set seo\.schema_type to "WebPage"/.test(`${validated.stdout}${validated.stderr}`),
    `exit ${validated.status}`);

  // Generate anyway, the way build-all.mjs does: no validator in the path.
  let generated = true;
  let detail = '';
  for (const args of [['--locale=en', '--write'], ['--locale=pt', '--home=pt/index.html', '--write']]) {
    const r = spawnSync('node', [path.join(dir, 'scripts', 'generate-things-to-do.mjs'), `--as-of=${asOf}`, ...args],
      { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) { generated = false; detail = `generator exited ${r.status}: ${r.stderr}`; }
  }
  check('generation still succeeds against the poisoned corpus', generated, detail);

  if (generated) {
    for (const id of ids) {
      for (const prefix of ['', 'pt/']) {
        const rel = `${prefix}things-to-do/${id}/index.html`;
        const html = fs.readFileSync(path.join(dir, rel), 'utf8');
        const ld = html.slice(html.indexOf('<script type="application/ld+json">'),
          html.indexOf('</script>', html.indexOf('<script type="application/ld+json">')));
        check(`poisoned ${rel}: still serializes @type WebPage`, ld.includes('"@type": "WebPage"'), ld.trim().slice(0, 120));
        check(`poisoned ${rel}: emits no Event-family @type`, !/"@type":\s*"\w*Event"/.test(ld));
        check(`poisoned ${rel}: emits no occurrence properties`, !/"(startDate|endDate|eventStatus)"/.test(ld));
      }
    }
    // The guard is scoped to this kind. A dated event in the same generated
    // run keeps reading its own governed schema_type.
    const datedEn = fs.readFileSync(path.join(dir, 'things-to-do', 'sinergia-da-materia', 'index.html'), 'utf8');
    check('dated-event structured data is unaffected by the recurring-venue guard',
      datedEn.includes('"@type": "ExhibitionEvent"') && datedEn.includes('"startDate"'));
  }
  fs.rmSync(dir, { recursive: true, force: true });
}

// The superseded classification must not reappear anywhere in the corpus --
// on these approved records or on any record added later.
{
  const offenders = events.records
    .filter((r) => r.source_type === 'official-schedule-listing')
    .map((r) => r.id);
  check('the superseded "official-schedule-listing" classification is absent from the corpus',
    offenders.length === 0, offenders.join(', '));
}

console.log(`\nRecurring-venue card tests: ${passed}/${passed + failures.length} passed.`);
if (failures.length) {
  console.error('\nFailures:');
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
