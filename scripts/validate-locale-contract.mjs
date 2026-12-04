#!/usr/bin/env node
// No-silent-fallback contract validator for the EN/PT localization architecture.
// Run standalone (validates data/locales/locale-data.generated.json) and/or
// against generated PT HTML output (pass --html <dir> one or more times).

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocaleData, RETIRED_KEY_REMAP } from "./lib/locale.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

let errors = [];
let warnings = [];

function fail(msg) {
  errors.push(msg);
}

const data = loadLocaleData();
const keys = Object.values(data.keys);
const eventDeltaFiles = readdirSync(path.join(ROOT, "data", "locales"))
  .filter((name) => /^pt-overlay-event-[a-z0-9]+(?:-[a-z0-9]+)*\.source\.json$/.test(name))
  .sort();
let eventDeltaRequired = 0;
let eventDeltaUnchanged = 0;

// A generated key may legitimately differ from the approved row of an earlier event package in
// exactly ONE case: the four governed source corrections of Project 09 package
// P09-PT-50-ANOS-WITHDRAWAL-PRESENTATION-2026-11-19-r1 for 50-anos-de-memoria-criacao-e-resistencia
// (Project 03 ruling of 19 November 2026). The authorization is fixed HERE, in this validator, and
// never read from the generated artifact: generated source_correction metadata is the thing under
// test, so it can corroborate an exemption but can never grant one. Every other event-overlay key
// stays under strict original-source matching.
const GOVERNED_SUPERSESSION = Object.freeze({
  recordId: "50-anos-de-memoria-criacao-e-resistencia",
  priorRevision: "P09-PT-50-ANOS-DE-MEMORIA-CRIACAO-E-RESISTENCIA-2026-09-01-r1",
  successorRevision: "P09-PT-50-ANOS-WITHDRAWAL-PRESENTATION-2026-11-19-r1",
  semanticAuthority: "Project 03 editorial ruling 2026-11-19: WITHDRAW_FROM_CURRENT_DISCOVERY / EXACT_END_DATE_NOT_APPROVED",
  owningProject: "Project 03",
  revisionClass: "OVERRIDE_EXISTING_KEYS_WITH_SOURCE_CORRECTION",
  supersededStatus: "SUPERSEDED",
  // The approved SUPERSEDED values, i.e. exactly the four rows of the original event overlay that
  // the correction replaces. No other key is a member.
  keys: Object.freeze({
    "event.50-anos-de-memoria-criacao-e-resistencia.display.status": Object.freeze({
      en: "Opened 23 July 2026 · On view into November 2026",
      pt: "Inaugurada em 23 de julho de 2026 · Em exibição até novembro de 2026",
    }),
    "event.50-anos-de-memoria-criacao-e-resistencia.detail.fact.dates.label": Object.freeze({
      en: "Dates",
      pt: "Datas",
    }),
    "event.50-anos-de-memoria-criacao-e-resistencia.detail.fact.dates.value_display": Object.freeze({
      en: "Opened 23 July 2026 · On view into November 2026",
      pt: "Inaugurada em 23 de julho de 2026 · Em exibição até novembro de 2026",
    }),
    "event.50-anos-de-memoria-criacao-e-resistencia.detail.body": Object.freeze({
      en: "50 Anos de Memória, Criação e Resistência is an exhibition at CNAD’s Galeria Bela Duarte in Mindelo, presented in connection with the 50th anniversary of Cooperativa Resistência.\n\nThe exhibition opened on 23 July 2026 and is on view into November 2026.",
      pt: "50 Anos de Memória, Criação e Resistência é uma exposição na Galeria Bela Duarte do CNAD, em Mindelo, apresentada no âmbito do 50.º aniversário da Cooperativa Resistência.\n\nA exposição foi inaugurada em 23 de julho de 2026 e está em exibição até novembro de 2026.",
    }),
  }),
});

function isGovernedSupersession(generated, row) {
  const g = GOVERNED_SUPERSESSION;
  if (!row || typeof row.key !== "string" || !Object.hasOwn(g.keys, row.key)) return false;
  const approved = g.keys[row.key];
  const c = generated?.source_correction;
  return Boolean(c) &&
    // identity: the exact allowed key on the exact event record, in the overlay row and the artifact
    generated.key === row.key &&
    row.record_id === g.recordId &&
    generated.record_id === g.recordId &&
    // the overlay row is exactly the approved superseded source row
    row.source_revision === g.priorRevision &&
    row.source_en === approved.en &&
    row.pt === approved.pt &&
    // the artifact carries exactly the approved successor revision
    generated.source_revision === g.successorRevision &&
    // the recorded correction: class, status, authority and the preserved superseded values
    c.revision_class === g.revisionClass &&
    c.superseded_source_status === g.supersededStatus &&
    c.owning_project === g.owningProject &&
    c.semantic_authority === g.semanticAuthority &&
    c.superseded_en === approved.en &&
    c.superseded_pt === approved.pt &&
    c.superseded_source_revision === g.priorRevision &&
    c.prior_source_correction === undefined;
}

// The single acceptance rule for an event-overlay row against the generated artifact: an exact
// match of the approved source row, or one of the governed supersessions above. `checkRevision`
// is false only for the additive-package sweep, which has never compared source revisions.
function eventRowMatchesGenerated(generated, row, { checkRevision }) {
  const exact = generated.en === row.source_en && generated.pt === row.pt &&
    (!checkRevision || generated.source_revision === row.source_revision);
  return exact || isGovernedSupersession(generated, row);
}

// --- Self-check of the supersession gate -------------------------------------------------------
// Every run drives the REAL gate (isGovernedSupersession / eventRowMatchesGenerated) with the REAL
// overlay rows and generated keys, then with one deliberate defect at a time. A gate that grants
// too much, or too little, fails this validator instead of silently weakening it.
{
  const overlayName = "pt-overlay-event-50-anos-de-memoria-criacao-e-resistencia.source.json";
  const overlayRows = JSON.parse(readFileSync(path.join(ROOT, "data", "locales", overlayName), "utf8")).rows ?? [];
  const clone = (value) => structuredClone(value);
  const expectGate = (label, actual, expected) => {
    if (actual !== expected) fail(`supersession gate self-check failed — ${label}: expected ${expected}, got ${actual}`);
  };
  const defects = [
    ["incorrect record identity (artifact)", (g) => { g.record_id = "sinergia-da-materia"; }],
    ["incorrect record identity (overlay row)", (g, r) => { r.record_id = "sinergia-da-materia"; }],
    ["incorrect successor revision", (g) => { g.source_revision = `${GOVERNED_SUPERSESSION.successorRevision}-x`; }],
    ["successor revision equal to the prior revision", (g) => { g.source_revision = GOVERNED_SUPERSESSION.priorRevision; }],
    ["missing semantic authority", (g) => { delete g.source_correction.semantic_authority; }],
    ["incorrect semantic authority", (g) => { g.source_correction.semantic_authority = "Project 03 editorial ruling 2026-11-18: SOMETHING_ELSE"; }],
    ["incorrect previous revision (correction)", (g) => { g.source_correction.superseded_source_revision = "P09-PT-50-ANOS-DE-MEMORIA-CRIACAO-E-RESISTENCIA-2026-09-01-r2"; }],
    ["incorrect previous revision (overlay row)", (g, r) => { r.source_revision = "P09-PT-50-ANOS-DE-MEMORIA-CRIACAO-E-RESISTENCIA-2026-09-01-r2"; }],
    ["incorrect revision class", (g) => { g.source_correction.revision_class = "ADDITIVE_EVENT_KEYS"; }],
    ["incorrect superseded status", (g) => { g.source_correction.superseded_source_status = "CURRENT"; }],
    ["incorrect owning project", (g) => { g.source_correction.owning_project = "Project 09"; }],
    ["altered superseded EN", (g) => { g.source_correction.superseded_en += " "; }],
    ["altered superseded PT", (g) => { g.source_correction.superseded_pt += " "; }],
    ["unexpected prior correction chain", (g) => { g.source_correction.prior_source_correction = { revision_class: "x" }; }],
  ];
  for (const key of Object.keys(GOVERNED_SUPERSESSION.keys)) {
    const row = overlayRows.find((item) => item.key === key);
    const generated = data.keys[key];
    if (!row || !generated) { fail(`supersession gate self-check: ${key} is missing from the overlay or the artifact`); continue; }
    // 1. each authorized supersession passes, through the gate and through the shared acceptance rule
    expectGate(`authorized supersession ${key}`, isGovernedSupersession(generated, row), true);
    expectGate(`authorized supersession accepted ${key}`, eventRowMatchesGenerated(generated, row, { checkRevision: true }), true);
    expectGate(`authorized supersession accepted (additive sweep) ${key}`, eventRowMatchesGenerated(generated, row, { checkRevision: false }), true);
    // 3-7 and the remaining metadata defects, one at a time, each must be refused
    for (const [label, mutate] of defects) {
      const g = clone(generated);
      const r = clone(row);
      mutate(g, r);
      expectGate(`${label} on ${key}`, isGovernedSupersession(g, r), false);
      expectGate(`${label} on ${key} (shared acceptance rule)`, eventRowMatchesGenerated(g, r, { checkRevision: true }), false);
    }
    // a supersession is not a wildcard on value: the artifact's NEW value never has to match the row
    // for the gate to say yes, but dropping the correction altogether must fall back to strict matching
    const stripped = clone(generated);
    delete stripped.source_correction;
    expectGate(`missing source_correction on ${key}`, eventRowMatchesGenerated(stripped, row, { checkRevision: true }), false);
  }
  // 2. a fabricated supersession on an UNRELATED event key fails, even when every correction field is
  //    copied from the authorized pattern and the artifact value really differs from the overlay row
  const fabricatedHosts = [
    ...overlayRows.filter((item) => !Object.hasOwn(GOVERNED_SUPERSESSION.keys, item.key)),
  ];
  if (fabricatedHosts.length === 0) fail("supersession gate self-check: no unrelated overlay key to fabricate against");
  for (const row of fabricatedHosts) {
    const generated = data.keys[row.key];
    if (!generated) continue;
    const fabricated = clone(generated);
    fabricated.en = `${row.source_en} (fabricated)`;
    fabricated.source_revision = GOVERNED_SUPERSESSION.successorRevision;
    fabricated.source_correction = {
      revision_class: GOVERNED_SUPERSESSION.revisionClass,
      owning_project: GOVERNED_SUPERSESSION.owningProject,
      semantic_authority: GOVERNED_SUPERSESSION.semanticAuthority,
      superseded_source_status: GOVERNED_SUPERSESSION.supersededStatus,
      replacement_status: "SEMANTICALLY_APPROVED / LINGUISTICALLY_REVIEWED",
      semantic_change: true,
      superseded_en: row.source_en,
      superseded_pt: row.pt,
      superseded_source_revision: GOVERNED_SUPERSESSION.priorRevision,
    };
    const fabricatedRow = clone(row);
    fabricatedRow.source_revision = GOVERNED_SUPERSESSION.priorRevision;
    expectGate(`fabricated supersession on unrelated key ${row.key}`, isGovernedSupersession(fabricated, fabricatedRow), false);
    expectGate(`fabricated supersession on unrelated key ${row.key} (shared acceptance rule)`,
      eventRowMatchesGenerated(fabricated, fabricatedRow, { checkRevision: true }), false);
    // 8. ordinary exact-match behaviour is unchanged for every unrelated key
    expectGate(`ordinary exact match ${row.key}`, eventRowMatchesGenerated(generated, row, { checkRevision: true }), true);
    expectGate(`ordinary exact match is not a supersession ${row.key}`, isGovernedSupersession(generated, row), false);
    const drifted = clone(generated);
    drifted.pt = `${generated.pt} (drift)`;
    expectGate(`ordinary mismatch still refused ${row.key}`, eventRowMatchesGenerated(drifted, row, { checkRevision: true }), false);
  }
  // an allowed key on a DIFFERENT record id is not a member of the allowlist
  const sinergiaTwin = { ...clone(overlayRows.find((item) => item.key.endsWith(".detail.body"))), key: "event.sinergia-da-materia.detail.body", record_id: "sinergia-da-materia" };
  expectGate("allowed key shape on another record", isGovernedSupersession(clone(data.keys[sinergiaTwin.key] ?? {}), sinergiaTwin), false);
}

