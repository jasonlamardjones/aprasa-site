#!/usr/bin/env node
// CV-030: approved copy, both Home surfaces, and the Cabo Verde deadline.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = 'aai-portuguese-a1-2026';
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/training-opportunities.json'), 'utf8'));
const record = data.records.find((item) => item.id === id);
assert.equal(data.records.length, 22);
assert.equal(data.records.filter((item) => item.id === id).length, 1);
assert.equal(record.lifecycle_class, 'fixed-window-opportunity');
assert.equal(record.publication_state, 'EXPIRED');
assert.equal(record.end_date, '2026-12-06');
assert.equal(record.checked_at, '2026-11-28');
assert.equal(record.source.source_url, "https://www.aai.gov.cv/noticias-aai/466-prorrogacao-de-prazo-concurso-para-a-selecao-de-candidatos-estrangeiros-e-imigrantes-para-o-curso-de-lingua-portuguesa-nivel-basico-a1");
assert.ok(record.source.provenance.includes('DEC-CV-030-20261128'));
assert.ok(record.source.provenance.includes('CUR-CV030-05'));
assert.equal(record.card.attributes['data-application-expires-at'], '2026-12-07T01:00:00Z');
assert.equal(new Intl.DateTimeFormat('en-CA', {timeZone:'Atlantic/Cape_Verde', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'}).format(new Date('2026-12-07T01:00:00Z')), '2026-12-07, 00');
const overlay = JSON.parse(fs.readFileSync(path.join(root, 'data/locales/pt-overlay-aai-portuguese-a1-2026.source.json'), 'utf8'));
const keys = JSON.parse(fs.readFileSync(path.join(root, 'data/locales/locale-data.generated.json'), 'utf8')).keys;
assert.equal(overlay.rows.length, 9);
assert.equal(overlay.source_revision, 'P09-PT-TTO-AAI-PORTUGUESE-A1-2026-11-29-r2');
assert.equal(overlay.previous_source_revision, 'P09-PT-TTO-AAI-PORTUGUESE-A1-2026-11-22-r1');
assert.equal(overlay.approved_attachment_sha256, '74a618cc01482b99636c683d0c3929adeaff2c6cd6ec30aa8722a702aa8138e6');
assert.deepEqual(overlay.rows.filter(row => row.source_revision === overlay.source_revision).map(row => row.key.split('.').at(-1)).sort(), ['checked','detail_checked','requirements','status']);
assert.equal(overlay.rows.filter(row => row.source_revision === overlay.previous_source_revision).length, 5);
for (const row of overlay.rows) {
  assert.equal(keys[row.key].en, row.source_en);
  assert.equal(keys[row.key].pt, row.pt);
}
const homes = [['en', 'index.html'], ['pt', 'pt/index.html']];
function assertRetiredHomes(cwd) {
  for (const [locale, file] of homes) {
    const html = fs.readFileSync(path.join(cwd, file), 'utf8');
    const region = html.split(`<!-- BEGIN GENERATED TRAINING: ${id} -->`)[1]?.split(`<!-- END GENERATED TRAINING: ${id} -->`)[0];
    assert.equal(region?.trim(), '', `${locale}: retired AAI region remains present and empty`);
    const links = Array.from(html.matchAll(/(?:^|\s)href\s*=\s*(["'])([^"']+)\1/gi), match => match[2]);
    assert.ok(!links.some(href => href === 'https://form.jotform.com/263012358621551'), `${locale}: no application link anywhere on Home`);
  }
}
assertRetiredHomes(root);

// Drive the actual browser guard function with a controlled clock. At the
// boundary, the entire card goes away, including both application links and
// its details template; a dialog already open for that card is closed.
const runtime = fs.readFileSync(path.join(root, 'prasa-launch.js'), 'utf8');
const start = runtime.indexOf('  function guardTimedApplicationCards() {');
const end = runtime.indexOf('  guardTimedApplicationCards();', start);
assert.ok(start > 0 && end > start);
const guard = runtime.slice(start, end) + '\nguardTimedApplicationCards();';
function runtimeProbe(now, open=false) {
  let removed = false, closed = false, cleared = false, timer = null;
  const card = {getAttribute: () => '2026-12-07T01:00:00Z', remove: () => {removed = true;}};
  const context = {
    document: {querySelectorAll: () => [card]},
    Date: class extends Date {static now() {return now;}},
    window: {setTimeout: (_fn, delay) => {timer = delay;}},
    dialogTrigger: open ? {closest: () => card} : null,
    dialog: {open, close: () => {closed = true;}},
    dialogContent: {replaceChildren: () => {cleared = true;}},
  };
  vm.runInNewContext(guard, context);
  return {removed, closed, cleared, timer};
}
assert.deepEqual(runtimeProbe(Date.parse('2026-12-07T00:59:59Z')), {removed:false,closed:false,cleared:false,timer:1000});
assert.equal(new Date('2026-12-07T01:00:00Z').getTime() - new Date('2026-12-07T00:59:59Z').getTime(), 1000);
assert.deepEqual(runtimeProbe(Date.parse('2026-12-07T01:00:00Z'), true), {removed:true,closed:true,cleared:true,timer:null});

function run(cwd, script, args=[]) {
  return spawnSync(process.execPath, [script, ...args], {cwd, encoding:'utf8'});
}
const validator = 'scripts/validate-training-opportunities-currentness.mjs';
const validateOn = (cwd, day) => run(cwd, validator, [`--as-of=${day}`, '--home=index.html', '--home=pt/index.html']);
const retired = validateOn(root, '2026-12-07');
assert.equal(retired.status, 0, retired.stderr);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-aai-expiry-'));
try {
  fs.cpSync(root, tmp, {recursive:true, filter: (src) => !['.git', 'node_modules'].includes(path.basename(src))});
  const file = path.join(tmp, 'data/training-opportunities.json');
  const fixture = JSON.parse(fs.readFileSync(file, 'utf8'));
  const fixtureRecord = fixture.records.find((item) => item.id === id);
  const generate = (day) => {
    for (const [locale, home] of homes) {
      const result = run(tmp, 'scripts/generate-training-opportunities.mjs', [`--locale=${locale}`, `--as-of=${day}`, `--home=${home}`, '--write']);
      assert.equal(result.status, 0, result.stderr);
    }
  };
  // Reproduce the historical active presentation without reviving the live record.
  fixtureRecord.publication_state = 'CURRENT';
  fs.writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
  generate('2026-12-06');
  for (const [locale, file] of [['en', 'index.html'], ['pt', 'pt/index.html']]) {
    const html = fs.readFileSync(path.join(tmp, file), 'utf8');
    const region = html.split(`<!-- BEGIN GENERATED TRAINING: ${id} -->`)[1]?.split(`<!-- END GENERATED TRAINING: ${id} -->`)[0];
    assert.ok(region, `${locale}: AAI region`);
    for (const field of ['title','status','meta','body','requirements','good','action','checked','detail_checked']) {
      assert.ok(region.includes(keys[`training.record.${id}.${field}`][locale]), `${locale}: ${field} is approved wording`);
    }
    assert.equal((region.match(/href="https:\/\/form.jotform.com\/263012358621551"/g) || []).length, 2);
    assert.ok(region.includes('praca-trainings-800.webp'));
    assert.ok(!region.includes('Praia') && !region.includes('Sal'));
  }
  const lastDay = validateOn(tmp, '2026-12-06');
  assert.equal(lastDay.status, 0, lastDay.stderr);
  const stale = validateOn(tmp, '2026-12-07');
  assert.notEqual(stale.status, 0, 'a still-CURRENT canonical record fails after expiry');
  assert.match(stale.stderr, /aai-portuguese-a1-2026.*after deadline/);
  fixtureRecord.publication_state = 'EXPIRED';
  fs.writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
  generate('2026-12-07');
  assertRetiredHomes(tmp);
  const expired = validateOn(tmp, '2026-12-07');
  assert.equal(expired.status, 0, expired.stderr);
  assert.equal(fixture.records.length, 22, 'historical canonical record is preserved');
} finally {
  fs.rmSync(tmp, {recursive:true, force:true});
}
console.log('AAI A1: nine exact EN/PT pairs, historical active fixture, runtime boundary, and retired Home surfaces passed.');
