#!/usr/bin/env node
// Bounded regression tests for behaviour the Things-to-Do collection hub
// introduces and that no incumbent test already covers:
//
//   1. Home is the approved limited preview and the hub is the full eligible
//      collection, in canonical order, in both locales.
//   2. The empty state is reachable from canonical currentness output, and no
//      expired record is surfaced as filler in its place. Live inventory is
//      never zero, so this is exercised through a synthetic fixture.
//   3. Generation is deterministic and idempotent for a given --as-of.
//   4. REVIEW_DUE records stay ordinary public hub cards: not dropped, not
//      labelled a past event, and given no new badge or copy.
//   5. The hub gate is not vacuous — each membership, locale, CTA and schema
//      rule is shown to actually fail when the surface is wrong.
//   6. The technical-SEO audit follow-ups hold and cannot regress: internal
//      Home links stay in canonical directory form, every Things-to-Do return
//      control resolves to its own locale's collection route, and the governed
//      runtime fallback strings all resolve per locale, including the section
//      fallback note Project 09 approved after the hub tranche shipped it
//      unresolved.
//
// Every case runs the SHIPPED generator and the SHIPPED validator inside a
// throwaway copy of the repository, so what is under test is the real
// pipeline, not a reimplementation of it.
//
// Usage: node scripts/test-things-to-do-hub.mjs

import fs from 'node:fs';
import { isolateMinimalEventFixture } from './lib/minimal-event-test-fixture.mjs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { t } from './lib/locale.mjs';
import { HOME_PREVIEW_IDS, HOME_PREVIEW_LIMIT, HOME_PREVIEW_PENDING_PUBLICATION_IDS, THINGS_TO_DO_HUB_PUBLIC, hubOutputPath, hubCanonical, homePreviewRecords, isPubliclyPublishable, collectionRecords, unknownHomePreviewIds } from './lib/things-to-do-collection.mjs';
import { isPubliclyCurrent, currentnessState, REVIEW_DUE } from './lib/things-to-do-currentness.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EVENTS = path.join('data', 'things-to-do-events.json');
const EN_HUB = path.join('things-to-do', 'index.html');
const PT_HUB = path.join('pt', 'things-to-do', 'index.html');

let passed = 0;
const failures = [];

function check(name, ok, detail = '') {
  if (ok) { passed += 1; console.log(`PASS — ${name}`); }
  else { failures.push(`${name}${detail ? `: ${detail}` : ''}`); console.log(`FAIL — ${name}${detail ? `: ${detail}` : ''}`); }
}

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-hub-test-'));
  fs.cpSync(ROOT, dir, { recursive: true, filter: (src) => !src.includes(`${path.sep}.git`) });
  isolateMinimalEventFixture(dir);
  return dir;
}