for (const fileName of eventDeltaFiles) {
  const source = JSON.parse(readFileSync(path.join(ROOT, "data", "locales", fileName), "utf8"));
  if (source.project_09_status !== "approved" || source.review_required !== 0 || source.blocking_issue != null) {
    fail(`${fileName}: unresolved Project 09 governance state`);
  }
  if (!Array.isArray(source.rows) || source.supplied_rows_approved !== source.rows.length) {
    fail(`${fileName}: approved row count does not match supplied rows`);
    continue;
  }
  for (const row of source.rows) {
    if (row.scope_status === "REQUIRED_FOR_PT_LAUNCH") eventDeltaRequired += 1;
    else if (row.scope_status === "INTENTIONALLY_UNCHANGED") eventDeltaUnchanged += 1;
    else fail(`${fileName}: ${row.key} has invalid scope_status`);
    if (row.translation_status !== "APPROVED" || !row.pt) fail(`${fileName}: ${row.key} is not fully approved`);
    const generated = data.keys[row.key];
    if (!generated) fail(`${fileName}: ${row.key} missing from generated locale data`);
    else if (!eventRowMatchesGenerated(generated, row, { checkRevision: true })) {
      fail(`${fileName}: ${row.key} generated value/provenance differs from approved source`);
    }
  }
}

// --- Overlay contract (counts) — combined r2 base (732) + r3 delta (21) + r4 delta (26)
// + r5 delta (2) + r7 delta (19) + r8 delta (21) + r13 delta (8) + r14 delta (1)
// + r15 delta (96) + r16 provider-media alt delta (4) + r17 contact-panel delta (8)
// + r18 Down-control delta (1) + r19 quick-action prefill delta (4)
// + r20 Start CV Learning Spotlight delta (13) + r21 Privacy-link delta (1)
// + r22 lang-switch secondary note delta (1).
// The r6 brand-voice delta overrides 42 existing PT values and adds
// no keys, so every count below is unchanged by it; r13 adds the 8 Things-to-Do
// collection-hub keys, r14 the runtime section fallback note, and r15 the 96
// presentation keys for the eight weekly fixed-window opportunity records; r16
// adds four localized informative alt descriptions; r17 adds the 8 runtime
// contact-panel strings the floating WhatsApp launcher renders, r18 the
// accessible name of the floating Down control off Home, r19 the four
// quick-action starter messages prefilled into WhatsApp, r20 the 13 governed
// presentation keys for the incoming Start CV Learning Spotlight record, r21
// the single About-footer Privacy link label, and r22 the single shared
// lang-switch secondary informational line (Project 03 semantic authority;
// Project 09 approved the exact wording, APPROVED_FOR_PUBLIC_USE, 17
// September 2026, recovered after initial implementation), and r23 the six
// record-scoped type_label/description/checked_display keys for the two
// Project 03-selected Fragata branch records (SV-MIN-MKT-003, SV-MIN-MKT-004)
// — the checked_display pair was approved by Project 09 in a later relay and
// carries its own source_revision tag — and r25 the eight record-scoped
// presentation keys for the new timbuktoo-greentech-launchpad rolling
// opportunity (Project 03 IMPLEMENTATION_COPY_COMPLETE of 18 September 2026,
// relayed by the Project 04 Manager / Control Tower; eight keys because the
// governed package supplied meta, facts and original_posting as NULL and no
// filler copy is invented for them) — all required.
//
// r24 is absent from these tallies on purpose: it is an OVERRIDE_EXISTING_KEYS
// package that replaces two ibm-skillsbuild currentness values in place and
// introduces no key, so it moves no count here.
//
// r26 adds the same bounded eight presentation keys for the new
// timbuktoo-edtech-pan-african-incubation open call (Project 03
// EDTECH_LIFECYCLE_RESOLVED of 18 September 2026) — same eight-field shape as
// r25, same NULL slots left keyless. ---
// Haliotis adds exactly nine frozen keys (seven translated, two identity
// literals). No Green Line key is overridden; its standalone copy survives.
const haliotisRaw = readFileSync(path.join(ROOT, 'data/locales/pt-overlay-haliotis-local-spotlight.source.json'), 'utf8');
if (createHash('sha256').update(haliotisRaw).digest('hex') !== '80aa93ab04b80218df1a4908af0c0ca9663184d579ab61bc2df796ba6ea5e167') {
  fail('Haliotis package differs from the frozen Project 03 EN/PT payload');
}
// r29 (Sinergia access disclosure) adds exactly two REQUIRED_FOR_PT_LAUNCH keys outside the per-event delta lane,
// on top of the 1000/970 baseline that already includes the r28 contextual Home-return key.
// r31 (50 Anos access disclosure) likewise adds exactly two REQUIRED_FOR_PT_LAUNCH keys outside the per-event lane.
const SINERGIA_R29_ROWS = 2 + 2;
const AAI_A1_ROWS = 9;
const UPCOMING_HEADING_ROWS = 1;
const upcomingHeading = data.keys['home.things.upcoming_events.heading'];
if (upcomingHeading?.en !== 'Upcoming Events' || upcomingHeading?.pt !== 'Próximos eventos' || upcomingHeading?.source_revision !== 'P09-PT-TTD-MINIMAL-EVENT-LISTING-2026-12-04-r1' || upcomingHeading?.translation_status !== 'APPROVED') fail('Upcoming-events heading differs from the exact approved P09 row');
if (keys.length !== 1000 + SINERGIA_R29_ROWS + AAI_A1_ROWS + UPCOMING_HEADING_ROWS + eventDeltaRequired + eventDeltaUnchanged) fail(`expected ${1000 + SINERGIA_R29_ROWS + AAI_A1_ROWS + UPCOMING_HEADING_ROWS + eventDeltaRequired + eventDeltaUnchanged} total keys including approved event deltas and AAI A1, got ${keys.length}`);
const required = keys.filter((k) => k.scope_status === "REQUIRED_FOR_PT_LAUNCH");
const unchanged = keys.filter((k) => k.scope_status === "INTENTIONALLY_UNCHANGED");
if (required.length !== 970 + SINERGIA_R29_ROWS + AAI_A1_ROWS + UPCOMING_HEADING_ROWS + eventDeltaRequired) fail(`expected ${970 + SINERGIA_R29_ROWS + AAI_A1_ROWS + UPCOMING_HEADING_ROWS + eventDeltaRequired} REQUIRED_FOR_PT_LAUNCH keys, got ${required.length}`);
if (unchanged.length !== 30 + eventDeltaUnchanged) fail(`expected ${30 + eventDeltaUnchanged} INTENTIONALLY_UNCHANGED keys, got ${unchanged.length}`);
// Original approved r1 nine-row payload digest: 4822103a8dab564e74c0562c21623430f19e60e26f85de5873560de1762c0230
// An independent digest of the approved r2 nine-row payload pins the
// exact wording even if the additive source and generated artifact are edited
// together. Only <RECORD_ID> was substituted in the key templates.
{
  const id = 'aai-portuguese-a1-2026';
  const fields = ['title', 'status', 'meta', 'body', 'requirements', 'good', 'action', 'checked', 'detail_checked'];
  const extensionRevision = 'P09-PT-TTO-AAI-PORTUGUESE-A1-2026-11-29-r2';
  const extensionFields = new Set(['status', 'requirements', 'checked', 'detail_checked']);
  const rows = fields.map((field) => {
    const key = `training.record.${id}.${field}`;
    const row = data.keys[key];
    if (!row || row.source_revision !== (extensionFields.has(field) ? extensionRevision : 'P09-PT-TTO-AAI-PORTUGUESE-A1-2026-11-22-r1') ||
        row.translation_status !== 'APPROVED' || row.scope_status !== 'REQUIRED_FOR_PT_LAUNCH') {
      fail(`AAI A1 approved key missing or invalid: ${key}`);
      return null;
    }
    return { key_template: `training.record.<RECORD_ID>.${field}`, source_en: row.en, pt: row.pt };
  });
  if (rows.every(Boolean) && createHash('sha256').update(JSON.stringify(rows)).digest('hex') !==
      '3084a3ce5b0ea68e78e7697fab20831312568f19ed6f59a69b62654f23001e85') {
    fail('AAI A1 EN/PT pairs differ from the approved attachment');
  }
}
if (data.provenance.delta_revision !== "P03-PT-SOURCE-2026-08-25-r3") {
  fail(`unexpected delta_revision: ${data.provenance.delta_revision}`);
}
if (data.provenance.base_revision !== "P03-PT-SOURCE-2026-08-25-r2") {
  fail(`unexpected base_revision: ${data.provenance.base_revision}`);
}
if (data.provenance.delta4_revision !== "P03-PT-SOURCE-2026-08-25-r4") {
  fail(`unexpected delta4_revision: ${data.provenance.delta4_revision}`);
}
if (data.provenance.delta5_revision !== "P03-PT-SOURCE-2026-08-25-r5") {
  fail(`unexpected delta5_revision: ${data.provenance.delta5_revision}`);
}
if (data.provenance.delta6_revision !== "P03-PT-SOURCE-2026-08-26-r6") {
  fail(`unexpected delta6_revision: ${data.provenance.delta6_revision}`);
}
if (data.provenance.delta6_package_id !== "P09-PT-BRAND-VOICE-2026-08-26-v1") {
  fail(`unexpected delta6_package_id: ${data.provenance.delta6_package_id}`);
}
if (data.provenance.delta6_revision_class !== "OVERRIDE_EXISTING_KEYS") {
  fail(`unexpected delta6_revision_class: ${data.provenance.delta6_revision_class}`);
}
if (data.provenance.delta7_revision !== "P03-PT-SOURCE-2026-08-28-r7") {
  fail(`unexpected delta7_revision: ${data.provenance.delta7_revision}`);
}
if (data.provenance.delta7_package_id !== "aprasa-pt-simabo-ways-to-help-r7-delta") {
  fail(`unexpected delta7_package_id: ${data.provenance.delta7_package_id}`);
}
if (data.provenance.delta8_revision !== "P03-PT-SOURCE-2026-08-29-r8") {
  fail(`unexpected delta8_revision: ${data.provenance.delta8_revision}`);
}
if (data.provenance.delta8_package_id !== "aprasa-pt-part-ilhas-artemisa-ferreira-r8-delta") {
  fail(`unexpected delta8_package_id: ${data.provenance.delta8_package_id}`);
}

if (data.provenance.delta9_revision !== "P03-PT-SOURCE-2026-09-01-r9") {
  fail(`unexpected delta9_revision: ${data.provenance.delta9_revision}`);
}
if (data.provenance.delta9_package_id !== "aprasa-pt-sinergia-da-materia-source-correction-r9-delta") {
  fail(`unexpected delta9_package_id: ${data.provenance.delta9_package_id}`);
}
if (data.provenance.delta9_revision_class !== "OVERRIDE_EXISTING_KEYS_WITH_SOURCE_CORRECTION") {
  fail(`unexpected delta9_revision_class: ${data.provenance.delta9_revision_class}`);
}
if (data.provenance.delta9_superseding_ruling !== "P03-SINERGIA-CURRENTNESS-2026-09-01") {
  fail(`unexpected delta9_superseding_ruling: ${data.provenance.delta9_superseding_ruling}`);
}
if (data.provenance.delta9_owning_project !== "Project 03") {
  fail(`unexpected delta9_owning_project: ${data.provenance.delta9_owning_project}`);
}

