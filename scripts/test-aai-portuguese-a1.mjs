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
assert.equal(record.publication_state, 'CURRENT');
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
for (const [locale, file] of [['en', 'index.html'], ['pt', 'pt/index.html']]) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const region = html.split(`<!-- BEGIN GENERATED TRAINING: ${id} -->`)[1]?.split(`<!-- END GENERATED TRAINING: ${id} -->`)[0];
  assert.ok(region, `${locale}: AAI region`);
  for (const field of ['title','status','meta','body','requirements','good','action','checked','detail_checked']) {
    assert.ok(region.includes(keys[`training.record.${id}.${field}`][locale]), `${locale}: ${field} is approved wording`);
  }
  assert.equal((region.match(/href="https:\/\/form.jotform.com\/263012358621551"/g) || []).length, 2);
  assert.ok(region.includes('praca-trainings-800.webp'));
  assert.ok(!region.includes('Praia') && !region.includes('Sal'));
}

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
const current = run(root, 'scripts/validate-training-opportunities-currentness.mjs', ['--as-of=2026-12-07','--home=index.html','--home=pt/index.html']);
assert.notEqual(current.status, 0, 'a still-CURRENT canonical record fails after expiry');
assert.match(current.stderr, /aai-portuguese-a1-2026.*after deadline/);

// After the extension, 6 December remains eligible and current in EN/PT.
const currentBeforeCutoff = run(root, 'scripts/validate-training-opportunities-currentness.mjs', ['--as-of=2026-12-06','--home=index.html','--home=pt/index.html']);
assert.equal(currentBeforeCutoff.status, 0, currentBeforeCutoff.stderr);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-aai-expiry-'));
try {
  fs.cpSync(root, tmp, {recursive:true, filter: (src) => !['.git', 'node_modules'].includes(path.basename(src))});
  const p = path.join(tmp, 'data/training-opportunities.json');
  const expired = JSON.parse(fs.readFileSync(p, 'utf8'));
  expired.records.find((item) => item.id === id).publication_state = 'EXPIRED';
  fs.writeFileSync(p, JSON.stringify(expired, null, 2) + '\n');
  for (const [locale, home] of [['en', 'index.html'], ['pt', 'pt/index.html']]) {
    const result = run(tmp, 'scripts/generate-training-opportunities.mjs', [`--locale=${locale}`, '--as-of=2026-12-07', `--home=${home}`, '--write']);
    assert.equal(result.status, 0, result.stderr);
    const html = fs.readFileSync(path.join(tmp, home), 'utf8');
    const region = html.split(`<!-- BEGIN GENERATED TRAINING: ${id} -->`)[1]?.split(`<!-- END GENERATED TRAINING: ${id} -->`)[0];
    assert.equal(region.trim(), '', `${locale}: no actionable application presentation`);
  }
  const valid = run(tmp, 'scripts/validate-training-opportunities-currentness.mjs', ['--as-of=2026-12-07','--home=index.html','--home=pt/index.html']);
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(expired.records.length, 22, 'historical canonical record is preserved');
} finally {
  fs.rmSync(tmp, {recursive:true, force:true});
}
console.log('AAI A1: nine exact EN/PT pairs, both Home surfaces, 6/7 Dec runtime boundary and canonical expiry release passed.');