function run(dir, script, args) {
  const r = spawnSync('node', [path.join(dir, 'scripts', script), ...args], { cwd: dir, encoding: 'utf8' });
  return { status: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

/**
 * Reactivate the collection hub inside a sandbox — the WHOLE republication,
 * not just the flag.
 *
 * The hub is temporarily unpublished in the repository
 * (THINGS_TO_DO_HUB_PUBLIC in scripts/lib/things-to-do-collection.mjs), so the
 * generator no longer emits it. Every hub assertion in this file is coverage of
 * architecture we intend to REACTIVATE, not of something we removed, so rather
 * than delete that coverage the sandbox republishes and exercises the real
 * renderer end to end: membership, canonical ordering, the empty state,
 * canonical/hreflang, EN/PT equivalence, determinism, and the negative gates.
 *
 * Three things have to be restored, and that is the point of doing it here
 * rather than by flipping a boolean: republication is NOT flag-only.
 *
 *   1. the flag, which restores hub emission, the sitemap route and the
 *      breadcrumb on GENERATED detail pages;
 *   2. the Home call to action, which lives in the authored index.html;
 *   3. the breadcrumb on the two HAND-AUTHORED detail pages, which no
 *      generator owns.
 *
 * If a future change makes republication need a fourth step, this helper stops
 * producing a valid published baseline and the negative-coverage cases below
 * fail — which is the alarm we want, rather than discovering it at reactivation.
 *
 * Every edit is confined to the throwaway copy; the repository stays dormant.
 */
const HOME_HUB_CTA = '      <p><a class="primary-cta" href="things-to-do/">Explore Things to Do <span aria-hidden="true">\u2192</span></a></p>\n';
const AUTHORED_DETAIL_PAGES = [
  'things-to-do/water-adventure-activities-mindelo/index.html',
  'things-to-do/street-art-mindelo/index.html',
];

function restoreHomeHubCta(home) {
  const shelfOpen = '<section class="shelf" id="things-to-do"';
  const shelfStart = home.indexOf(shelfOpen);
  if (shelfStart === -1) {
    throw new Error('enableHub: Home Things-to-Do shelf not found — update this helper');
  }
  // Match the container/shelf close, not the grid/container/shelf triple:
  // the approved empty Upcoming Events slot sits after the grid.
  const anchor = '    </div>\n  </section>';
  const anchorAt = home.indexOf(anchor, shelfStart);
  if (anchorAt === -1) {
    throw new Error('enableHub: Home Things-to-Do section anchor not found — update this helper');
  }
  // The anchor's own </section> must be the shelf's closing tag; anything else
  // means the match belongs to a later section.
  if (home.indexOf('</section>', shelfStart) !== anchorAt + anchor.indexOf('</section>')) {
    throw new Error('enableHub: Home Things-to-Do section anchor is not the shelf close — update this helper');
  }
  const restored =
    home.slice(0, anchorAt) +
    HOME_HUB_CTA + anchor +
    home.slice(anchorAt + anchor.length);
  // Prove the restored call to action really is inside the shelf.
  const ctaAt = restored.indexOf(HOME_HUB_CTA.trim());
  if (ctaAt < shelfStart || ctaAt > restored.indexOf('</section>', shelfStart)) {
    throw new Error('enableHub: restored Home call to action landed outside the Things-to-Do shelf');
  }
  return restored;
}

function enableHub(dir) {
  const file = path.join(dir, 'scripts', 'lib', 'things-to-do-collection.mjs');
  const source = fs.readFileSync(file, 'utf8');
  const disabled = 'export const THINGS_TO_DO_HUB_PUBLIC = false;';
  const enabled = 'export const THINGS_TO_DO_HUB_PUBLIC = true;';
  // Idempotent: the determinism cases generate twice into one sandbox.
  if (source.includes(enabled)) return;
  if (!source.includes(disabled)) {
    throw new Error('enableHub: THINGS_TO_DO_HUB_PUBLIC declaration not found — update this helper');
  }
  fs.writeFileSync(file, source.replace(disabled, enabled));

  // 2. The Home call to action, in the authored EN source.
  //
  // It belongs at the END OF THE THINGS-TO-DO SHELF, and the closing-tag
  // sequence that ends that shelf is NOT unique: it ends six sections in
  // index.html, the first of them the hero. Matching the sequence alone would
  // restore the call to action in the wrong section, and the CTA assertion —
  // which reads the page, not the section — would still pass, so the sandbox
  // would quietly stop being a faithful reactivation. The shelf is therefore
  // located first and the sequence is accepted only as that shelf's own close.
  const homeFile = path.join(dir, 'index.html');
  const home = fs.readFileSync(homeFile, 'utf8');
  const restored = restoreHomeHubCta(home);
  fs.writeFileSync(homeFile, restored);

  // 3. The breadcrumb on the two hand-authored detail pages.
  for (const relative of AUTHORED_DETAIL_PAGES) {
    const target = path.join(dir, relative);
    const html = fs.readFileSync(target, 'utf8');
    const marker = '    <!-- Collection breadcrumb removed while';
    const start = html.indexOf(marker);
    if (start === -1) throw new Error(`enableHub: dormancy note not found in ${relative} — update this helper`);
    const end = html.indexOf('-->', start) + '-->\n'.length;
    const nav = '    <nav class="breadcrumb" aria-label="Breadcrumb">\n      <a href="../">\u2190 Things to Do</a>\n    </nav>\n';
    fs.writeFileSync(target, html.slice(0, start) + nav + html.slice(end));
  }

  // Propagate the restored EN copy into the PT surfaces the localizer owns.
  const localized = run(dir, 'build-static-pages.mjs', ['--write']);
  if (localized.status !== 0) throw new Error(`enableHub: PT localization failed: ${localized.out}`);
}

/** Full both-locale generation, exactly as scripts/build-all.mjs sequences it. */
function generate(dir, asOf) {
  enableHub(dir);
  const en = run(dir, 'generate-things-to-do.mjs', [`--as-of=${asOf}`, '--locale=en', '--write']);
  if (en.status !== 0) throw new Error(`EN generation failed: ${en.out}`);
  const pt = run(dir, 'generate-things-to-do.mjs', [`--as-of=${asOf}`, '--locale=pt', '--home=pt/index.html', '--write']);
  if (pt.status !== 0) throw new Error(`PT generation failed: ${pt.out}`);
  // The sitemap is derived from what was just emitted, and while the hub is
  // republished in this sandbox it must list the hub routes the validator now
  // expects. The committed sitemap has no hub routes (the repository is
  // dormant), so a sandbox that skipped this would fail on a stale artifact
  // rather than on anything it is testing.
  const sitemap = run(dir, 'build-sitemap.mjs', ['--write']);
  if (sitemap.status !== 0) throw new Error(`sitemap generation failed: ${sitemap.out}`);
}

// Home membership is the GOVERNED CURATED SELECTION (Project 03,
// EXPAND_HOME_PREVIEW, 17 September 2026), not a count and not a prefix of
// hub order. The expected ids are stated here independently of the module
// that produces them, so a change to HOME_PREVIEW_IDS has to be made
// deliberately in two places rather than silently redefining "approved".
//
// Project 03, URDI 2026 (23 November 2026) appends ONE explicit sixth id after
// the five incumbent ids, which keep their ids and order. The incumbents are
// restated on their own below so the sixth can never reorder or replace one.
const INCUMBENT_HOME_PREVIEW = Object.freeze([
  'cartinha-dholanda-mindelo-2026',
  'sinergia-da-materia',
  'voyage-obi-margo-kafe-djan-djan-2026',
  'taverna-live-music',
  'nautilus-live-music',
]);
const URDI_ID = 'urdi-2026-mindelo';
const LE_METALO_ID = 'le-metalo-live-music';
const APPROVED_HOME_PREVIEW = Object.freeze([...INCUMBENT_HOME_PREVIEW, URDI_ID, LE_METALO_ID]);

// The approved selected ids that a given canonical corpus actually carries.
// URDI is selected ahead of its publication (the guarded writer adds the
// record later), so until then it is selected but not yet a record.
const approvedPresent = (records) => APPROVED_HOME_PREVIEW.filter((id) => records.some((record) => record.id === id));

// The last committed as_of at which every approved record was still current.
// The full five-record selection is asserted here, at a fixed date, so that
// assertion keeps running after a selected record factually expires.
const ALL_SELECTED_CURRENT_AS_OF = '2026-09-21';

/**
 * The approved selection, in approved order, minus selected records that are
 * not published or not publicly current at asOf. Selection is necessary, not
 * sufficient: an expired selected record leaves Home and its slot is NOT
 * backfilled. `exclude` names a record a fixture has moved out of publication.
 */
function expectedHomeAt(records, asOf, exclude = null) {
  const byId = new Map(records.map((record) => [record.id, record]));
  return APPROVED_HOME_PREVIEW.filter((id) => {
    const record = byId.get(id);
    return id !== exclude && record?.publication_state === 'published' && isPubliclyCurrent(record, asOf);
  });
}

const cardIds = (html) => [...html.matchAll(/<article class="resource-card" data-event-id="([^"]+)"/g)].map((m) => m[1]);
const read = (dir, relative) => fs.readFileSync(path.join(dir, relative), 'utf8');

/**
 * One record's hub card, or null when it has none.
 *
 * The synthesized-closing-day rule below is a statement about ONE record's own
 * card -- a month-precision record must never acquire a closing day it does not
 * have -- so it has to be evaluated against that card, not against the whole
 * page. Scanned page-wide it also reads every OTHER card, and a day-precision
 * record whose governed copy legitimately names a day in the same month (an
 * exhibition closing 15 November, say) would fail an assertion about a record
 * it is not.
 */
function cardFor(html, id) {
  const open = `<article class="resource-card" data-event-id="${id}"`;
  const start = html.indexOf(open);
  if (start === -1) return null;
  const end = html.indexOf('</article>', start);
  return end === -1 ? null : html.slice(start, end + '</article>'.length);
}

/**
 * Ids of the canonical records that actually carry month precision. This
 * selects the SUBJECTS of the rule from canonical data; the expected outcome
 * below is still stated independently, so a record silently losing its month
 * precision drops out of the subject list and the count assertion catches it.
 */
function monthPrecisionIds(dir) {
  const records = JSON.parse(read(dir, EVENTS)).records;
  // Published month-precision records only: a withdrawn record is not a hub member.
  return records.filter((record) => record.end_precision === 'month' && isPubliclyPublishable(record)).map((record) => record.id);
}

const FIFTY_ANOS_ID = '50-anos-de-memoria-criacao-e-resistencia';

/**
 * 50 Anos is WITHDRAWN in the committed corpus (Project 03 ruling of 19 November 2026), so it is
 * no longer a hub member and can no longer exercise the published REVIEW_DUE rule on its own.
 * Inside a throwaway sandbox ONLY, publish it again so the generic hub rule -- a published
 * month-precision record stays an ordinary public card once its month boundary passes -- keeps
 * real coverage against real governed data. The committed withdrawn state is asserted separately
 * in block 4b and never touched.
 */
function publishFiftyAnosFixture(dir) {
  const file = path.join(dir, EVENTS);
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const record = doc.records.find((item) => item.id === FIFTY_ANOS_ID);
  record.publication_state = 'published';
  fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
}

// Targeted shelf-anchor regression. Synthetic HTML only; never changes Home.
{
  const slot = '      <!-- BEGIN GENERATED UPCOMING EVENTS --><!-- END GENERATED UPCOMING EVENTS -->\n';
  const prefix = '<section class="hero">\n    </div>\n  </section>\n';
  const shelf = '<section class="shelf" id="things-to-do">\n    <div>\n      <div>cards\n      </div>\n';
  const close = '    </div>\n  </section>';
  const suffix = '\n<section class="shelf" id="later">\n    </div>\n  </section>';
  for (const [label, between] of [['legacy', ''], ['approved empty slot', slot]]) {
    const home = prefix + shelf + between + close + suffix;
    const restored = restoreHomeHubCta(home);
    check(`hub fixture anchor (${label}): CTA is inside the intended shelf, after the slot`,
      restored === prefix + shelf + between + HOME_HUB_CTA + close + suffix);
    check(`hub fixture anchor (${label}): no existing Home bytes are changed`,
      restored.replace(HOME_HUB_CTA, '') === home);
  }
  for (const [label, home] of [
    ['missing shelf', prefix + suffix],
    ['anchor only in later shelf', prefix + shelf + slot + '  </section>' + suffix],
    ['nested section before the expected shelf close', prefix + shelf + slot + '<section>nested</section>\n' + close + suffix],
    ['missing closing anchor', prefix + shelf + slot],
  ]) {
    let error;
    try { restoreHomeHubCta(home); } catch (caught) { error = caught; }
    check(`hub fixture anchor refuses ${label}`, error instanceof Error && error.message.startsWith('enableHub:'));
  }
}

// ---------------------------------------------------------------------------
// 1. Preview / collection split, both locales, at the committed as_of.
// ---------------------------------------------------------------------------
{
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const dir = sandbox();
  try {
    generate(dir, asOf);
    const enHub = cardIds(read(dir, EN_HUB));
    const ptHub = cardIds(read(dir, PT_HUB));
    const enHome = cardIds(read(dir, 'index.html'));
    const ptHome = cardIds(read(dir, 'pt/index.html'));

    // At the committed as_of the approved selection may already have lost a
    // record to factual expiry. The expectation is the approved list minus
    // exactly those records -- never a backfill, never a reorder.
    const records = JSON.parse(read(dir, EVENTS)).records;
    const expectedHome = expectedHomeAt(records, asOf);
    // Only ids the corpus carries can have "dropped": a selected id with no
    // record yet (URDI before its guarded publication) was never on Home.
    const droppedSelected = approvedPresent(records).filter((id) => !expectedHome.includes(id));
    check('Home preview is exactly the approved curated selection less expired selected records (EN)',
      JSON.stringify(enHome) === JSON.stringify(expectedHome), `got [${enHome}] expected [${expectedHome}]`);
    check('Home preview is exactly the approved curated selection less expired selected records (PT)',
      JSON.stringify(ptHome) === JSON.stringify(expectedHome), `got [${ptHome}] expected [${expectedHome}]`);
    check(`Home preview never exceeds the ${APPROVED_HOME_PREVIEW.length} approved records (EN)`, enHome.length <= APPROVED_HOME_PREVIEW.length, `got ${enHome.length}`);
    check(`Home preview never exceeds the ${APPROVED_HOME_PREVIEW.length} approved records (PT)`, ptHome.length <= APPROVED_HOME_PREVIEW.length, `got ${ptHome.length}`);
    check('Home preview is not emptied at the committed as_of', enHome.length > 0, `got [${enHome}]`);
    // Independent of the currentness module: every selected record that left
    // Home did so because its own day-precision end date has passed, so the
    // selection cannot shrink silently through a broken eligibility rule.
    for (const id of droppedSelected) {
      const record = records.find((r) => r.id === id);
      // A selected record may also leave Home because it is WITHDRAWN (a
      // publication decision, not a currentness one), which is not an expiry.
      if (record?.publication_state === 'withdrawn') {
        check(`dropped selected record ${id} left Home because it is withdrawn`,
          !enHome.includes(id) && !ptHome.includes(id), `publication_state=${record.publication_state}`);
        continue;
      }
      check(`dropped selected record ${id} has a day-precision end_date before ${asOf}`,
        Boolean(record?.end_date) && record.end_precision !== 'month' && record.end_date < asOf,
        `end_date=${record?.end_date} end_precision=${record?.end_precision}`);
    }
    // The mirror rule, also independent of the currentness module: no record
    // still on Home has a day-precision end date before asOf, so a broken
    // eligibility rule cannot keep a factually past event on Home either.
    for (const id of enHome) {
      const record = records.find((r) => r.id === id);
      check(`Home record ${id} has no day-precision end_date before ${asOf}`,
        !(record?.end_date && record.end_precision !== 'month' && record.end_date < asOf),
        `end_date=${record?.end_date} end_precision=${record?.end_precision}`);
    }
    // The eligible record Project 03 deliberately did NOT select stays off Home
    // while remaining a full member of the collection. This is the assertion
    // that would fail if the curated selection ever decayed back into
    // "the first N eligible records".
    // 50 Anos was this control until Project 03 withdrew it from current discovery on 19 November
    // 2026. It is now absent from Home AND from the hub in both locales: withdrawal removes it from
    // every actionable surface. (The eligible-but-unselected rule itself stays covered by the
    // Phase 2B preview-backfill test, whose sandbox keeps an eligible unselected record.)
    check('withdrawn 50 Anos is absent from Home and from the hub (EN)',
      !enHome.includes(FIFTY_ANOS_ID) && !enHub.includes(FIFTY_ANOS_ID),
      `home=[${enHome}] hub=[${enHub}]`);
    check('withdrawn 50 Anos is absent from Home and from the hub (PT)',
      !ptHome.includes(FIFTY_ANOS_ID) && !ptHub.includes(FIFTY_ANOS_ID), `home=[${ptHome}] hub=[${ptHub}]`);
    // Home is a SUBSEQUENCE of hub order, not a prefix of it: every Home record
    // is a collection member, and the two surfaces never contradict each other
    // on relative order, but the curated selection may skip records.
    check('every Home preview record is a hub collection member (EN)',
      enHome.every((id) => enHub.includes(id)), `home=[${enHome}] hub=[${enHub}]`);
    check('Home preview preserves hub relative order (EN)',
      JSON.stringify(enHub.filter((id) => enHome.includes(id))) === JSON.stringify(enHome),
      `home=[${enHome}] hub=[${enHub}]`);
    check('EN and PT hubs present identical record membership and order',
      JSON.stringify(enHub) === JSON.stringify(ptHub), `en=[${enHub}] pt=[${ptHub}]`);
    check('EN and PT Home previews present identical record membership and order',
      JSON.stringify(enHome) === JSON.stringify(ptHome), `en=[${enHome}] pt=[${ptHome}]`);
    check('hub carries at least as many records as the Home preview', enHub.length >= enHome.length);
    check('hub validator passes on freshly generated surfaces',
      run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]).status === 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 1b. The full approved selection, at a fixed as_of where every
//     selected record is current. Kept separate from block 1 so it does not
//     depend on the committed as_of advancing past a selected record's end.
// ---------------------------------------------------------------------------
{
  const asOf = ALL_SELECTED_CURRENT_AS_OF;
  const dir = sandbox();
  try {
    // Fixture only: publish every approved record in the sandbox copy so the
    // all-five-selected case stays exercised while a selected record is withdrawn
    // in the committed data. The repository's own data is never written.
    const fixtureData = JSON.parse(read(dir, EVENTS));
    for (const record of fixtureData.records) {
      if (APPROVED_HOME_PREVIEW.includes(record.id)) record.publication_state = 'published';
    }
    fs.writeFileSync(path.join(dir, EVENTS), JSON.stringify(fixtureData, null, 2) + '\n');
    generate(dir, asOf);
    const records = JSON.parse(read(dir, EVENTS)).records;
    // Every approved id the corpus carries, in approved order. Until URDI's
    // record is published this is the five incumbents; once it is, all six.
    const presentApproved = approvedPresent(records);
    check(`fixture: every approved record the corpus carries is published and current at ${asOf}`,
      JSON.stringify(expectedHomeAt(records, asOf)) === JSON.stringify(presentApproved),
      `got [${expectedHomeAt(records, asOf)}]`);
    check('fixture: the five incumbent ids are always carried by the corpus',
      JSON.stringify(presentApproved.slice(0, INCUMBENT_HOME_PREVIEW.length)) === JSON.stringify(INCUMBENT_HOME_PREVIEW));
    for (const [locale, file] of [['EN', 'index.html'], ['PT', 'pt/index.html']]) {
      const home = cardIds(read(dir, file));
      check(`Home preview is exactly the approved curated selection at ${asOf} (${locale})`,
        JSON.stringify(home) === JSON.stringify(presentApproved), `got [${home}]`);
      check(`Home preview shows exactly ${presentApproved.length} records at ${asOf} (${locale})`, home.length === presentApproved.length, `got ${home.length}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 2. Empty state from canonical currentness output (synthetic fixture).
//    Live inventory is never zero, so zero eligibility is produced the only
//    honest way: by marking every canonical record expired in a throwaway copy.
// ---------------------------------------------------------------------------
{
  const asOf = '2026-09-02';
  const dir = sandbox();
  try {
    const data = JSON.parse(read(dir, EVENTS));
    const allTitles = data.records.map((r) => r.title);
    data.records = data.records.map((r) => ({ ...r, publication_state: 'expired' }));
    fs.writeFileSync(path.join(dir, EVENTS), `${JSON.stringify(data, null, 2)}\n`);
    generate(dir, asOf);

    for (const [locale, file, expected] of [
      ['EN', EN_HUB, 'There aren’t any current Things-to-Do listings available right now.'],
      ['PT', PT_HUB, 'Neste momento, não há propostas atuais disponíveis em O que fazer na A PRASA.'],
    ]) {
      const html = read(dir, file);
      check(`${locale} hub renders the approved empty state when nothing is eligible`, html.includes(expected));
      check(`${locale} hub renders no cards when nothing is eligible`, cardIds(html).length === 0, `got [${cardIds(html)}]`);
      check(`${locale} hub surfaces no expired record as filler`,
        !allTitles.some((title) => html.includes(`<h3>${title}</h3>`)));
    }
    check('EN Home shows no preview cards when nothing is eligible', cardIds(read(dir, 'index.html')).length === 0);
    check('PT Home shows no preview cards when nothing is eligible', cardIds(read(dir, 'pt/index.html')).length === 0);
    check('hub validator passes on the empty-state surfaces',
      run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]).status === 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 3. Determinism and idempotence.
// ---------------------------------------------------------------------------
{
  const dir = sandbox();
  try {
    generate(dir, '2026-08-24');
    const firstEn = read(dir, EN_HUB);
    const firstPt = read(dir, PT_HUB);
    generate(dir, '2026-08-24');
    check('repeated generation for the same --as-of is byte-identical (EN hub)', read(dir, EN_HUB) === firstEn);
    check('repeated generation for the same --as-of is byte-identical (PT hub)', read(dir, PT_HUB) === firstPt);

    // A different tracked date must produce a different, correct membership,
    // and returning to the first date must reproduce the first output exactly.
    generate(dir, '2026-08-30');
    const laterEn = read(dir, EN_HUB);
    check('a different --as-of changes hub membership', laterEn !== firstEn);
    generate(dir, '2026-08-24');
    check('generation depends only on canonical data and --as-of, not on prior output',
      read(dir, EN_HUB) === firstEn);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 4. REVIEW_DUE preservation at the November month boundary.
// ---------------------------------------------------------------------------
{
  const asOf = '2026-11-01';
  const dir = sandbox();
  try {
    // No published review-due record remains in the committed corpus, so the sandbox republishes
    // 50 Anos (fixture only) to keep the PUBLISHED REVIEW_DUE hub rule genuinely exercised.
    publishFiftyAnosFixture(dir);
    generate(dir, asOf);
    for (const [locale, file] of [['EN', EN_HUB], ['PT', PT_HUB]]) {
      const html = read(dir, file);
      // The published review-due record at this boundary is the 50 Anos fixture; withdrawn
      // Sinergia is excluded from collection membership.
      check(`${locale} hub keeps the published review-due record (50 Anos fixture)`, cardIds(html).includes(FIFTY_ANOS_ID), `got [${cardIds(html)}]`);
      check(`${locale} hub excludes withdrawn Sinergia`, !cardIds(html).includes('sinergia-da-materia'), `got [${cardIds(html)}]`);
      check(`${locale} hub does not label a review-due record a past event`,
        !html.includes('Past event') && !html.includes('Evento já realizado'));
      check(`${locale} hub introduces no REVIEW_DUE badge or copy`, !/REVIEW.?DUE/i.test(html));
      const monthIds = monthPrecisionIds(dir);
      check(`${locale} hub has a card for every month-precision record`,
        monthIds.length > 0 && monthIds.every((id) => cardFor(html, id) !== null), `month-precision ids [${monthIds}]`);
      for (const id of monthIds) {
        const card = cardFor(html, id) ?? '';
        check(`${locale} hub publishes no synthesized closing day for month-precision record ${id}`,
          !/(\b[0-9]{1,2}\b[ ]+(de[ ]+)?(November|novembro))|((November|novembro)[ ]+\b[0-9]{1,2}\b)/.test(card), card);
        check(`${locale} hub emits no data-event-end for month-precision record ${id}`,
          !card.includes('data-event-end'), card);
      }
      check(`${locale} hub serializes no endDate for a month-precision record`, !html.includes('"endDate"'));
    }
    check('hub validator passes at the review-due boundary',
      run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]).status === 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 4b. WITHDRAWN 50 Anos at and after the November month boundary, on the COMMITTED corpus.
//     Project 03 ruling 19 November 2026: WITHDRAW_FROM_CURRENT_DISCOVERY /
//     EXACT_END_DATE_NOT_APPROVED. Withdrawal leaves every actionable surface but keeps the
//     historical routes and the outstanding evidence review, and never invents a closing day.
// ---------------------------------------------------------------------------
{
  const asOf = '2026-11-01';
  const dir = sandbox();
  try {
    generate(dir, asOf);
    for (const [locale, file, home] of [['EN', EN_HUB, 'index.html'], ['PT', PT_HUB, 'pt/index.html']]) {
      const ids = cardIds(read(dir, file));
      check(`${locale} hub excludes withdrawn 50 Anos and withdrawn Sinergia at the November boundary`,
        !ids.includes(FIFTY_ANOS_ID) && !ids.includes('sinergia-da-materia'), `got [${ids}]`);
      check(`${locale} Home carries no withdrawn 50 Anos card at the November boundary`,
        !cardIds(read(dir, home)).includes(FIFTY_ANOS_ID));
    }
    check('hub validator passes with no published review-due record',
      run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]).status === 0);
    // Withdrawn month-precision records are NOT publication-blocking, but the evidence review is
    // never discharged by the withdrawal: it is reported every run as a non-actionable advisory.
    const review = run(dir, 'validate-things-to-do-currentness.mjs', [`--as-of=${asOf}`]);
    check('withdrawn 50 Anos is not a publication-blocking REVIEW-DUE failure (exit 0)', review.status === 0, `status=${review.status} ${review.out}`);
    check('withdrawn 50 Anos is not reported as an actionable REVIEW-DUE record',
      !review.out.includes(`REVIEW-DUE ${FIFTY_ANOS_ID}`), review.out);
    check('withdrawn 50 Anos keeps its outstanding evidence-review advisory',
      review.out.includes(`EVIDENCE-REVIEW (withdrawn) ${FIFTY_ANOS_ID}`), review.out);
    check('withdrawn 50 Anos does not leak into the Phase 2B deterministic drift grammar',
      !new RegExp(`^\\s*-\\s+${FIFTY_ANOS_ID}:\\s`, 'm').test(review.out), review.out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 4c. The withdrawn 50 Anos record and its two historical routes, as committed.
// ---------------------------------------------------------------------------
{
  const corpus = JSON.parse(fs.readFileSync(path.join(ROOT, EVENTS), 'utf8')).records;
  const fifty = corpus.find((r) => r.id === FIFTY_ANOS_ID);
  check('50 Anos is withdrawn and keeps month precision, 2026-11 and no exact end date',
    fifty?.publication_state === 'withdrawn' && fifty.end_precision === 'month'
      && fifty.end_month === '2026-11' && fifty.end_date === null,
    JSON.stringify({ s: fifty?.publication_state, p: fifty?.end_precision, m: fifty?.end_month, d: fifty?.end_date }));
  check('50 Anos keeps its opening date and venue identity',
    fifty?.start_date === '2026-07-23' && fifty.provider === 'CNAD' && fifty.location?.name === 'Galeria Bela Duarte, CNAD');
  check('50 Anos keeps the evidence-review state: month boundary reached on 2026-11-01',
    currentnessState(fifty, '2026-11-01') === REVIEW_DUE);
  check('withdrawn 50 Anos is not a collection member or Home preview record, before or after the boundary',
    ['2026-10-12', '2026-11-01', '2026-11-19'].every((day) =>
      !collectionRecords(corpus, day).some((r) => r.id === FIFTY_ANOS_ID)
      && !homePreviewRecords(corpus, day).some((r) => r.id === FIFTY_ANOS_ID)));
  const exactNovemberDay = /(\b[0-9]{1,2}\b[ ]+(de[ ]+)?(November|novembro))|((November|novembro)[ ]+\b[0-9]{1,2}\b)/i;
  for (const [locale, route] of [['en', 'things-to-do/50-anos-de-memoria-criacao-e-resistencia/index.html'],
                                 ['pt', 'pt/things-to-do/50-anos-de-memoria-criacao-e-resistencia/index.html']]) {
    check(`withdrawn 50 Anos historical route is retained (${locale})`, fs.existsSync(path.join(ROOT, route)));
    const html = fs.readFileSync(path.join(ROOT, route), 'utf8');
    check(`withdrawn 50 Anos page carries the access disclosure heading and body (${locale})`,
      html.includes('class="access-notice"')
        && html.includes(t(`event.${FIFTY_ANOS_ID}.access_notice_heading`, locale))
        && html.includes(t(`event.${FIFTY_ANOS_ID}.access_notice_body`, locale)));
    check(`withdrawn 50 Anos page asserts no EventScheduled status (${locale})`, !html.includes('EventScheduled'));
    check(`withdrawn 50 Anos page serializes no endDate and no data-event-end (${locale})`,
      !html.includes('"endDate"') && !html.includes('data-event-end'));
    check(`withdrawn 50 Anos page states no exact November day and never the unapproved 2026-11-14 (${locale})`,
      !exactNovemberDay.test(html) && !html.includes('2026-11-14'));
    check(`withdrawn 50 Anos page no longer claims the exhibition is on view (${locale})`,
      !/on view into November 2026\.<\/p>|e está em exibição até novembro de 2026/.test(html));
  }
}

// ---------------------------------------------------------------------------
// 5. Negative coverage — the hub gate must actually fail on a wrong surface.
// ---------------------------------------------------------------------------
{
  const asOf = '2026-09-02';
  const mutations = [
    ['a hub card removed', (dir) => {
      const html = read(dir, EN_HUB);
      const start = html.indexOf('<article class="resource-card" data-event-id="4-campeonato-nacional-senior-de-boxe"');
      const end = html.indexOf('</article>', start) + '</article>'.length;
      fs.writeFileSync(path.join(dir, EN_HUB), html.slice(0, start) + html.slice(end));
    }],
    ['an expired record added to the hub', (dir) => {
      const html = read(dir, EN_HUB);
      fs.writeFileSync(path.join(dir, EN_HUB), html.replace(
        '<div class="resource-grid things-grid">',
        '<div class="resource-grid things-grid">\n      <article class="resource-card" data-event-id="mon-pikenin" data-checked="2026-08-17">\n        <h3>Mon Pikenin</h3>\n      </article>'
      ));
    }],
    ['a fourth card added to the Home preview', (dir) => {
      const html = read(dir, 'index.html');
      fs.writeFileSync(path.join(dir, 'index.html'), html.replace(
        '<!-- BEGIN GENERATED EVENT: 4-campeonato-nacional-senior-de-boxe -->',
        '<!-- BEGIN GENERATED EVENT: 4-campeonato-nacional-senior-de-boxe -->\n        <article class="resource-card" data-event-id="4-campeonato-nacional-senior-de-boxe" data-checked="2026-09-02"><h3>4.º Campeonato Nacional Sénior de Boxe</h3></article>'
      ));
    }],
    ['English chrome left on the PT hub', (dir) => {
      const html = read(dir, PT_HUB);
      fs.writeFileSync(path.join(dir, PT_HUB), html.replace(
        '<h1>O que fazer em Mindelo e São Vicente</h1>',
        '<h1>Things to Do in Mindelo &amp; São Vicente</h1>'
      ));
    }],
    ['the hub CTA replaced by another surface’s label', (dir) => {
      const html = read(dir, EN_HUB);
      fs.writeFileSync(path.join(dir, EN_HUB), html.replaceAll('>View details</a>', '>See event</a>'));
    }],
    ['Event schema duplicated onto the hub', (dir) => {
      const html = read(dir, EN_HUB);
      fs.writeFileSync(path.join(dir, EN_HUB), html.replace(
        '</head>',
        '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Event",\n  "name": "duplicate"\n}\n</script>\n</head>'
      ));
    }],
    ['the hub route dropped from the sitemap', (dir) => {
      const xml = read(dir, 'sitemap.xml');
      fs.writeFileSync(path.join(dir, 'sitemap.xml'), xml.replace('  <url>\n    <loc>https://aprasa.org/things-to-do/</loc>\n  </url>\n', ''));
    }],
    ['a detail breadcrumb pointed away from the collection', (dir) => {
      const file = path.join('things-to-do', 'eclipse-yuran-henrique', 'index.html');
      const html = read(dir, file);
      fs.writeFileSync(path.join(dir, file), html.replace('<a href="../">← Things to Do</a>', '<a href="../../index.html#things-to-do">← Things to Do</a>'));
    }],
    ['the Home hub call to action removed', (dir) => {
      const html = read(dir, 'index.html');
      fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/<p><a class="primary-cta" href="things-to-do\/">[\s\S]*?<\/a><\/p>\n/, ''));
    }],
  ];

  for (const [name, mutate] of mutations) {
    const dir = sandbox();
    try {
      generate(dir, asOf);
      run(dir, 'build-sitemap.mjs', ['--write']);
      const before = run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]);
      if (before.status !== 0) throw new Error(`baseline surface already fails the hub gate: ${before.out}`);
      mutate(dir);
      const after = run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]);
      check(`hub gate rejects: ${name}`, after.status !== 0, 'validator passed a surface it should reject');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Technical-SEO audit follow-ups: canonical internal links and governed
//    runtime strings, with negative coverage for both gates.
// ---------------------------------------------------------------------------
{
  const asOf = '2026-09-02';
  const dir = sandbox();
  try {
    check('canonical internal-link gate passes on the committed tree',
      run(dir, 'validate-canonical-internal-links.mjs', []).status === 0);
    check('governed runtime-string gate passes on the committed tree',
      run(dir, 'validate-runtime-locale-strings.mjs', []).status === 0);

    // EN detail pages return to /things-to-do/, PT detail pages to
    // /pt/things-to-do/ — asserted here on resolved routes, independently of
    // the validator that also checks it.
    generate(dir, asOf);
    for (const [prefix, expected] of [['', '/things-to-do/'], ['pt/', '/pt/things-to-do/']]) {
      const file = `${prefix}things-to-do/eclipse-yuran-henrique/index.html`;
      const html = read(dir, file);
      const href = html.match(/<nav class="breadcrumb"[\s\S]*?<a href="([^"]+)"/)[1];
      const resolved = new URL(href, new URL(file, 'https://aprasa.org/')).pathname;
      check(`${expected} is where the ${prefix ? 'PT' : 'EN'} detail return control resolves`, resolved === expected, `got ${resolved}`);
      check(`${prefix || 'EN'} detail return control is not a Home fragment`, !href.includes('#'));
    }

    // Touched/generated surfaces use canonical directory Home links.
    for (const file of ['index.html', 'pt/index.html', EN_HUB, PT_HUB, 'things-to-do/eclipse-yuran-henrique/index.html', 'about/index.html', 'mindelo-essentials/index.html']) {
      check(`${file} carries no index.html Home document link`,
        !/href="(\.\.\/)*index\.html/.test(read(dir, file)));
    }
    check('sitemap publishes no index.html variant', !read(dir, 'sitemap.xml').includes('index.html'));

    // EN runtime fallback strings are unchanged from the audited English.
    const enBlock = JSON.parse(read(dir, 'index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1]);
    check('EN runtime fallback label is unchanged', enBlock.mediaFallbackLabel === 'Things to Do');
    check('EN runtime fallback note is unchanged',
      enBlock.mediaFallbackNote === 'A PRASA editorial thumbnail — not an image of this specific activity.');
    const ptBlock = JSON.parse(read(dir, 'pt/index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1]);
    check('PT runtime fallback label resolves to approved Portuguese', ptBlock.mediaFallbackLabel === 'O que fazer');
    check('PT runtime fallback note resolves to approved Portuguese',
      ptBlock.mediaFallbackNote === 'Miniatura editorial da A PRASA — não é uma imagem desta atividade específica.');
    check('EN section fallback note is unchanged',
      enBlock.sectionThumbnailNote === 'A PRASA section thumbnail — not provider-specific imagery.');
    check('PT section fallback note resolves to approved Portuguese',
      ptBlock.sectionThumbnailNote === 'Miniatura da secção A PRASA — imagem não específica do prestador.');
    check('PT section fallback note preserves the protected brand string',
      ptBlock.sectionThumbnailNote.includes('A PRASA'));
    check('no governed runtime string is left in English on the PT block',
      Object.entries(ptBlock).every(([key, value]) => value !== enBlock[key]));
    check('prasa-launch.js hardcodes no Portuguese fallback copy',
      !read(dir, 'prasa-launch.js').includes('Miniatura editorial da A PRASA')
      && !read(dir, 'prasa-launch.js').includes('Miniatura da secção A PRASA'));

    // Locale switching / fallback rendering is deterministic: the same build
    // reproduces byte-identical governed blocks.
    const beforeEn = read(dir, 'index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1];
    const beforePt = read(dir, 'pt/index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1];
    run(dir, 'build-static-pages.mjs', ['--write']);
    check('governed runtime blocks are deterministic across rebuilds (EN)',
      read(dir, 'index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1] === beforeEn);
    check('governed runtime blocks are deterministic across rebuilds (PT)',
      read(dir, 'pt/index.html').match(/id="i18n-strings">([\s\S]*?)<\/script>/)[1] === beforePt);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  const auditMutations = [
    ['canonical-link gate rejects: a Home link reverted to index.html', 'validate-canonical-internal-links.mjs', (dir) => {
      const html = read(dir, 'about/index.html');
      fs.writeFileSync(path.join(dir, 'about/index.html'), html.replace('href="../"', 'href="../index.html"'));
    }],
    // Needs the REPUBLISHED state: detail pages carry no breadcrumb while the
    // collection is dormant, so there is nothing to revert. The rule itself is
    // retained for reactivation, so the case is kept and run against a
    // republished sandbox rather than deleted.
    ['canonical-link gate rejects: a breadcrumb reverted to a Home fragment', 'validate-canonical-internal-links.mjs', (dir) => {
      const file = path.join('things-to-do', 'eclipse-yuran-henrique', 'index.html');
      const html = read(dir, file);
      fs.writeFileSync(path.join(dir, file), html.replace('<a href="../">', '<a href="../../index.html#things-to-do">'));
    }, { republished: true }],
    ['canonical-link gate rejects: an index.html URL in the sitemap', 'validate-canonical-internal-links.mjs', (dir) => {
      const xml = read(dir, 'sitemap.xml');
      fs.writeFileSync(path.join(dir, 'sitemap.xml'), xml.replace('<loc>https://aprasa.org/</loc>', '<loc>https://aprasa.org/index.html</loc>'));
    }],
    ['runtime-string gate rejects: English left in the PT block', 'validate-runtime-locale-strings.mjs', (dir) => {
      const html = read(dir, 'pt/index.html');
      fs.writeFileSync(path.join(dir, 'pt/index.html'), html.replace('"mediaFallbackLabel":"O que fazer"', '"mediaFallbackLabel":"Things to Do"'));
    }],
    ['runtime-string gate rejects: an ungoverned string written into a block', 'validate-runtime-locale-strings.mjs', (dir) => {
      const html = read(dir, 'pt/index.html');
      fs.writeFileSync(path.join(dir, 'pt/index.html'), html.replace('{"mediaFallbackLabel"', '{"inventedNote":"nota inventada","mediaFallbackLabel"'));
    }],
    ['runtime-string gate rejects: a runtime default with no governed key', 'validate-runtime-locale-strings.mjs', (dir) => {
      const js = read(dir, 'prasa-launch.js');
      fs.writeFileSync(path.join(dir, 'prasa-launch.js'), js.replace(
        '    mediaFallbackLabel: "Things to Do",',
        '    mediaFallbackLabel: "Things to Do",\n    untrackedNote: "Untracked runtime copy.",'
      ));
    }],
    ['runtime-string gate rejects: the newly approved PT note reverted to English', 'validate-runtime-locale-strings.mjs', (dir) => {
      const html = read(dir, 'pt/index.html');
      fs.writeFileSync(path.join(dir, 'pt/index.html'), html.replace(
        '"sectionThumbnailNote":"Miniatura da secção A PRASA — imagem não específica do prestador."',
        '"sectionThumbnailNote":"A PRASA section thumbnail — not provider-specific imagery."'
      ));
    }],
    ['runtime-string gate rejects: the governed block removed from PT Home', 'validate-runtime-locale-strings.mjs', (dir) => {
      const html = read(dir, 'pt/index.html');
      fs.writeFileSync(path.join(dir, 'pt/index.html'), html.replace(/<script type="application\/json" id="i18n-strings">[\s\S]*?<\/script>\n?/, ''));
    }],
    ['runtime-string gate rejects: a Portuguese value hardcoded into the runtime', 'validate-runtime-locale-strings.mjs', (dir) => {
      const js = read(dir, 'prasa-launch.js');
      fs.writeFileSync(path.join(dir, 'prasa-launch.js'), js.replace(
        'mediaFallbackLabel: "Things to Do",',
        'mediaFallbackLabel: "Things to Do", ptLabel: "O que fazer",'
      ));
    }],
  ];

  for (const [name, validator, mutate, options = {}] of auditMutations) {
    const dir = sandbox();
    try {
      if (options.republished) {
        const asOfRepublished = JSON.parse(read(dir, 'data/things-to-do-currentness.json')).as_of;
        generate(dir, asOfRepublished);
      }
      const before = run(dir, validator, []);
      if (before.status !== 0) throw new Error(`baseline already fails ${validator}: ${before.out}`);
      mutate(dir);
      check(name, run(dir, validator, []).status !== 0, 'validator passed a surface it should reject');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Temporary unpublishing of the collection hub.
//
//    Everything above proves the hub still WORKS when republished. This
//    section proves it is currently NOT published — the two claims the
//    founder's approval actually rests on, kept apart so neither can quietly
//    stand in for the other.
// ---------------------------------------------------------------------------
{
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;

  check('the repository declares the collection hub unpublished',
    THINGS_TO_DO_HUB_PUBLIC === false, `THINGS_TO_DO_HUB_PUBLIC is ${THINGS_TO_DO_HUB_PUBLIC}`);

  for (const locale of ['en', 'pt']) {
    check(`${hubOutputPath(locale)} is absent from the committed tree`,
      !fs.existsSync(path.join(ROOT, hubOutputPath(locale))));
  }

  // Absence must be genuine, not a stale artifact: a full generation must not
  // put the hub back.
  const dir = sandbox();
  try {
    const en = run(dir, 'generate-things-to-do.mjs', [`--as-of=${asOf}`, '--locale=en', '--write']);
    const pt = run(dir, 'generate-things-to-do.mjs', [`--as-of=${asOf}`, '--locale=pt', '--home=pt/index.html', '--write']);
    check('a dormant full generation exits cleanly', en.status === 0 && pt.status === 0);
    for (const locale of ['en', 'pt']) {
      check(`a dormant generation does not emit ${hubOutputPath(locale)}`,
        !fs.existsSync(path.join(dir, hubOutputPath(locale))));
    }
    // ...and it must still produce every detail page and the Home preview.
    const records = JSON.parse(read(dir, EVENTS)).records.filter((r) => r.kind === 'dated-event');
    check('a dormant generation still writes every EN detail page',
      records.every((r) => fs.existsSync(path.join(dir, r.detail_page, 'index.html'))));
    check('a dormant generation still writes every PT detail page',
      records.every((r) => fs.existsSync(path.join(dir, 'pt', r.detail_page, 'index.html'))));
    check('a dormant generation still renders the Home preview',
      cardIds(read(dir, 'index.html')).length > 0 && cardIds(read(dir, 'pt/index.html')).length > 0);

    const sitemapRun = run(dir, 'build-sitemap.mjs', ['--write']);
    check('a dormant sitemap build exits cleanly', sitemapRun.status === 0);
    const sitemap = read(dir, 'sitemap.xml');
    for (const locale of ['en', 'pt']) {
      check(`the sitemap omits the unpublished ${locale.toUpperCase()} hub route`,
        !sitemap.includes(`<loc>${hubCanonical(locale)}</loc>`));
    }
    check('the sitemap retains every dated-event detail route',
      records.every((r) => sitemap.includes(`<loc>https://aprasa.org/${r.detail_page}</loc>`)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // No shipped surface may link into either unpublished route.
  const htmlFiles = [];
  (function walk(rel) {
    for (const entry of fs.readdirSync(path.join(ROOT, rel || '.'), { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const next = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(next);
      else if (entry.name.endsWith('.html')) htmlFiles.push(next);
    }
  })('');
  const linking = htmlFiles.filter((rel) => {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    return /href="(?:\.\.\/)*(?:pt\/)?things-to-do\/"/.test(html) || html.includes('href="/things-to-do/"') || html.includes('href="/pt/things-to-do/"');
  });
  check('no shipped page links into either unpublished hub route',
    linking.length === 0, linking.join(', '));

  // The Home call to action is gone in BOTH locales, by governed label.
  for (const [locale, homeFile] of [['en', 'index.html'], ['pt', 'pt/index.html']]) {
    const html = fs.readFileSync(path.join(ROOT, homeFile), 'utf8');
    check(`${homeFile} no longer carries the governed hub call to action`,
      !html.includes(t('home.things.hub_action', locale)));
  }

  // Detail pages keep a same-locale Home route in the header, so suppressing
  // the breadcrumb strands nobody.
  for (const [locale, prefix, homeHref] of [['en', '', '../../'], ['pt', 'pt/', '../../../pt/']]) {
    const sample = `${prefix}things-to-do/mon-pikenin/index.html`;
    const html = fs.readFileSync(path.join(ROOT, sample), 'utf8');
    check(`${sample} keeps a same-locale Home link in the header`,
      html.includes(`href="${homeHref}"`));
    check(`${sample} carries no collection breadcrumb while dormant`,
      !html.includes('<nav class="breadcrumb"'));
  }

  // The governed hub copy is retained, not deleted — reactivation needs it.
  for (const key of ['home.things.hub_action', 'things.hub.h1', 'things.hub.intro', 'things.hub.empty_state']) {
    check(`governed key ${key} is retained for reactivation`,
      Boolean(t(key, 'en')) && Boolean(t(key, 'pt')));
  }
}

// ---------------------------------------------------------------------------
// N. The curated selection is NECESSARY, NOT SUFFICIENT.
//
// Naming a record in HOME_PREVIEW_IDS may add it to Home; it must never keep a
// record there that may not be shown. Two independent axes decide that, and
// selection satisfies neither:
//
//   currentness        collectionRecords() / isPubliclyCurrent()
//   publication state  isPubliclyPublishable() -- a whitelist of "published"
//
// Independent review (Codex, PR #106) found the second axis missing: membership
// resolved through currentness alone, and isPubliclyCurrent() treats only
// publication_state "expired" as expired, so a WITHDRAWN or DRAFT record read as
// perfectly current and would have stayed on Home. Each state is driven through
// the real generator, in both locales, end to end.
// ---------------------------------------------------------------------------
for (const state of ['expired', 'withdrawn', 'draft']) {
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const dir = sandbox();
  try {
    // Move one SELECTED record out of public publication, in the sandbox only.
    const eventsPath = path.join(dir, EVENTS);
    const doc = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
    const target = doc.records.find((record) => record.id === 'taverna-live-music');
    check(`${state}: the fixture found its selected subject`, Boolean(target));
    target.publication_state = state;
    fs.writeFileSync(eventsPath, `${JSON.stringify(doc, null, 2)}\n`);

    generate(dir, asOf);
    const enHome = cardIds(read(dir, 'index.html'));
    const ptHome = cardIds(read(dir, 'pt/index.html'));

    check(`${state}: a SELECTED record in this state is absent from Home (EN)`,
      !enHome.includes('taverna-live-music'), `home=[${enHome}]`);
    check(`${state}: a SELECTED record in this state is absent from Home (PT)`,
      !ptHome.includes('taverna-live-music'), `home=[${ptHome}]`);
    // The rest of the selection is untouched, and the gap is NOT backfilled by
    // the next eligible record -- that would be the count-based rule returning.
    // Expected: the approved selection, less records expired at asOf, less
    // the subject. Computed from the UNMODIFIED corpus so the fixture's own
    // state change cannot define its expectation.
    const remaining = expectedHomeAt(JSON.parse(fs.readFileSync(path.join(ROOT, EVENTS), 'utf8')).records, asOf, 'taverna-live-music');
    check(`${state}: the remaining selected records are unaffected (EN)`,
      remaining.length > 0 && JSON.stringify(enHome) === JSON.stringify(remaining),
      `home=[${enHome}] expected=[${remaining}]`);
    check(`${state}: EN and PT stay identical`,
      JSON.stringify(enHome) === JSON.stringify(ptHome), `en=[${enHome}] pt=[${ptHome}]`);
    check(`${state}: the unselected eligible record is NOT promoted into the freed slot`,
      !enHome.includes('50-anos-de-memoria-criacao-e-resistencia'), `home=[${enHome}]`);

    // Collection membership requires BOTH axes: expired leaves on currentness,
    // withdrawn and draft leave on the publication whitelist (PR #143 review).
    const onHub = cardIds(read(dir, EN_HUB)).includes('taverna-live-music');
    check(`${state}: a record in this state is excluded from collection membership`,
      onHub === false, `onHub=${onHub}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// N2. collectionRecords() requires BOTH publication and currentness.
//
// Pure resolver cases on synthetic records, then the committed corpus: a
// withdrawn record never enters the (dormant) collection or Home, a published
// review-due record does, and unrelated published records are unaffected.
// ---------------------------------------------------------------------------
{
  const AS_OF = '2026-10-27';
  const base = { kind: 'dated-event', end_precision: 'day', start_date: '2026-10-01', end_date: '2026-12-31' };
  const fixture = [
    { ...base, id: 'f-published-current', publication_state: 'published' },
    { ...base, id: 'f-withdrawn-current', publication_state: 'withdrawn' },
    { ...base, id: 'f-draft-current', publication_state: 'draft' },
    { ...base, id: 'f-expired-state', publication_state: 'expired' },
    { ...base, id: 'f-published-past', publication_state: 'published', end_date: '2026-10-01' },
  ];
  const members = collectionRecords(fixture, AS_OF).map((record) => record.id);
  check('collection: published and current is eligible', members.includes('f-published-current'), `members=[${members}]`);
  check('collection: withdrawn and current is excluded', !members.includes('f-withdrawn-current'), `members=[${members}]`);
  check('collection: draft and current is excluded', !members.includes('f-draft-current'), `members=[${members}]`);
  check('collection: expired (state) is excluded', !members.includes('f-expired-state'), `members=[${members}]`);
  check('collection: published but past its end date is excluded', !members.includes('f-published-past'), `members=[${members}]`);
  check('collection: exactly the published, current record is a member',
    JSON.stringify(members) === JSON.stringify(['f-published-current']), `members=[${members}]`);

  const corpus = JSON.parse(fs.readFileSync(path.join(ROOT, EVENTS), 'utf8')).records;
  const collection = collectionRecords(corpus, AS_OF).map((record) => record.id);
  check('corpus: withdrawn Sinergia is excluded from collection membership',
    corpus.find((r) => r.id === 'sinergia-da-materia')?.publication_state === 'withdrawn'
      && !collection.includes('sinergia-da-materia'), `collection=[${collection}]`);
  check('corpus: withdrawn Sinergia is excluded from the Home preview',
    !homePreviewRecords(corpus, AS_OF).map((r) => r.id).includes('sinergia-da-materia'));
  const unrelatedPublished = corpus.filter((r) => r.publication_state === 'published' && isPubliclyCurrent(r, AS_OF)).map((r) => r.id);
  check('corpus: every unrelated published, current record stays a member',
    unrelatedPublished.length > 0 && unrelatedPublished.every((id) => collection.includes(id))
      && collection.every((id) => unrelatedPublished.includes(id)), `collection=[${collection}] published-current=[${unrelatedPublished}]`);
  const fifty = corpus.find((r) => r.id === '50-anos-de-memoria-criacao-e-resistencia');
  check('corpus: withdrawn 50 Anos is excluded from collection membership but keeps its REVIEW-DUE evidence state on 2026-11-01',
    fifty?.publication_state === 'withdrawn' && !collectionRecords(corpus, '2026-11-01').some((r) => r.id === fifty.id)
      && currentnessState(fifty, '2026-11-01') === REVIEW_DUE);
  for (const route of ['things-to-do/50-anos-de-memoria-criacao-e-resistencia/index.html', 'pt/things-to-do/50-anos-de-memoria-criacao-e-resistencia/index.html']) {
    check(`corpus: withdrawn 50 Anos detail page is retained (${route})`, fs.existsSync(path.join(ROOT, route)));
  }
  // The detail pages of a withdrawn record are generated from the canonical
  // record, not from collection membership, and must stay in place.
  for (const route of ['things-to-do/sinergia-da-materia/index.html', 'pt/things-to-do/sinergia-da-materia/index.html']) {
    check(`corpus: withdrawn Sinergia detail page is retained (${route})`, fs.existsSync(path.join(ROOT, route)));
  }
  check('the collection hub stays unpublished', THINGS_TO_DO_HUB_PUBLIC === false);
}

// ---------------------------------------------------------------------------
// URDI sixth curated Home id (Project 03, 23 November 2026): exact selection,
// the incumbents untouched, and a pending-publication tolerance that is exact.
// ---------------------------------------------------------------------------
{
  check('Home selection is exactly the six incumbent ids, unchanged and in order, then Le Metalo',
    JSON.stringify([...HOME_PREVIEW_IDS]) === JSON.stringify([...INCUMBENT_HOME_PREVIEW, URDI_ID, LE_METALO_ID]),
    `got [${HOME_PREVIEW_IDS}]`);
  check('the Home preview limit follows the governed list (7)', HOME_PREVIEW_LIMIT === 7, String(HOME_PREVIEW_LIMIT));
  check('the pending-publication allowance is exactly the URDI id',
    JSON.stringify([...HOME_PREVIEW_PENDING_PUBLICATION_IDS]) === JSON.stringify([URDI_ID]));
  check('every pending-publication id is actually a selected id',
    HOME_PREVIEW_PENDING_PUBLICATION_IDS.every((id) => HOME_PREVIEW_IDS.includes(id)));
  const records = JSON.parse(fs.readFileSync(path.join(ROOT, EVENTS), 'utf8')).records;
  const carriesUrdi = records.some((record) => record.id === URDI_ID);
  check('selected-but-unpublished URDI is not reported as an unknown id while its record is absent',
    carriesUrdi || !unknownHomePreviewIds(records).includes(URDI_ID));
  check('the allowance reports nothing else as known: a record list without URDI reports no unknown ids',
    JSON.stringify(unknownHomePreviewIds(records.filter((record) => record.id !== URDI_ID))) === '[]');
  check('an unmatched id outside the allowance is still reported',
    JSON.stringify(unknownHomePreviewIds(records.filter((record) => record.id !== 'taverna-live-music'))) === JSON.stringify(['taverna-live-music']));
  check('while URDI is unpublished Home carries no URDI card and the five incumbents are unaffected',
    carriesUrdi || !homePreviewRecords(records, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of)
      .some((record) => record.id === URDI_ID));
}

{
  // A typo of the URDI id is NOT covered by the allowance: the hub validator
  // must still report it, so the tolerance cannot hide a mistyped selection.
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const dir = sandbox();
  try {
    const modulePath = path.join(dir, 'scripts', 'lib', 'things-to-do-collection.mjs');
    const module = fs.readFileSync(modulePath, 'utf8');
    const patched = module.replace(`  '${URDI_ID}',\n`, `  'urdi-2026-mindello',\n`);
    check('the URDI-typo fixture patched the governed list', patched !== module);
    fs.writeFileSync(modulePath, patched);
    const result = run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]);
    check('the hub validator rejects a mistyped URDI id even though URDI is allowed to be unpublished',
      result.status !== 0 && /HOME_PREVIEW_IDS selects "urdi-2026-mindello"/.test(result.out),
      `exit ${result.status}: ${String(result.out).trim().split('\n').slice(-2).join(' / ')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// The positive control for the same rule: published AND current IS visible.
// (The exhaustive five-ID/order assertions live in block 1 above; this states
// the pairing explicitly so the negative cases cannot pass vacuously.)
{
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const records = JSON.parse(fs.readFileSync(path.join(ROOT, EVENTS), 'utf8')).records;
  const selected = records.find((record) => record.id === 'taverna-live-music');
  check('control: the subject really is published and current in the committed corpus',
    selected?.publication_state === 'published' && isPubliclyPublishable(selected));
  check('control: selected + published + current IS visible',
    homePreviewRecords(records, asOf).map((record) => record.id).includes('taverna-live-music'));
}

// ---------------------------------------------------------------------------
// N+1. A selected id that matches no record is reported, not silently dropped.
//
// A missing Home card is indistinguishable from an expired one by eye, so the
// hub validator names the bad id instead of letting Home quietly shrink.
// ---------------------------------------------------------------------------
{
  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const dir = sandbox();
  try {
    const modulePath = path.join(dir, 'scripts', 'lib', 'things-to-do-collection.mjs');
    const module = fs.readFileSync(modulePath, 'utf8');
    const patched = module.replace("'nautilus-live-music',", "'nautilus-live-music',\n  'no-such-record',");
    check('the unknown-id fixture patched the governed list', patched !== module);
    fs.writeFileSync(modulePath, patched);

    const result = run(dir, 'validate-things-to-do-hub.mjs', [`--as-of=${asOf}`]);
    check('the hub validator rejects a selected id that matches no record',
      result.status !== 0 && /HOME_PREVIEW_IDS selects "no-such-record"/.test(result.out),
      `exit ${result.status}: ${String(result.out).trim().split('\n').slice(-2).join(' / ')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// N+2. Every published detail page carries the independent contextual return
// to the Things to Do section on its OWN locale's Home (Project 03
// P03-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-D01; Project 09 revision
// P09-PT-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-r1).
//
// The control is not the collection breadcrumb: it must be present while the
// hub is dormant AND after it is reactivated, must never reuse
// things.shared.back_to_things, and must name itself through its visible text
// only (no aria-label). Asserted over the committed pages, then again over a
// sandbox that reactivates the hub.
// ---------------------------------------------------------------------------
{
  const HOME_RETURN = /<p class="home-return"><a href="([^"]*)">([^<]*)<\/a><\/p>/g;
  const detailPages = (root) => ['', 'pt/'].flatMap((prefix) =>
    fs.readdirSync(path.join(root, prefix, 'things-to-do'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${prefix}things-to-do/${entry.name}/index.html`));

  function assertHomeReturn(root, label) {
    const pages = detailPages(root);
    // 30 incumbent detail pages (15 EN + 15 PT); URDI's EN + PT pair is added
    // only once its record is carried; Le Metalo adds its own exact EN/PT pair.
    const urdiCarried = JSON.parse(fs.readFileSync(path.join(root, EVENTS), 'utf8')).records.some((record) => record.id === URDI_ID);
    const leMetaloCarried = JSON.parse(fs.readFileSync(path.join(root, EVENTS), 'utf8')).records.some((record) => record.id === LE_METALO_ID);
    // This sandbox has already removed unrelated minimal-event records.
    const expectedPages = 30 + (urdiCarried ? 2 : 0) + (leMetaloCarried ? 2 : 0);
    check(`${label}: ${expectedPages} detail pages are covered (${expectedPages / 2} EN + ${expectedPages / 2} PT)`, pages.length === expectedPages, String(pages.length));
    const bad = [];
    for (const rel of pages) {
      const locale = rel.startsWith('pt/') ? 'pt' : 'en';
      const html = fs.readFileSync(path.join(root, rel), 'utf8');
      const links = [...html.matchAll(HOME_RETURN)];
      if (links.length !== 1) { bad.push(`${rel}: ${links.length} contextual return links`); continue; }
      const [whole, href, text] = links[0];
      const target = path.posix.resolve('/', path.posix.dirname(rel), href.split('#')[0]);
      const expected = locale === 'pt' ? '/pt' : '';
      if (text !== t('things.detail.home_section_return', locale)) bad.push(`${rel}: label ${JSON.stringify(text)}`);
      if (href.split('#')[1] !== 'things-to-do' || target.replace(/\/$/, '') !== expected) bad.push(`${rel}: href ${href} resolves to ${target}`);
      if (/aria-label/.test(whole)) bad.push(`${rel}: contextual return carries an aria-label`);
      if (text === t('things.shared.back_to_things', locale)) bad.push(`${rel}: reuses the collection label`);
    }
    check(`${label}: each detail page has exactly one correct same-locale Home return`, bad.length === 0, bad.join('; '));
  }

  assertHomeReturn(ROOT, 'committed (hub dormant)');
  check('the contextual-return strings are the approved EN/PT pair',
    t('things.detail.home_section_return', 'en') === 'Go to Things to Do on the homepage' &&
    t('things.detail.home_section_return', 'pt') === 'Ir para O que fazer na página inicial');
  check('the collection label key is untouched',
    t('things.shared.back_to_things', 'en') === '← Things to Do' && t('things.shared.back_to_things', 'pt') === '← O que fazer');

  const asOf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'things-to-do-currentness.json'), 'utf8')).as_of;
  const dir = sandbox();
  try {
    generate(dir, asOf);
    assertHomeReturn(dir, 'hypothetical active hub');
    const missing = detailPages(dir).filter((rel) => !fs.readFileSync(path.join(dir, rel), 'utf8').includes('<nav class="breadcrumb"'));
    check('the reactivated hub still restores the separate collection breadcrumb on every detail page', missing.length === 0, missing.join(', '));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// Project03 Le Metalo append: retain explicit source, kind and no-claim boundaries.
{
  const records = JSON.parse(read(ROOT, EVENTS)).records;
  const record = records.find(r => r.id === LE_METALO_ID);
  check('Le Metalo is one recurring-venue gateway with no occurrence/admission claim',
    records.filter(r => r.id === LE_METALO_ID).length === 1 && record.kind === 'recurring-venue' &&
    record.free_admission === null && record.seo.schema_type === 'WebPage' &&
    ['start_date','end_date','start_datetime','end_datetime','end_precision','end_month'].every(k => !Object.hasOwn(record,k)));
  const programme = 'https://lemetalo.cv/live-music-mindelo/';
  check('Le Metalo binds the public source and CTA to its approved venue programme',
    record.source_type === 'official-organizer-page' && record.source_url === programme && record.card_action.url === programme);
  for (const [locale, file] of [['en','index.html'],['pt','pt/index.html']]) {
    const home = read(ROOT,file), card = cardFor(home,LE_METALO_ID);
    check(`Le Metalo has exactly one curated Home card (${locale})`,
      cardIds(home).filter(id => id === LE_METALO_ID).length === 1);
    check(`Le Metalo Home uses its exact approved locale and generic fallback (${locale})`,
      card?.includes(t(`event.${LE_METALO_ID}.title`,locale)) &&
      card?.includes(t(`event.${LE_METALO_ID}.summary`,locale).replaceAll("'", '&#039;')) &&
      card?.includes('live-performance-category-fallback.webp'));
    const detail = read(ROOT,`${locale === 'pt' ? 'pt/' : ''}${record.detail_page}index.html`);
    check(`Le Metalo detail keeps the programme link and WebPage schema (${locale})`,
      detail.includes(programme) && detail.includes(t(`event.${LE_METALO_ID}.detail.action_label`,locale)) &&
      detail.includes('"@type": "WebPage"') && !detail.includes('"startDate"'));
    const upcoming = home.split('<!-- BEGIN GENERATED UPCOMING EVENTS -->')[1]?.split('<!-- END GENERATED UPCOMING EVENTS -->')[0];
    check(`Le Metalo stays outside finite Upcoming Events (${locale})`, !upcoming?.includes(LE_METALO_ID));
  }
  for (const state of ['withdrawn','draft']) {
    const fixture = records.map(r => r.id === LE_METALO_ID ? {...r,publication_state:state} : r);
    const selected = homePreviewRecords(fixture,'2026-12-11').map(r => r.id);
    const expected = homePreviewRecords(records,'2026-12-11').map(r => r.id).filter(id => id !== LE_METALO_ID);
    check(`Le Metalo ${state} is removed without backfill or incumbent reordering`,
      !selected.includes(LE_METALO_ID) && JSON.stringify(selected) === JSON.stringify(expected));
  }
}

console.log(`\n${passed} passed, ${failures.length} failed.`);
if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