// --- r15 delta spot checks (weekly opportunity publication) ---
// The eight governed fixed-window opportunity records. Each must carry its full
// 12-key presentation set, entirely inside its own namespace, with an approved
// Portuguese value. The governed display identity Laç(z)os Artísticos is pinned
// byte-exact in both locales: Project 03 ruled it must never be normalized,
// respelled or simplified.
const R15_RECORDS = [
  "unicv-erasmus-viana-do-castelo-edital-027-2026",
  "unicv-erasmus-bielefeld-edital-028-2026",
  "unicv-erasmus-ca-foscari-edital-029-2026",
  "unicv-undergraduate-admissions-third-phase-2026-2027",
  "laczos-artisticos-2nd-edition-2026",
  "unicv-china-ambassador-scholarship-2026",
  "unicv-confucius-chinese-language-courses-2026-2027",
  "regea-oral-communications-call-2026",
];
const R15_FIELDS = [
  "title", "status", "meta", "body", "how_to_apply", "requirements",
  "good", "checked", "detail_checked", "action", "fact.location", "fact.programme_dates",
];
for (const recordId of R15_RECORDS) {
  for (const field of R15_FIELDS) {
    const key = `training.record.${recordId}.${field}`;
    const row = data.keys[key];
    if (!row) {
      fail(`r15 key missing from generated locale data: ${key}`);
      continue;
    }
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r15 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.source_revision !== "P03-PT-SOURCE-2026-09-07-r15") fail(`r15 ${key} provenance is not the r15 revision`);
    if (row.record_id !== recordId) fail(`r15 ${key} is not scoped to its own record`);
    if (typeof row.pt !== "string" || row.pt === "") fail(`r15 ${key} has no governed Portuguese value`);
  }
}
{
  const identity = "Laç(z)os Artísticos";
  for (const locale of ["en", "pt"]) {
    const row = data.keys["training.record.laczos-artisticos-2nd-edition-2026.title"];
    const value = locale === "en" ? row?.en : row?.pt;
    if (typeof value !== "string" || !value.includes(identity)) {
      fail(`r15 governed display identity "${identity}" is not preserved in the ${locale.toUpperCase()} title`);
    }
  }
}
// The three Erasmus records stay three separate records with their own copy.
{
  const titles = new Set(
    ["unicv-erasmus-viana-do-castelo-edital-027-2026", "unicv-erasmus-bielefeld-edital-028-2026", "unicv-erasmus-ca-foscari-edital-029-2026"]
      .map((id) => data.keys[`training.record.${id}.title`]?.en)
  );
  if (titles.size !== 3) fail("r15 the three Erasmus records do not carry three distinct governed titles");
}

// --- r16 delta spot checks (four provider-media alt descriptions) ---
const R16_RECORDS = [
  "unicv-undergraduate-admissions-third-phase-2026-2027",
  "laczos-artisticos-2nd-edition-2026",
  "unicv-confucius-chinese-language-courses-2026-2027",
  "regea-oral-communications-call-2026",
];
if (data.provenance.delta16_package_id !== "aprasa-provider-media-alt-r16-delta") {
  fail(`unexpected delta16_package_id: ${data.provenance.delta16_package_id}`);
}
if (data.provenance.delta16_revision !== "P04-MEDIA-ALT-2026-09-11-r16") {
  fail(`unexpected delta16_revision: ${data.provenance.delta16_revision}`);
}
if (data.provenance.delta16_revision_class !== "ADDITIVE_NEW_KEYS" || data.provenance.delta16_row_count !== 4) {
  fail("r16 provenance does not describe the four-key additive media-alt package");
}
for (const recordId of R16_RECORDS) {
  const key = `training.record.${recordId}.alt`;
  const row = data.keys[key];
  if (!row) {
    fail(`r16 key missing from generated locale data: ${key}`);
    continue;
  }
  if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r16 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
  if (row.source_revision !== "P04-MEDIA-ALT-2026-09-11-r16") fail(`r16 ${key} provenance is not the r16 revision`);
  if (row.record_id !== recordId) fail(`r16 ${key} is not scoped to its own record`);
  if (typeof row.en !== "string" || row.en === "" || typeof row.pt !== "string" || row.pt === "") {
    fail(`r16 ${key} requires informative EN and PT text`);
  }
}

// --- r21 delta spot check (About-footer Privacy link label) ---
// Single-key package binding the already-approved Privacy v1.0 title into the
// About footer's link text. Pinned here so the key cannot drift and so the
// exact-match localizer (scripts/lib/static-page-transform.mjs) keeps
// resolving the About page's "Privacy" footer text against a governed value.
if (data.provenance.delta21_package_id !== "aprasa-pt-privacy-link-r21") {
  fail(`unexpected delta21_package_id: ${data.provenance.delta21_package_id}`);
}
if (data.provenance.delta21_revision !== "P09-PRIVACY-PT-2026-09-15-v1.0") {
  fail(`unexpected delta21_revision: ${data.provenance.delta21_revision}`);
}
if (data.provenance.delta21_revision_class !== "ADDITIVE_NEW_KEYS") {
  fail(`unexpected delta21_revision_class: ${data.provenance.delta21_revision_class}`);
}
if (data.provenance.delta21_row_count !== 1) {
  fail(`unexpected delta21_row_count: ${data.provenance.delta21_row_count}`);
}
{
  const row = data.keys["nav.privacy"];
  if (!row) {
    fail("r21 key missing from generated locale data: nav.privacy");
  } else {
    if (row.en !== "Privacy") fail(`nav.privacy EN does not match the approved Privacy v1.0 title: got ${JSON.stringify(row.en)}`);
    if (row.pt !== "Privacidade") fail(`nav.privacy PT does not match the approved Privacy v1.0 title: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail("nav.privacy must be REQUIRED_FOR_PT_LAUNCH");
    if (row.record_id !== null) fail(`nav.privacy must not be record-scoped: got ${JSON.stringify(row.record_id)}`);
    if (row.source_revision !== "P09-PRIVACY-PT-2026-09-15-v1.0") fail("nav.privacy provenance is not the r21 revision");
  }
}

// --- r22 delta spot check (shared lang-switch secondary note) ---
// Single-key package binding this exact EN/PT copy pair into the shared
// secondary line rendered after the EN/PT lang-switch control. Project 03 is
// semantic/product authority for the bounded implementation (Project 04 task
// order, 17 September 2026); Project 09 is linguistic authority for the
// wording — a Project 09 public-language review of this exact pair was
// recovered after initial implementation, dated 17 September 2026,
// disposition APPROVED_FOR_PUBLIC_USE. Pinned here so the key cannot drift
// and so this honest provenance (approved by Project 09, but with no formal
// Project 09 package/revision ID in the recovered record — none fabricated)
// cannot be quietly restated as either an ordinary Project 09 handoff or a
// non-Project-09 package later.
if (data.provenance.delta22_package_id !== "aprasa-pt-lang-switch-note-r22") {
  fail(`unexpected delta22_package_id: ${data.provenance.delta22_package_id}`);
}
if (data.provenance.delta22_revision !== "P04-2026-09-17-PORTUGUESE-IN-PROGRESS-SIGNAL") {
  fail(`unexpected delta22_revision: ${data.provenance.delta22_revision}`);
}
if (data.provenance.delta22_revision_class !== "ADDITIVE_NEW_KEYS") {
  fail(`unexpected delta22_revision_class: ${data.provenance.delta22_revision_class}`);
}
if (data.provenance.delta22_row_count !== 1) {
  fail(`unexpected delta22_row_count: ${data.provenance.delta22_row_count}`);
}
if (data.provenance.delta22_project_09_status !== "approved") {
  fail(`unexpected delta22_project_09_status: ${data.provenance.delta22_project_09_status}`);
}
if (data.provenance.delta22_project_09_verdict !== "APPROVED_FOR_PUBLIC_USE") {
  fail(`unexpected delta22_project_09_verdict: ${data.provenance.delta22_project_09_verdict}`);
}
if (data.provenance.delta22_project_09_review_date !== "2026-09-17") {
  fail(`unexpected delta22_project_09_review_date: ${data.provenance.delta22_project_09_review_date}`);
}
// No formal Project 09 package/revision ID exists in the recovered approval
// record — these must stay null, never a fabricated P09-* label.
if (data.provenance.delta22_project_09_package_id !== null) {
  fail(`r22 must not fabricate a Project 09 package id: got ${JSON.stringify(data.provenance.delta22_project_09_package_id)}`);
}
if (data.provenance.delta22_project_09_revision_id !== null) {
  fail(`r22 must not fabricate a Project 09 revision id: got ${JSON.stringify(data.provenance.delta22_project_09_revision_id)}`);
}
{
  const row = data.keys["ui.pt_expansion_note"];
  if (!row) {
    fail("r22 key missing from generated locale data: ui.pt_expansion_note");
  } else {
    if (row.en !== "More Portuguese content is coming soon.") fail(`ui.pt_expansion_note EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== "Mais conteúdos em português estarão disponíveis em breve.") fail(`ui.pt_expansion_note PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail("ui.pt_expansion_note must be REQUIRED_FOR_PT_LAUNCH");
    if (row.record_id !== null) fail(`ui.pt_expansion_note must not be record-scoped: got ${JSON.stringify(row.record_id)}`);
    if (row.source_revision !== "P04-2026-09-17-PORTUGUESE-IN-PROGRESS-SIGNAL") fail("ui.pt_expansion_note provenance is not the r22 revision");
  }
}

// --- r23 delta spot check (Mindelo Essentials — Fragata Selected Branches) ---
// Project 04 task order, 17 September 2026: two Project 03-selected Fragata
// branch records (SV-MIN-MKT-003 Fragata — Central, SV-MIN-MKT-004 Fragata —
// Monte Sossego), each with type_label/description/checked_display keys. Same
// honest-provenance shape as r22: Project 09 EN/PT localization authority is
// an upstream authority on the task order, which supplies the exact approved
// EN/PT description and type values directly, so no Project 09 package/
// revision ID is fabricated. checked_display was approved separately, later
// (Project 04 Manager relay, 17 September 2026, reuse_ruling APPROVED for
// both records) and carries its own source_revision tag — see the r23
// package's project_09_provenance_note and checked_display_approval.
if (data.provenance.delta23_package_id !== "aprasa-pt-mindelo-fragata-selected-branches-r23") {
  fail(`unexpected delta23_package_id: ${data.provenance.delta23_package_id}`);
}
if (data.provenance.delta23_revision !== "P04-2026-09-17-MINDELO-FRAGATA-SELECTED-BRANCHES") {
  fail(`unexpected delta23_revision: ${data.provenance.delta23_revision}`);
}
if (data.provenance.delta23_revision_class !== "ADDITIVE_NEW_KEYS") {
  fail(`unexpected delta23_revision_class: ${data.provenance.delta23_revision_class}`);
}
if (data.provenance.delta23_row_count !== 6) {
  fail(`unexpected delta23_row_count: ${data.provenance.delta23_row_count}`);
}
if (data.provenance.delta23_project_09_status !== "approved") {
  fail(`unexpected delta23_project_09_status: ${data.provenance.delta23_project_09_status}`);
}
if (data.provenance.delta23_project_09_verdict !== "APPROVED_FOR_PUBLIC_USE") {
  fail(`unexpected delta23_project_09_verdict: ${data.provenance.delta23_project_09_verdict}`);
}
if (data.provenance.delta23_project_09_review_date !== "2026-09-17") {
  fail(`unexpected delta23_project_09_review_date: ${data.provenance.delta23_project_09_review_date}`);
}
if (data.provenance.delta23_project_09_package_id !== null) {
  fail(`r23 must not fabricate a Project 09 package id: got ${JSON.stringify(data.provenance.delta23_project_09_package_id)}`);
}
if (data.provenance.delta23_project_09_revision_id !== null) {
  fail(`r23 must not fabricate a Project 09 revision id: got ${JSON.stringify(data.provenance.delta23_project_09_revision_id)}`);
}
{
  const CHECKED_DATE_SOURCE_REVISION = "P04-2026-09-17-MINDELO-FRAGATA-CHECKED-DATE-APPROVED";
  const expected = {
    "record.SV-MIN-MKT-003.type_label": ["Supermarket", "Supermercado", "P04-2026-09-17-MINDELO-FRAGATA-SELECTED-BRANCHES"],
    "record.SV-MIN-MKT-003.description": [
      "Fragata is a local supermarket network. The provider advertises customer support and scheduled delivery; check directly with Fragata for current availability and coverage.",
      "A Fragata é uma rede local de supermercados. O prestador anuncia apoio ao cliente e entregas programadas; confirme diretamente com a Fragata a disponibilidade atual e a área de cobertura.",
      "P04-2026-09-17-MINDELO-FRAGATA-SELECTED-BRANCHES",
    ],
    "record.SV-MIN-MKT-003.checked_display": ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026", CHECKED_DATE_SOURCE_REVISION],
    "record.SV-MIN-MKT-004.type_label": ["Supermarket", "Supermercado", "P04-2026-09-17-MINDELO-FRAGATA-SELECTED-BRANCHES"],
    "record.SV-MIN-MKT-004.description": [
      "Fragata is a local supermarket network. The provider advertises customer support and scheduled delivery; check directly with Fragata for current availability and coverage.",
      "A Fragata é uma rede local de supermercados. O prestador anuncia apoio ao cliente e entregas programadas; confirme diretamente com a Fragata a disponibilidade atual e a área de cobertura.",
      "P04-2026-09-17-MINDELO-FRAGATA-SELECTED-BRANCHES",
    ],
    "record.SV-MIN-MKT-004.checked_display": ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026", CHECKED_DATE_SOURCE_REVISION],
  };
  for (const [key, [en, pt, revision]] of Object.entries(expected)) {
    const row = data.keys[key];
    if (!row) {
      fail(`r23 key missing from generated locale data: ${key}`);
      continue;
    }
    if (row.en !== en) fail(`${key} EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== pt) fail(`${key} PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`${key} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.source_revision !== revision) fail(`${key} provenance is not the expected r23 revision: got ${JSON.stringify(row.source_revision)}, expected ${JSON.stringify(revision)}`);
  }
}

// --- r24 delta spot check (IBM SkillsBuild checked-date refresh) ---
// OVERRIDE_EXISTING_KEYS, so it adds no key and moves no tally above: it
// replaces the two ibm-skillsbuild currentness strings in place. Pinned here
// because an in-place override is exactly the change a count-based check
// cannot see.
//
// The Project 04 Manager / Control Tower closeout order of 18 September 2026
// rules the provider-publication provenance meaning RETAINED on
// detail_checked: only the verification date changes. The approved pair
// carrying the clause at the new date is asserted byte-exact below, so the
// earlier partial treatment — which dropped the clause — cannot come back.
// Note the governed PT clause is "publicadas pelo prestador", which
// supersedes the incumbent "publicadas pela entidade" wording; it is pinned
// as approved rather than normalized back.
{
  const R24_REVISION = "P03-PT-SOURCE-2026-09-17-r24";
  const expected = {
    "training.record.ibm-skillsbuild.checked": [
      "Checked 17 September 2026",
      "Revisto em 17 de setembro de 2026",
    ],
    "training.record.ibm-skillsbuild.detail_checked": [
      "Checked 17 September 2026 against information published by the provider.",
      "Revisto em 17 de setembro de 2026 com base em informações publicadas pelo prestador.",
    ],
  };
  for (const [key, [en, pt]] of Object.entries(expected)) {
    const row = data.keys[key];
    if (!row) {
      fail(`r24 key missing from generated locale data: ${key}`);
      continue;
    }
    if (row.en !== en) fail(`r24 ${key} EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== pt) fail(`r24 ${key} PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r24 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.record_id !== "ibm-skillsbuild") fail(`r24 ${key} is not scoped to ibm-skillsbuild`);
    if (row.source_revision !== R24_REVISION) {
      fail(`r24 ${key} provenance is not the r24 revision: got ${JSON.stringify(row.source_revision)}`);
    }
  }
  // The provenance clause is the thing the ruling protects, so assert its
  // meaning survives in both locales rather than only the whole string.
  const detail = data.keys["training.record.ibm-skillsbuild.detail_checked"];
  if (detail && !detail.en.includes("against information published by the provider")) {
    fail("r24 detail_checked EN has lost the governed provider-publication provenance clause");
  }
  if (detail && !detail.pt.includes("com base em informações publicadas")) {
    fail("r24 detail_checked PT has lost the governed provider-publication provenance clause");
  }
}

// --- r25 delta spot check (timbuktoo GreenTech Launchpad) ---
// Project 03 IMPLEMENTATION_COPY_COMPLETE, 18 September 2026, relayed by the
// Project 04 Manager / Control Tower. Same honest-provenance shape as r22/r23:
// Project 09 EN/PT localization authority is an upstream authority on the
// order, which supplies the exact approved EN/PT values directly, so no
// Project 09 package/revision ID is fabricated.
//
// Eight keys, not more: the order supplied meta, facts and original_posting as
// NULL and said explicitly not to invent optional filler copy, so no key
// exists for them. The set is asserted exactly, so a later silently-added
// ninth key fails here.
if (data.provenance.delta25_package_id !== "aprasa-trainings-home-expansion-timbuktoo-r25") {
  fail(`unexpected delta25_package_id: ${data.provenance.delta25_package_id}`);
}
if (data.provenance.delta25_revision !== "P04-2026-09-18-TRAININGS-HOME-EXPANSION-TIMBUKTOO") {
  fail(`unexpected delta25_revision: ${data.provenance.delta25_revision}`);
}
if (data.provenance.delta25_revision_class !== "ADDITIVE_NEW_KEYS") {
  fail(`unexpected delta25_revision_class: ${data.provenance.delta25_revision_class}`);
}
if (data.provenance.delta25_row_count !== 8) {
  fail(`unexpected delta25_row_count: ${data.provenance.delta25_row_count}`);
}
if (data.provenance.delta25_project_09_status !== "approved") {
  fail(`unexpected delta25_project_09_status: ${data.provenance.delta25_project_09_status}`);
}
if (data.provenance.delta25_project_09_verdict !== "APPROVED_FOR_PUBLIC_USE") {
  fail(`unexpected delta25_project_09_verdict: ${data.provenance.delta25_project_09_verdict}`);
}
if (data.provenance.delta25_project_09_review_date !== "2026-09-18") {
  fail(`unexpected delta25_project_09_review_date: ${data.provenance.delta25_project_09_review_date}`);
}
if (data.provenance.delta25_project_09_package_id !== null) {
  fail(`r25 must not fabricate a Project 09 package id: got ${JSON.stringify(data.provenance.delta25_project_09_package_id)}`);
}
if (data.provenance.delta25_project_09_revision_id !== null) {
  fail(`r25 must not fabricate a Project 09 revision id: got ${JSON.stringify(data.provenance.delta25_project_09_revision_id)}`);
}
{
  const R25_RECORD = "timbuktoo-greentech-launchpad";
  const R25_REVISION = "P04-2026-09-18-TRAININGS-HOME-EXPANSION-TIMBUKTOO";
  const expected = {
    title: ["timbuktoo GreenTech Launchpad", "timbuktoo GreenTech Launchpad"],
    status: ["Rolling opportunity", "Oportunidade com candidaturas contínuas"],
    body: [
      "A rolling incubation opportunity for Africa-based or Africa-focused green and climate startups with a prototype or MVP. The programme offers mentoring, investment-readiness support and access to wider acceleration and investment pathways.",
      "Uma oportunidade de incubação com candidaturas contínuas para startups verdes e climáticas sediadas em África ou focadas no continente, com um protótipo ou MVP. O programa oferece mentoria, apoio à preparação para investimento e acesso a outras oportunidades de aceleração e investimento.",
    ],
    requirements: [
      "Applicants must be based in Africa or build solutions targeting African green and climate markets, have a prototype or MVP, have a committed founding team, address a relevant climate or environmental challenge, and demonstrate growth or scalability potential.",
      "Os candidatos devem estar sediados em África ou desenvolver soluções dirigidas aos mercados africanos nas áreas verde e climática, ter um protótipo ou MVP, contar com uma equipa fundadora empenhada, responder a um desafio climático ou ambiental relevante e demonstrar potencial de crescimento ou de escalabilidade.",
    ],
    good: [
      "The programme offers incubation, mentoring and investment-readiness support, with potential pathways to acceleration and early-stage investment opportunities. Acceptance, funding and investment are not guaranteed.",
      "O programa oferece incubação, mentoria e apoio à preparação para investimento, com possíveis vias de acesso a aceleração e a oportunidades de investimento em fase inicial. A aceitação, o financiamento e o investimento não são garantidos.",
    ],
    action: ["Apply", "Candidatar-se"],
    checked: ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026"],
    detail_checked: ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026"],
  };
  for (const [field, [en, pt]] of Object.entries(expected)) {
    const key = `training.record.${R25_RECORD}.${field}`;
    const row = data.keys[key];
    if (!row) {
      fail(`r25 key missing from generated locale data: ${key}`);
      continue;
    }
    if (row.en !== en) fail(`r25 ${key} EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== pt) fail(`r25 ${key} PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r25 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.record_id !== R25_RECORD) fail(`r25 ${key} is not scoped to its own record`);
    if (row.source_revision !== R25_REVISION) {
      fail(`r25 ${key} provenance is not the r25 revision: got ${JSON.stringify(row.source_revision)}`);
    }
    if (typeof row.pt !== "string" || row.pt === "") fail(`r25 ${key} has no governed Portuguese value`);
  }
  // Exactly these eight keys exist in the record's namespace — nothing was
  // added for a field the governed package marked NULL.
  const namespace = `training.record.${R25_RECORD}.`;
  const actual = Object.keys(data.keys).filter((key) => key.startsWith(namespace)).map((key) => key.slice(namespace.length)).sort();
  const authorized = Object.keys(expected).sort();
  if (JSON.stringify(actual) !== JSON.stringify(authorized)) {
    fail(`r25 ${R25_RECORD} key set is not the authorized eight fields: got ${JSON.stringify(actual)}, authorized ${JSON.stringify(authorized)}`);
  }
  // The governed programme identity keeps its lowercase initial in both
  // locales; it is never capitalized or respelled.
  const title = data.keys[`${namespace}title`];
  for (const [locale, value] of [["EN", title?.en], ["PT", title?.pt]]) {
    if (typeof value !== "string" || !value.includes("timbuktoo")) {
      fail(`r25 governed programme identity "timbuktoo" is not preserved in the ${locale} title`);
    }
    if (typeof value === "string" && value.includes("Timbuktoo")) {
      fail(`r25 governed programme identity was capitalized in the ${locale} title: ${JSON.stringify(value)}`);
    }
  }
}

// --- r26 delta spot check (timbuktoo EdTech Pan-African Incubation) ---
// Project 03 EDTECH_LIFECYCLE_RESOLVED, 18 September 2026, relayed by the
// Project 04 Manager / Control Tower. Same eight-field bounded shape and same
// honest-provenance shape as r25; the order states no new Project 09 round is
// required, so no Project 09 package/revision ID is fabricated.
//
// The record's lifecycle class (open-call-unknown-deadline) is internal
// governance architecture. This block asserts it never reaches public copy in
// either locale, and that the approved status/body wording was not reworded to
// describe it.
if (data.provenance.delta26_package_id !== "aprasa-trainings-home-expansion-edtech-r26") {
  fail(`unexpected delta26_package_id: ${data.provenance.delta26_package_id}`);
}
if (data.provenance.delta26_revision !== "P04-2026-09-18-TRAININGS-HOME-EXPANSION-EDTECH") {
  fail(`unexpected delta26_revision: ${data.provenance.delta26_revision}`);
}
if (data.provenance.delta26_revision_class !== "ADDITIVE_NEW_KEYS") {
  fail(`unexpected delta26_revision_class: ${data.provenance.delta26_revision_class}`);
}
if (data.provenance.delta26_row_count !== 8) {
  fail(`unexpected delta26_row_count: ${data.provenance.delta26_row_count}`);
}
if (data.provenance.delta26_project_09_status !== "approved") {
  fail(`unexpected delta26_project_09_status: ${data.provenance.delta26_project_09_status}`);
}
if (data.provenance.delta26_project_09_verdict !== "APPROVED_FOR_PUBLIC_USE") {
  fail(`unexpected delta26_project_09_verdict: ${data.provenance.delta26_project_09_verdict}`);
}
if (data.provenance.delta26_project_09_review_date !== "2026-09-18") {
  fail(`unexpected delta26_project_09_review_date: ${data.provenance.delta26_project_09_review_date}`);
}
if (data.provenance.delta26_project_09_package_id !== null) {
  fail(`r26 must not fabricate a Project 09 package id: got ${JSON.stringify(data.provenance.delta26_project_09_package_id)}`);
}
if (data.provenance.delta26_project_09_revision_id !== null) {
  fail(`r26 must not fabricate a Project 09 revision id: got ${JSON.stringify(data.provenance.delta26_project_09_revision_id)}`);
}
if (data.provenance.delta26_lifecycle_disclosure_policy !== "INTERNAL_TOKEN_NEVER_PUBLIC") {
  fail(`unexpected delta26_lifecycle_disclosure_policy: ${data.provenance.delta26_lifecycle_disclosure_policy}`);
}
{
  const R26_RECORD = "timbuktoo-edtech-pan-african-incubation";
  const R26_REVISION = "P04-2026-09-18-TRAININGS-HOME-EXPANSION-EDTECH";
  const INTERNAL_TOKEN = "open-call-unknown-deadline";
  const expected = {
    title: [
      "timbuktoo EdTech Pan-African Incubation Programme",
      "timbuktoo — Programa Pan-Africano de Incubação EdTech",
    ],
    status: ["Currently shown as open", "Atualmente apresentada como aberta"],
    body: [
      "A pan-African incubation opportunity for startups working in education, training or skills development. The opportunity is currently shown as open and requires an Africa-based team with a prototype.",
      "Uma oportunidade pan-africana de incubação para startups que trabalham nas áreas da educação, formação ou desenvolvimento de competências. A oportunidade é atualmente apresentada como aberta e requer uma equipa sediada em África com um protótipo.",
    ],
    requirements: [
      "Applicants must be based in Africa, offer a solution related to education, training or skills development, have a prototype that can be tested or deployed in a local context, and have a committed team available to participate in the incubation programme.",
      "Os candidatos devem estar sediados em África, apresentar uma solução relacionada com educação, formação ou desenvolvimento de competências, dispor de um protótipo que possa ser testado ou implementado num contexto local e contar com uma equipa empenhada e disponível para participar no programa de incubação.",
    ],
    good: [
      "The opportunity is currently shown as open. No authoritative closing date or rolling-intake rule has been established. The programme offers incubation and investment-readiness support, but funding or investment is not guaranteed.",
      "A oportunidade é atualmente apresentada como aberta. Não foi estabelecida qualquer data-limite oficial nem uma regra de candidaturas contínuas. O programa oferece incubação e apoio à preparação para investimento, mas o financiamento ou o investimento não são garantidos.",
    ],
    action: ["Apply", "Candidatar-se"],
    checked: ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026"],
    detail_checked: ["Checked 17 September 2026", "Revisto em 17 de setembro de 2026"],
  };
  for (const [field, [en, pt]] of Object.entries(expected)) {
    const key = `training.record.${R26_RECORD}.${field}`;
    const row = data.keys[key];
    if (!row) {
      fail(`r26 key missing from generated locale data: ${key}`);
      continue;
    }
    if (row.en !== en) fail(`r26 ${key} EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== pt) fail(`r26 ${key} PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r26 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.record_id !== R26_RECORD) fail(`r26 ${key} is not scoped to its own record`);
    if (row.source_revision !== R26_REVISION) {
      fail(`r26 ${key} provenance is not the r26 revision: got ${JSON.stringify(row.source_revision)}`);
    }
    if (typeof row.pt !== "string" || row.pt === "") fail(`r26 ${key} has no governed Portuguese value`);
    // The internal lifecycle token is never public copy, in either locale.
    for (const [locale, value] of [["EN", row.en], ["PT", row.pt]]) {
      if (typeof value === "string" && value.includes(INTERNAL_TOKEN)) {
        fail(`r26 ${key} leaks the internal lifecycle token "${INTERNAL_TOKEN}" into ${locale} public copy`);
      }
    }
  }
  // Exactly these eight keys — nothing added for a NULL slot.
  const namespace = `training.record.${R26_RECORD}.`;
  const actual = Object.keys(data.keys).filter((key) => key.startsWith(namespace)).map((key) => key.slice(namespace.length)).sort();
  const authorized = Object.keys(expected).sort();
  if (JSON.stringify(actual) !== JSON.stringify(authorized)) {
    fail(`r26 ${R26_RECORD} key set is not the authorized eight fields: got ${JSON.stringify(actual)}, authorized ${JSON.stringify(authorized)}`);
  }
  const title = data.keys[`${namespace}title`];
  for (const [locale, value] of [["EN", title?.en], ["PT", title?.pt]]) {
    if (typeof value !== "string" || !value.includes("timbuktoo")) {
      fail(`r26 governed programme identity "timbuktoo" is not preserved in the ${locale} title`);
    }
    if (typeof value === "string" && value.includes("Timbuktoo")) {
      fail(`r26 governed programme identity was capitalized in the ${locale} title: ${JSON.stringify(value)}`);
    }
  }
}

// --- r14 delta spot check (runtime section fallback note) ---
// The one string the collection-hub tranche shipped unresolved, now approved.
// Pinned here so neither locale can drift and so the protected brand string
// survives the translation (Project 09 identity policy: TRANSLATE, preserve
// A PRASA).
{
  const row = data.keys["system.media_fallback.section_note"];
  if (!row) {
    fail("r14 key missing from generated locale data: system.media_fallback.section_note");
  } else {
    if (row.en !== "A PRASA section thumbnail — not provider-specific imagery.") {
      fail("r14 system.media_fallback.section_note EN drifted from the incumbent runtime string");
    }
    if (row.pt !== "Miniatura da secção A PRASA — imagem não específica do prestador.") {
      fail("r14 system.media_fallback.section_note PT drifted from the approved value");
    }
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail("r14 system.media_fallback.section_note must be REQUIRED_FOR_PT_LAUNCH");
    if (row.source_revision !== "P03-PT-SOURCE-2026-09-06-r14") fail("r14 system.media_fallback.section_note provenance is not the r14 revision");
    if (!row.pt.includes("A PRASA")) fail("r14 system.media_fallback.section_note drops the protected brand string from its PT value");
  }
  // The incumbent Things-to-Do fallback pair it sits alongside is untouched.
  const label = data.keys["system.media_fallback.label"];
  const note = data.keys["system.media_fallback.note"];
  if (!label || label.en !== "Things to Do" || label.pt !== "O que fazer") {
    fail("system.media_fallback.label changed; the runtime fallback contract depends on it");
  }
  if (!note || note.pt !== "Miniatura editorial da A PRASA — não é uma imagem desta atividade específica.") {
    fail("system.media_fallback.note changed; the runtime fallback contract depends on it");
  }
}

// --- r13 delta spot checks (Things-to-Do collection hub) ---
// The hub package is chrome copy only. These assertions pin the exact approved
// EN/PT strings the hub renders, prove the package introduced no record-scoped
// key (which would mean event copy was reopened outside the governed event
// lane), and prove the two keys Project 09 proposed but Project 04 bound onto
// incumbent keys were NOT introduced as duplicates.
const r13Expected = {
  "things.hub.h1": [
    "Things to Do in Mindelo & São Vicente",
    "O que fazer em Mindelo e São Vicente",
  ],
  "things.hub.intro": [
    "Discover current events, exhibitions, activities and other things happening across Mindelo and São Vicente, selected from sources A PRASA has checked.",
    "Descobre eventos, exposições, atividades e outras coisas que estão a acontecer em Mindelo e São Vicente, selecionados a partir de fontes verificadas pela A PRASA.",
  ],
  "things.hub.boundary": [
    "A curated selection of current listings — not a complete events calendar.",
    "Uma seleção cuidada de propostas atuais — não um calendário completo de eventos.",
  ],
  "home.things.hub_action": ["Explore Things to Do", "Explorar o que fazer"],
  "things.hub.card_action.label": ["View details", "Ver detalhes"],
  "things.hub.empty_state": [
    "There aren’t any current Things-to-Do listings available right now. Explore Mindelo Essentials or return to Home for more from A PRASA.",
    "Neste momento, não há propostas atuais disponíveis em O que fazer na A PRASA. Explora os Essenciais de Mindelo ou volta à página inicial para descobrires mais na A PRASA.",
  ],
  "things.hub.meta.title": [
    "Things to Do in Mindelo & São Vicente | A PRASA",
    "O que fazer em Mindelo e São Vicente | A PRASA",
  ],
  "things.hub.meta.description": [
    "Explore A PRASA’s curated selection of current events, exhibitions and activities in Mindelo and São Vicente, Cabo Verde.",
    "Explora uma seleção cuidada de eventos, exposições e atividades atuais da A PRASA em Mindelo e São Vicente, Cabo Verde.",
  ],
};
for (const [key, [en, pt]] of Object.entries(r13Expected)) {
  const row = data.keys[key];
  if (!row) {
    fail(`r13 key missing from generated locale data: ${key}`);
    continue;
  }
  if (row.en !== en) fail(`r13 ${key} EN drifted from the approved value`);
  if (row.pt !== pt) fail(`r13 ${key} PT drifted from the approved value`);
  if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`r13 ${key} must be REQUIRED_FOR_PT_LAUNCH`);
  if (row.source_revision !== "P03-PT-SOURCE-2026-09-04-r13") fail(`r13 ${key} provenance is not the r13 revision`);
  if (row.record_id != null) fail(`r13 ${key} is record-scoped; the hub package carries no record copy`);
}
for (const key of ["things.hub.collection_label", "things.hub.return_label"]) {
  if (data.keys[key]) {
    fail(`${key} was introduced as a new key; Project 04 bound it onto the incumbent architecture instead (see the r13 package's incumbent_key_bindings)`);
  }
}
// The collection wording the hub reuses instead of things.hub.collection_label.
const r13CollectionLabel = data.keys["things.shared.back_to_things"];
if (!r13CollectionLabel || r13CollectionLabel.en !== "← Things to Do" || r13CollectionLabel.pt !== "← O que fazer") {
  fail("things.shared.back_to_things no longer carries the approved collection wording the hub relies on");
}

// --- r28 delta spot check (Things-to-Do detail contextual Home return) ---
// Project 03 semantic authority P03-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-D01,
// Project 09 linguistic revision P09-PT-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-r1.
// One independent key; it must never reuse or overwrite things.shared.back_to_things.
{
  const R28_KEY = "things.detail.home_section_return";
  const R28_REVISION = "P09-PT-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-r1";
  const prov = data.provenance;
  if (prov.delta28_package_id !== "aprasa-pt-ttd-contextual-home-return-r28") fail(`unexpected delta28_package_id: ${prov.delta28_package_id}`);
  if (prov.delta28_revision !== R28_REVISION) fail(`unexpected delta28_revision: ${prov.delta28_revision}`);
  if (prov.delta28_revision_class !== "ADDITIVE_NEW_KEYS") fail(`unexpected delta28_revision_class: ${prov.delta28_revision_class}`);
  if (prov.delta28_row_count !== 1 || data.counts.r28_delta_rows !== 1) fail("r28 must supply exactly one row");
  if (prov.delta28_semantic_authority_id !== "P03-TTD-CONTEXTUAL-HOME-RETURN-2026-10-27-D01") fail("r28 Project 03 semantic authority id is missing or changed");
  if (prov.delta28_project_09_revision_id !== R28_REVISION) fail("r28 Project 09 linguistic revision id is missing or changed");
  if (prov.delta28_project_09_status !== "approved" || prov.delta28_project_09_verdict !== "APPROVED_FOR_PUBLIC_USE") fail("r28 is not approved for public use");
  const row = data.keys[R28_KEY];
  if (!row) {
    fail(`r28 key missing from generated locale data: ${R28_KEY}`);
  } else {
    if (row.en !== "Go to Things to Do on the homepage") fail(`${R28_KEY} EN does not match the approved copy: got ${JSON.stringify(row.en)}`);
    if (row.pt !== "Ir para O que fazer na página inicial") fail(`${R28_KEY} PT does not match the approved copy: got ${JSON.stringify(row.pt)}`);
    if (row.scope_status !== "REQUIRED_FOR_PT_LAUNCH") fail(`${R28_KEY} must be REQUIRED_FOR_PT_LAUNCH`);
    if (row.translation_status !== "APPROVED") fail(`${R28_KEY} must be APPROVED`);
    if (row.record_id !== null) fail(`${R28_KEY} must not be record-scoped: got ${JSON.stringify(row.record_id)}`);
    if (row.source_revision !== R28_REVISION) fail(`${R28_KEY} provenance is not the r28 revision`);
  }
  // Fail closed on a duplicated key in the raw package (JSON.parse would keep the last).
  const rawPackage = readFileSync(path.join(ROOT, "data/locales/pt-overlay-r28-ttd-contextual-home-return.source.json"), "utf8");
  if (rawPackage.split(`"key": "${R28_KEY}"`).length !== 2) fail(`r28 package must declare ${R28_KEY} exactly once`);
}

// --- r9 source correction (Sinergia da Matéria, Project 03, 01 September 2026) ---
// r9 first corrected three keys to the month-level public meaning; the r30
// presentation correction (Project 09, 27 October 2026) has since replaced
// their effective text and, with it, the dates label. This block pins the CURRENT
// effective text, proves the r9 correction survives as the prior auditable link,
// proves the superseded July-August meaning is gone, and proves no exact
// November closing day was introduced anywhere in the overlay.
const r9Id = "event.sinergia-da-materia";
const r30Revision = "P09-PT-SINERGIA-PRESENTATION-2026-10-27-r1";
const r30Expected = {
  [`${r9Id}.detail.fact.dates.label`]: {
    en: "Previously advertised exhibition dates",
    pt: "Datas da exposição anteriormente anunciadas",
    prior: null,
  },
  [`${r9Id}.display.status`]: {
    en: "Visitor access not currently confirmed",
    pt: "Acesso de visitantes ainda não confirmado",
    prior: "On view until November 2026",
  },
  [`${r9Id}.detail.fact.dates.value_display`]: {
    en: "Earlier information indicated the exhibition would remain on view until November 2026. Current visitor access is unconfirmed.",
    pt: "Informações anteriores indicavam que a exposição permaneceria em exibição até novembro de 2026. O acesso atual de visitantes não está confirmado.",
    prior: "On view until November 2026",
  },
  [`${r9Id}.seo.description`]: {
    en: "Sinergia da Matéria: Entre o Bruto e o Traço, an exhibition by Davitson Almeida at CNAD in Mindelo. Current visitor access is unconfirmed.",
    pt: "Sinergia da Matéria: Entre o Bruto e o Traço, uma exposição de Davitson Almeida no CNAD, em Mindelo. O acesso atual de visitantes não está confirmado.",
    prior: "Sinergia da Matéria: Entre o Bruto e o Traço is an exhibition by Davitson Almeida at CNAD’s Galeria Zero in Mindelo, on view until November 2026.",
  },
};
const r9Expected = r30Expected;
for (const [key, expected] of Object.entries(r9Expected)) {
  const row = data.keys[key];
  if (!row) {
    fail(`r9 corrected key missing from locale data: ${key}`);
    continue;
  }
  if (row.en !== expected.en) fail(`${key} EN is not the approved correction: got ${JSON.stringify(row.en)}`);
  if (row.pt !== expected.pt) fail(`${key} PT is not the approved correction: got ${JSON.stringify(row.pt)}`);
  if (row.source_revision !== r30Revision) {
    fail(`${key} does not carry the r30 source revision: got ${row.source_revision}`);
  }
  // Superseded provenance must survive the swap so the prior approved meaning
  // stays auditable.
  const correction = row.source_correction;
  if (!correction) {
    fail(`${key} lost its source-correction provenance`);
    continue;
  }
  if (correction.revision_class !== "OVERRIDE_EXISTING_KEYS_WITH_SOURCE_CORRECTION") fail(`${key} correction revision_class mismatch`);
  if (correction.superseded_source_status !== "SUPERSEDED") fail(`${key} superseded_source_status is not SUPERSEDED`);
  if (correction.owning_project !== "Project 03") fail(`${key} correction owning_project mismatch`);
  if (correction.replacement_status !== "SEMANTICALLY_APPROVED / LINGUISTICALLY_REVIEWED") fail(`${key} correction replacement_status mismatch`);
  if (correction.semantic_change !== true) fail(`${key} correction does not declare semantic_change`);
  if (!correction.superseded_en || !correction.superseded_pt) fail(`${key} correction did not preserve the superseded EN/PT values`);
  if (expected.prior === null) {
    // The dates label was never corrected before: its superseded value is the original label.
    if (correction.superseded_en !== "Dates" || correction.superseded_pt !== "Datas") fail(`${key} did not preserve the original label`);
  } else {
    if (correction.superseded_en !== expected.prior) fail(`${key} superseded EN is not the r9 value`);
    const prior = correction.prior_source_correction;
    if (!prior) fail(`${key} lost its prior r9 source-correction link`);
    else {
      if (correction.superseded_source_revision !== "P03-PT-SOURCE-2026-09-01-r9") fail(`${key} superseded revision is not r9`);
      if (prior.superseding_ruling !== "P03-SINERGIA-CURRENTNESS-2026-09-01") fail(`${key} prior correction ruling reference mismatch`);
      if (!prior.superseded_en || !prior.superseded_pt || prior.superseded_source_revision !== "P03-PT-SOURCE-2026-08-25-r1") fail(`${key} prior original (July-August era) value/revision was not preserved`);
    }
  }
  for (const [side, text] of [["EN", row.en], ["PT", row.pt]]) {
    if (/31 August 2026|31 de agosto de 2026/.test(text)) {
      fail(`${key} ${side} still carries the superseded 31 August 2026 meaning`);
    }
  }
}

// No governed string anywhere may name an exact day in November 2026 for this
// record: the closing day is not established and must never be inferred.
for (const [key, row] of Object.entries(data.keys)) {
  if (!key.startsWith(`${r9Id}.`)) continue;
  for (const [side, text] of [["EN", row.en ?? ""], ["PT", row.pt ?? ""]]) {
    if (/\b\d{1,2}\s+(de\s+)?(November|novembro)\b/i.test(text) || /\b(November|novembro)\s+\d{1,2}\b/i.test(text)) {
      fail(`${key} ${side} infers an exact November day: ${JSON.stringify(text)}`);
    }
  }
}

// --- Sinergia free admission (additive lane, Project 03 confirmation) ---
const r9Admission = {
  [`${r9Id}.detail.fact.admission.label`]: { en: "Admission", pt: "Admissão" },
  [`${r9Id}.detail.fact.admission.value_display`]: { en: "Free admission", pt: "Entrada livre" },
};
for (const [key, expected] of Object.entries(r9Admission)) {
  const row = data.keys[key];
  if (!row) {
    fail(`Sinergia admission key missing from locale data: ${key}`);
    continue;
  }
  if (row.en !== expected.en) fail(`${key} EN mismatch: got ${JSON.stringify(row.en)}`);
  if (row.pt !== expected.pt) fail(`${key} PT mismatch: got ${JSON.stringify(row.pt)}`);
  // Additive, never routed through the source-correction class.
  if (row.source_correction) fail(`${key} must not carry a source correction — free admission is an additive addition`);
}

// --- r29 Sinergia access disclosure (Project 09, 27 October 2026; relabelled from r28, source_revision unchanged) ---
// Exactly two strictly additive record-scoped keys with the approved wording.
const r29Revision = "P09-PT-SINERGIA-ACCESS-DISCLOSURE-2026-10-27-r1";
const r29Approved = {
  [`${r9Id}.access_notice_heading`]: {
    en: "Visitor access not currently confirmed",
    pt: "Acesso de visitantes ainda não confirmado",
  },
  [`${r9Id}.access_notice_body`]: {
    en: "Earlier exhibition information indicated that Sinergia da Matéria would remain on view until November 2026. However, newer CNAD programming has been announced for Galeria Zero, and we have not confirmed whether this exhibition remains accessible to visitors. Please check directly with CNAD before planning a visit.",
    pt: "Informações anteriores sobre a exposição indicavam que Sinergia da Matéria permaneceria em exibição até novembro de 2026. No entanto, foi anunciada uma programação mais recente do CNAD para a Galeria Zero, e não confirmámos se esta exposição continua acessível a visitantes. Confirme diretamente com o CNAD antes de planear uma visita.",
  },
};
for (const [key, expected] of Object.entries(r29Approved)) {
  const row = data.keys[key];
  if (!row) { fail(`r29 Sinergia key missing from locale data: ${key}`); continue; }
  if (row.en !== expected.en) fail(`${key} EN does not match the approved Project 09 wording`);
  if (row.pt !== expected.pt) fail(`${key} PT does not match the approved Project 09 wording`);
  if (row.source_revision !== r29Revision) fail(`${key} source_revision mismatch: ${row.source_revision}`);
  if (row.record_id !== "sinergia-da-materia" || row.scope_status !== "REQUIRED_FOR_PT_LAUNCH" ||
      row.identity_policy !== "TRANSLATE_NORMALLY" || row.translation_status !== "APPROVED") {
    fail(`${key} carries the wrong r29 row metadata`);
  }
  if (row.source_correction) fail(`${key} must not carry a source correction — r29 is strictly additive`);
}
if (Object.keys(data.keys).filter((k) => k.startsWith(`${r9Id}.access_notice`)).length !== 2) {
  fail("r29 must add exactly two access_notice keys for sinergia-da-materia");
}

// --- r31 / r32: 50 Anos withdrawal (Project 03 ruling 19 November 2026; Project 09 packages) ---
// r31 is strictly additive (two access_notice keys). r32 is a bounded SOURCE CORRECTION of four
// existing keys that preserves the superseded EN/PT and the prior source revision per key.
const fiftyId = "event.50-anos-de-memoria-criacao-e-resistencia";
const fiftyR31Revision = "P09-PT-50-ANOS-ACCESS-DISCLOSURE-2026-11-19-r1";
const fiftyR32Revision = "P09-PT-50-ANOS-WITHDRAWAL-PRESENTATION-2026-11-19-r1";
const fiftyPrevRevision = "P09-PT-50-ANOS-DE-MEMORIA-CRIACAO-E-RESISTENCIA-2026-09-01-r1";
const fiftyAuthority = "Project 03 editorial ruling 2026-11-19: WITHDRAW_FROM_CURRENT_DISCOVERY / EXACT_END_DATE_NOT_APPROVED";
const fiftyR31Approved = {
  [`${fiftyId}.access_notice_heading`]: {
    en: "Visitor access not currently confirmed",
    pt: "Acesso de visitantes ainda não confirmado",
  },
  [`${fiftyId}.access_notice_body`]: {
    en: "Earlier information indicated that 50 Anos de Memória, Criação e Resistência would remain on view into November 2026. We have not confirmed whether visitors can currently access this exhibition. Please check directly with CNAD before planning a visit.",
    pt: "Informações anteriores indicavam que 50 Anos de Memória, Criação e Resistência permaneceria em exibição até novembro de 2026. Não confirmámos se esta exposição continua atualmente acessível a visitantes. Confirme diretamente com o CNAD antes de planear uma visita.",
  },
};
for (const [key, expected] of Object.entries(fiftyR31Approved)) {
  const row = data.keys[key];
  if (!row) { fail(`r31 50 Anos key missing from locale data: ${key}`); continue; }
  if (row.en !== expected.en) fail(`${key} EN does not match the approved r31 value`);
  if (row.pt !== expected.pt) fail(`${key} PT does not match the approved r31 value`);
  if (row.source_revision !== fiftyR31Revision) fail(`${key} source_revision mismatch: ${row.source_revision}`);
  if (row.record_id !== "50-anos-de-memoria-criacao-e-resistencia" || row.scope_status !== "REQUIRED_FOR_PT_LAUNCH" ||
      row.identity_policy !== "TRANSLATE_NORMALLY" || row.translation_status !== "APPROVED") {
    fail(`${key} carries the wrong r31 row metadata`);
  }
  if (row.source_correction) fail(`${key} must not carry a source correction — r31 is strictly additive`);
}
if (Object.keys(data.keys).filter((k) => k.startsWith(`${fiftyId}.access_notice`)).length !== 2) {
  fail("r31 must add exactly two access_notice keys for 50-anos-de-memoria-criacao-e-resistencia");
}
const fiftyR32Approved = {
  [`${fiftyId}.display.status`]: {
    old_en: "Opened 23 July 2026 · On view into November 2026",
    old_pt: "Inaugurada em 23 de julho de 2026 · Em exibição até novembro de 2026",
    en: "Visitor access not currently confirmed",
    pt: "Acesso de visitantes ainda não confirmado",
  },
  [`${fiftyId}.detail.fact.dates.label`]: {
    old_en: "Dates",
    old_pt: "Datas",
    en: "Previously advertised exhibition dates",
    pt: "Datas da exposição anteriormente anunciadas",
  },
  [`${fiftyId}.detail.fact.dates.value_display`]: {
    old_en: "Opened 23 July 2026 · On view into November 2026",
    old_pt: "Inaugurada em 23 de julho de 2026 · Em exibição até novembro de 2026",
    en: "The exhibition opened on 23 July 2026. Earlier information indicated that it would remain on view into November 2026. Current visitor access is unconfirmed.",
    pt: "A exposição foi inaugurada em 23 de julho de 2026. Informações anteriores indicavam que permaneceria em exibição até novembro de 2026. O acesso atual de visitantes não está confirmado.",
  },
  [`${fiftyId}.detail.body`]: {
    old_en: "50 Anos de Memória, Criação e Resistência is an exhibition at CNAD’s Galeria Bela Duarte in Mindelo, presented in connection with the 50th anniversary of Cooperativa Resistência.\n\nThe exhibition opened on 23 July 2026 and is on view into November 2026.",
    old_pt: "50 Anos de Memória, Criação e Resistência é uma exposição na Galeria Bela Duarte do CNAD, em Mindelo, apresentada no âmbito do 50.º aniversário da Cooperativa Resistência.\n\nA exposição foi inaugurada em 23 de julho de 2026 e está em exibição até novembro de 2026.",
    en: "50 Anos de Memória, Criação e Resistência is an exhibition at CNAD’s Galeria Bela Duarte in Mindelo, presented in connection with the 50th anniversary of Cooperativa Resistência.\n\nThe exhibition opened on 23 July 2026. Earlier information indicated that it would remain on view into November 2026, but current visitor access has not been confirmed.",
    pt: "50 Anos de Memória, Criação e Resistência é uma exposição na Galeria Bela Duarte do CNAD, em Mindelo, apresentada no âmbito do 50.º aniversário da Cooperativa Resistência.\n\nA exposição foi inaugurada em 23 de julho de 2026. Informações anteriores indicavam que permaneceria em exibição até novembro de 2026, mas o acesso atual de visitantes não foi confirmado.",
  },
};
for (const [key, expected] of Object.entries(fiftyR32Approved)) {
  const row = data.keys[key];
  if (!row) { fail(`r32 50 Anos key missing from locale data: ${key}`); continue; }
  if (row.en !== expected.en) fail(`${key} EN does not match the approved r32 value`);
  if (row.pt !== expected.pt) fail(`${key} PT does not match the approved r32 value`);
  if (row.source_revision !== fiftyR32Revision) fail(`${key} does not carry the r32 source revision: got ${row.source_revision}`);
  const correction = row.source_correction;
  if (!correction) { fail(`${key} lost its source-correction provenance`); continue; }
  if (correction.revision_class !== "OVERRIDE_EXISTING_KEYS_WITH_SOURCE_CORRECTION") fail(`${key} correction revision_class mismatch`);
  if (correction.superseded_source_status !== "SUPERSEDED") fail(`${key} superseded_source_status is not SUPERSEDED`);
  if (correction.owning_project !== "Project 03" || correction.semantic_authority !== fiftyAuthority) fail(`${key} correction lost its Project 03 semantic authority`);
  if (correction.superseded_en !== expected.old_en) fail(`${key} did not preserve the superseded EN`);
  if (correction.superseded_pt !== expected.old_pt) fail(`${key} did not preserve the superseded PT`);
  if (correction.superseded_source_revision !== fiftyPrevRevision) fail(`${key} did not preserve the prior source revision`);
  if (correction.prior_source_correction) fail(`${key} unexpectedly carries a prior correction chain`);
  for (const side of ["en", "pt"]) {
    const text = row[side];
    if (/\b(\d{1,2})\s+(de\s+)?(November|novembro)\b/i.test(text) || /\b(November|novembro)\s+\d{1,2}\b/i.test(text)) {
      fail(`${key} ${side} states or infers an exact November day`);
    }
  }
}
if (data.provenance.delta31_revision !== fiftyR31Revision || data.provenance.delta31_revision_class !== "ADDITIVE_EVENT_KEYS" ||
    data.provenance.delta31_row_count !== 2) fail("r31 provenance is missing or wrong");
if (data.provenance.delta32_revision !== fiftyR32Revision || data.provenance.delta32_previous_revision !== fiftyPrevRevision ||
    data.provenance.delta32_revision_class !== "OVERRIDE_EXISTING_KEYS_WITH_SOURCE_CORRECTION" ||
    data.provenance.delta32_row_count !== 4) fail("r32 provenance is missing or wrong");
if (data.provenance.delta31_semantic_authority !== fiftyAuthority || data.provenance.delta32_semantic_authority !== fiftyAuthority) {
  fail("r31/r32 provenance lost the Project 03 semantic authority reference");
}

// --- r8 delta spot checks (same-day PART_ILHAS / Artemisa Ferreira event) ---
// Pins the governed date/time, the free-admission fact established by the
// Project 03 ruling of 29 August 2026, the official-title identity policy, and
// the event-image alt approved by Project 09 after inspecting the flyer.
const r8Id = "event.part-ilhas-artemisa-ferreira";
const r8Keys = [
  "title", "summary", "display.status", "display.meta", "display.checked",
  "media.alt", "card_action.label", "detail.good_to_know", "detail.body",
  "detail.checked", "detail.action_label", "seo.description", "seo.title",
  "detail.fact.date.label", "detail.fact.date.value_display",
  "detail.fact.guest.label", "detail.fact.guest.value_display",
  "detail.fact.where.label", "detail.fact.where.value_display",
  "detail.fact.admission.label", "detail.fact.admission.value_display",
].map((k) => `${r8Id}.${k}`);
for (const k of r8Keys) {
  if (!data.keys[k]) fail(`r8 key missing from locale data: ${k}`);
}
const r8Spot = {
  [`${r8Id}.display.status`]: "Sábado, 29 de agosto de 2026 · 18:30",
  [`${r8Id}.detail.fact.date.value_display`]: "Sábado, 29 de agosto de 2026 · 18:30",
  [`${r8Id}.detail.fact.guest.label`]: "Convidada",
  [`${r8Id}.detail.fact.guest.value_display`]: "Artemisa Ferreira · Cineasta e poeta",
  [`${r8Id}.detail.fact.admission.label`]: "Admissão",
  [`${r8Id}.detail.fact.admission.value_display`]: "Entrada livre",
  [`${r8Id}.card_action.label`]: "Ver evento",
  [`${r8Id}.detail.action_label`]: "Ver página oficial do evento",
};
for (const [k, expected] of Object.entries(r8Spot)) {
  if (data.keys[k] && data.keys[k].pt !== expected) {
    fail(`${k} PT does not match the approved Project 09 r8 string: got ${JSON.stringify(data.keys[k].pt)}`);
  }
}
// The official event title is identity-preserved verbatim in both locales.
const r8Title = data.keys[`${r8Id}.title`];
if (r8Title) {
  if (r8Title.identity_policy !== "PRESERVE_OFFICIAL_EVENT_TITLE") {
    fail(`${r8Id}.title must carry identity_policy PRESERVE_OFFICIAL_EVENT_TITLE`);
  }
  if (r8Title.en !== r8Title.pt) {
    fail(`${r8Id}.title must be preserved verbatim across locales`);
  }
}
// The 18:30 start time is factual and must survive verbatim in both locales.
for (const k of [`${r8Id}.display.status`, `${r8Id}.detail.fact.date.value_display`]) {
  const row = data.keys[k];
  if (row && !(row.en.includes("18:30") && row.pt.includes("18:30"))) {
    fail(`${k} does not carry the approved 18:30 start time in both locales`);
  }
}
// Project 03 ruled admission free on 29 August 2026; the PT alt is authorized
// to carry "Entrada Livre". No r8 string may introduce a ticket price, a
// registration requirement, or an eligibility restriction.
for (const k of r8Keys) {
  const row = data.keys[k];
  if (!row) continue;
  for (const text of [row.en, row.pt]) {
    if (text && /\b(ticket|bilhete|inscri[cç][aã]o obrigat|registration required|reserva obrigat|\d+\s?(CVE|EUR|€))\b/i.test(text)) {
      fail(`r8 key "${k}" introduces ticketing, registration or eligibility language that is not in the approved packet`);
    }
  }
}

// --- r7 delta spot checks (single Simabo Organizations & Ways to Help record) ---
// Pins the record's governed strings, both hours values in both locales, and two
// structural guards: clinical support stays a single contextual list item, and
// donation support stays informational (contact only, never a payment flow).
const r7Keys = [
  "ui.ways_to_help",
  "ui.current_volunteer_hours",
  "ui.contact",
  "home.help.simabo.contact_action",
  "home.help.simabo.checked",
  "home.help.simabo.detail_checked",
  "home.help.simabo.leaflet_alt",
  "home.help.simabo.hours.dog_walking_label",
  "home.help.simabo.hours.dog_walking_value",
  "home.help.simabo.hours.cats_label",
  "home.help.simabo.hours.cats_value",
  "home.help.record.simabo.intro",
  "home.help.record.simabo.ways_intro",
  "home.help.record.simabo.way_dogs",
  "home.help.record.simabo.way_cats",
  "home.help.record.simabo.way_skills",
  "home.help.record.simabo.way_clinical",
  "home.help.record.simabo.way_donation",
  "home.help.record.simabo.closing",
];
for (const k of r7Keys) {
  if (!data.keys[k]) fail(`r7 key missing from locale data: ${k}`);
}
const r7Spot = {
  "ui.ways_to_help": "Formas de ajudar",
  "ui.current_volunteer_hours": "Horário atual de voluntariado",
  "ui.contact": "Contacto",
  "home.help.simabo.contact_action": "Contactar a Simabo",
  "home.help.simabo.hours.dog_walking_label": "Passear cães",
  "home.help.simabo.hours.dog_walking_value": "07:00–13:00 ou 13:00–18:30",
  "home.help.simabo.hours.cats_label": "Ajudar com os gatos",
  "home.help.simabo.hours.cats_value": "09:00–18:00",
};
for (const [k, expected] of Object.entries(r7Spot)) {
  if (data.keys[k] && data.keys[k].pt !== expected) {
    fail(`${k} PT does not match the approved Project 09 r7 string: got ${JSON.stringify(data.keys[k].pt)}`);
  }
}
// Approved Simabo hours are factual and must survive verbatim in BOTH locales.
const r7HoursEn = {
  "home.help.simabo.hours.dog_walking_value": "07:00–13:00 or 13:00–18:30",
  "home.help.simabo.hours.cats_value": "09:00–18:00",
};
for (const [k, expected] of Object.entries(r7HoursEn)) {
  if (data.keys[k] && data.keys[k].en !== expected) {
    fail(`${k} EN does not match the approved Simabo hours: got ${JSON.stringify(data.keys[k].en)}`);
  }
}
// Clinical/veterinary support is one contextual item inside the single Simabo
// record. No other r7 key may carry it — that is what keeps a standalone
// veterinary/clinic record from reappearing through the overlay.
for (const k of r7Keys) {
  const row = data.keys[k];
  if (!row || k === "home.help.record.simabo.way_clinical") continue;
  for (const text of [row.en, row.pt]) {
    if (text && /veterinar|veterinár|nurse|enfermeir|clinical work|trabalho clínico/i.test(text)) {
      fail(`r7 key "${k}" carries clinical/veterinary language outside the single approved list item`);
    }
  }
}
// Donation support is informational only: it routes to the public contact
// address. No r7 string may introduce payment/donation-flow language.
for (const k of r7Keys) {
  const row = data.keys[k];
  if (!row) continue;
  for (const text of [row.en, row.pt]) {
    if (text && /\b(donate now|give now|pay|payment|iban|paypal|mbway|nib|bank transfer|transferência bancária|pagamento)\b/i.test(text)) {
      fail(`r7 key "${k}" introduces donation-payment language; donation support must stay informational`);
    }
  }
}

// --- r6 scope guard: category D copy must NOT have been converted to tu ---
// These are factual / eligibility / source / trust rows adjacent to the r6
// surfaces. They are deliberately outside the 42-key delta and must keep the
// restrained third-person register.
const r6MustNotChange = {
  "home.training.emar.urgent_badge": "Oportunidade urgente",
  "home.training.emar.deadline_prominent": "Candidate-se até 30 de agosto de 2026",
  "mindelo.sources.body_2":
    "A PRASA está disponível em inglês e português. O conteúdo em português é publicado após revisão humana.",
  "ui.current": "Atual",
};
for (const [k, expected] of Object.entries(r6MustNotChange)) {
  if (data.keys[k] && data.keys[k].pt !== expected) {
    fail(`category-D key "${k}" was altered outside the approved r6 scope: got ${JSON.stringify(data.keys[k].pt)}`);
  }
}

// --- r5 delta spot checks (EMAR / Kre+ urgent-opportunity treatment) ---
const r5Keys = ["home.training.emar.urgent_badge", "home.training.emar.deadline_prominent"];
for (const k of r5Keys) {
  if (!data.keys[k]) fail(`r5 key missing from locale data: ${k}`);
}
if (data.keys["home.training.emar.urgent_badge"]?.pt !== "Oportunidade urgente") {
  fail(`home.training.emar.urgent_badge PT does not match the approved Project 09 string`);
}
if (data.keys["home.training.emar.deadline_prominent"]?.pt !== "Candidate-se até 30 de agosto de 2026") {
  fail(`home.training.emar.deadline_prominent PT does not match the approved Project 09 string`);
}

// --- r4 delta spot checks (EMAR / Kre+ opportunity records) ---
const r4Keys = [
  "home.training.emar.status",
  "home.training.emar.provider",
  "home.training.emar.fact_label.applications",
  "home.training.emar.fact_label.education",
  "home.training.emar.fact_label.places",
  "home.training.emar.fact_label.registration_fee",
  "home.training.emar.fact_label.tuition",
  "home.training.emar.fact_label.evaluation",
  "home.training.emar.fact_label.results",
  "home.training.emar.fact_value.applications",
  "home.training.emar.fact_value.registration_fee",
  "home.training.emar.fact_value.tuition",
  "home.training.emar.fact_value.evaluation",
  "home.training.emar.fact_value.results",
  "home.training.emar.documents_heading",
  "home.training.emar.document.education_certificate",
  "home.training.emar.document.cni",
  "home.training.emar.good_to_know",
  "home.training.emar.action",
  "home.training.emar.checked",
  "home.training.record.emar-motorista-n3.title",
  "home.training.record.emar-motorista-n3.body",
  "home.training.record.emar-motorista-n3.fact_value.education",
  "home.training.record.emar-assistente-eletrotecnico-naval-n4.title",
  "home.training.record.emar-assistente-eletrotecnico-naval-n4.body",
  "home.training.record.emar-assistente-eletrotecnico-naval-n4.fact_value.education",
];
for (const k of r4Keys) {
  if (!data.keys[k]) fail(`r4 key missing from locale data: ${k}`);
}
if (data.keys["home.training.emar.fact_value.applications"]?.pt !== "até 30 de agosto de 2026") {
  fail(`home.training.emar.fact_value.applications PT does not match the approved 2026-08-30 deadline`);
}

// --- r3 delta spot checks ---
const r3Keys = [
  "ui.cv_delivery",
  "ui.delivery_hours",
  // Migrated to the canonical training.record.* namespace by the r9
  // RENAME_KEYS package (Project 09 atomic namespace migration). The r3 delta
  // still owns these two rows; only the key name moved, the approved EN/PT
  // values are unchanged and are asserted byte-for-byte by build-locale-data.mjs.
  "training.record.openlearn.card_action",
  "training.record.iefp-pepe.card_action",
  "home.help.record.cruz-vermelha.card_action",
  "home.help.record.biosfera.card_action",
  "home.help.record.no-bai.card_action",
  "home.help.record.espaco-jovem.card_action",
  "standalone.mindelo_cultural.meta.title",
  "standalone.mindelo_cultural.meta.description",
  "standalone.mindelo_cultural.social.title",
  "standalone.mindelo_cultural.social.description",
  "standalone.green_line.meta.title",
  "standalone.green_line.meta.description",
  "standalone.green_line.social.title",
  "standalone.green_line.social.description",
  "standalone.green_line.image_alt",
  "mindelo.map.marker.orientation_accessible_name",
  "mindelo.map.marker.directory_accessible_name",
  "mindelo.map.marker.orientation_default_name",
  "mindelo.map.marker.directory_default_name",
];
for (const k of r3Keys) {
  if (!data.keys[k]) fail(`r3 key missing from locale data: ${k}`);
}
const orientationName = data.keys["mindelo.map.marker.orientation_default_name"];
if (orientationName && orientationName.pt !== "Ponto de referência para orientação") {
  fail(`mindelo.map.marker.orientation_default_name PT does not match approved r3 refinement`);
}
const mcDesc = data.keys["standalone.mindelo_cultural.meta.description"];
if (
  mcDesc &&
  mcDesc.pt !==
    "Mindelo Cultural é um recurso gerido de forma independente para descobrir experiências culturais locais, atividades e o que fazer em Mindelo e São Vicente."
) {
  fail(`standalone.mindelo_cultural.meta.description PT does not match approved r3 refinement`);
}
for (const templKey of ["mindelo.map.marker.orientation_accessible_name", "mindelo.map.marker.directory_accessible_name"]) {
  const row = data.keys[templKey];
  if (row && !row.pt.includes("{name}")) fail(`${templKey}: PT value does not preserve the {name} placeholder`);
}

// --- No missing mandatory PT ---
for (const row of required) {
  if (!row.pt) fail(`REQUIRED_FOR_PT_LAUNCH key "${row.key}" has no PT value`);
}

// --- Duplicate keys ---
const seen = new Set();
for (const row of keys) {
  if (seen.has(row.key)) fail(`duplicate key: ${row.key}`);
  seen.add(row.key);
}

// --- Retired keys must not be reintroduced ---
for (const retired of Object.keys(RETIRED_KEY_REMAP)) {
  if (retired in data.keys) fail(`retired key reintroduced: ${retired}`);
}
// --- Remap targets must exist ---
for (const target of Object.values(RETIRED_KEY_REMAP)) {
  if (!(target in data.keys)) fail(`remap target missing from locale data: ${target}`);
}

// --- r2 delta spot checks ---
const body2 = data.keys["mindelo.sources.body_2"];
if (!body2) {
  fail(`mindelo.sources.body_2 missing`);
} else {
  if (body2.en !== "A PRASA is available in English and Portuguese. Portuguese content is published after human review.") {
    fail(`mindelo.sources.body_2 EN text does not match expected r2 delta`);
  }
  if (body2.pt !== "A PRASA está disponível em inglês e português. O conteúdo em português é publicado após revisão humana.") {
    fail(`mindelo.sources.body_2 PT text does not match expected r2 delta`);
  }
}
const uiCurrent = data.keys["ui.current"];
if (!uiCurrent) {
  fail(`ui.current missing`);
} else if (uiCurrent.pt !== "Atual") {
  fail(`ui.current PT value is "${uiCurrent.pt}", expected "Atual"`);
}

// --- A PRASA brand protection (spot scan across all EN/PT values) ---
// Flags only the exact all-caps brand substitution "A PRAÇA"; ordinary
// lowercase "praça" (Portuguese for "square") is legitimate vocabulary.
for (const row of keys) {
  for (const text of [row.en, row.pt]) {
    if (text && text.includes("A PRAÇA")) {
      fail(`brand violation "A PRAÇA" found in key "${row.key}"`);
    }
  }
}

// --- Optional: validate generated HTML directories passed via --html ---
const htmlDirs = [];
for (let i = 0; i < process.argv.length; i++) {
  if (process.argv[i] === "--html" && process.argv[i + 1]) htmlDirs.push(process.argv[i + 1]);
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = path.join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (entry === "index.html") out.push(p);
  }
  return out;
}

for (const dir of htmlDirs) {
  const abs = path.join(ROOT, dir);
  let files;
  try {
    files = walk(abs);
  } catch {
    fail(`--html directory does not exist: ${dir}`);
    continue;
  }
  for (const file of files) {
    const html = readFileSync(file, "utf8");
    const rel = path.relative(ROOT, file);
    const isPt = /\/pt\//.test(rel) || rel.startsWith("pt/") || rel.startsWith("pt" + path.sep);
    const langMatch = html.match(/<html[^>]*\blang="([^"]+)"/);
    if (!langMatch) {
      fail(`${rel}: no lang attribute on <html>`);
    } else if (isPt && langMatch[1] !== "pt") {
      fail(`${rel}: expected lang="pt", got lang="${langMatch[1]}"`);
    } else if (!isPt && langMatch[1] !== "en") {
      fail(`${rel}: expected lang="en", got lang="${langMatch[1]}"`);
    }

    const canonicalMatch = html.match(/<link rel="canonical" href="([^"]+)"/);
    if (isPt && canonicalMatch && !/\/pt\//.test(canonicalMatch[1]) && canonicalMatch[1] !== "https://aprasa.org/pt/") {
      fail(`${rel}: PT page canonical does not point at a /pt/ URL: ${canonicalMatch[1]}`);
    }

    const hreflangEn = html.match(/hreflang="en" href="([^"]+)"/);
    const hreflangPt = html.match(/hreflang="pt" href="([^"]+)"/);
    const hreflangDefault = html.match(/hreflang="x-default" href="([^"]+)"/);
    if (!hreflangEn || !hreflangPt || !hreflangDefault) {
      fail(`${rel}: missing reciprocal hreflang (en/pt/x-default) tags`);
    } else if (/\/pt\//.test(hreflangDefault[1])) {
      fail(`${rel}: x-default hreflang points at a PT URL`);
    }

    if (isPt) {
      const bodyMatch = html.match(/<body[\s\S]*<\/body>/);
      // no-op placeholder for future deep-scan hook; presence of PT body already
      // implied by generation path succeeding (locale.mjs throws on missing PT).
    }
  }
}

if (warnings.length) {
  console.warn(`[validate-locale-contract] ${warnings.length} warning(s):`);
  for (const w of warnings) console.warn(`  - ${w}`);
}

// --- generated audit metadata must describe the artifact it is attached to ---
//
// counts used to be re-summed by hand, package by package, inside
// build-locale-data.mjs. It silently never gained a term for r13, r14 or r15,
// so the artifact shipped 977 keys while reporting 872 — a 105-key discrepancy
// in its own audit metadata, which no check could see because nothing compared
// the two. The counts are derived from the assembled key map now; this block is
// what keeps them honest, so the hand-summed failure mode cannot come back in
// another form.
{
  const actual = {
    total_rows: Object.keys(data.keys).length,
    required_for_pt_launch: 0,
    intentionally_unchanged: 0,
    approved_rows_total: 0,
  };
  for (const row of Object.values(data.keys)) {
    if (row.scope_status === "REQUIRED_FOR_PT_LAUNCH") actual.required_for_pt_launch += 1;
    else if (row.scope_status === "INTENTIONALLY_UNCHANGED") actual.intentionally_unchanged += 1;
    else fail(`generated key "${row.key}" has an unrecognized scope_status: ${JSON.stringify(row.scope_status)}`);
    if (row.translation_status === "APPROVED") actual.approved_rows_total += 1;
  }

  const reported = data.counts || {};
  for (const field of ["total_rows", "required_for_pt_launch", "intentionally_unchanged", "approved_rows_total"]) {
    if (reported[field] !== actual[field]) {
      fail(`generated counts.${field} is ${reported[field]}, but the artifact actually contains ${actual[field]} — generated audit metadata must describe the artifact it ships with`);
    }
  }
  if (actual.required_for_pt_launch + actual.intentionally_unchanged !== actual.total_rows) {
    fail(`generated keys do not partition into the two scope states: ${actual.required_for_pt_launch} + ${actual.intentionally_unchanged} !== ${actual.total_rows}`);
  }

  // Provenance has to be real: a generated_from entry naming a file that does
  // not exist is the same class of defect as a wrong count (this caught
  // "pt-overlay-r9-migration.source.json", which was never the migration
  // package's name — it is r10).
  const generatedFrom = data.provenance?.generated_from ?? [];
  if (!generatedFrom.length) fail("generated provenance.generated_from is empty");
  for (const file of generatedFrom) {
    if (!existsSync(path.join(ROOT, file))) {
      fail(`generated provenance.generated_from names a file that does not exist: ${file}`);
    }
  }

  // Every additive package on disk must be declared AND actually merged. This
  // is the specific regression guard: a future additive package listed in
  // generated_from but missing from the artifact (and therefore from the
  // counts) fails here rather than shipping as an inert declaration. Discovered
  // by revision_class rather than by a hardcoded list, so a package nobody
  // remembers to add here is still covered.
  //
  // Deliberately additive-only: override (r6, r9, r11, r12) and rename (r10)
  // packages restate or move keys that other packages own, so "its rows must
  // appear verbatim in the artifact" is not their contract.
  for (const fileName of readdirSync(path.join(ROOT, "data", "locales"))) {
    if (!/^pt-overlay-.*\.source\.json$/.test(fileName)) continue;
    const source = JSON.parse(readFileSync(path.join(ROOT, "data", "locales", fileName), "utf8"));
    if (!String(source.revision_class || "").startsWith("ADDITIVE")) continue;

    const relative = `data/locales/${fileName}`;
    if (!generatedFrom.includes(relative)) {
      fail(`additive package ${relative} is merged into the build but is not declared in provenance.generated_from`);
    }
    for (const row of source.rows ?? []) {
      const generated = data.keys[row.key];
      if (!generated) {
        fail(`additive package ${relative} declares key "${row.key}" which is absent from the generated artifact — it is therefore uncounted`);
      } else if (!eventRowMatchesGenerated(generated, row, { checkRevision: false })) {
        fail(`additive package ${relative} key "${row.key}" does not match the generated artifact`);
      }
    }
  }
}

if (errors.length) {
  console.error(`[validate-locale-contract] FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `[validate-locale-contract] OK — ${keys.length} keys (${required.length} required, ${unchanged.length} intentionally unchanged), ${htmlDirs.length} HTML dir(s) checked.`
);
