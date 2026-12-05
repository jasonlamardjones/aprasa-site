#!/usr/bin/env node
// Regression guard for pt/index.html content that the generic
// locale-contract validator can't see because it lives inside regions the
// static-page localizer deliberately treats as opaque: the generated
// Things-to-Do event regions (generate-things-to-do.mjs's territory, only
// passed through unchanged by the static-page localizer) and the
// Organization JSON-LD block (<script> content is never run through the
// text localizer, since it must never attempt to parse/rewrite arbitrary
// JavaScript). Both categories previously let English content survive on
// pt/index.html while every page-level check (lang="pt", hreflang, etc.)
// still passed. This validator inspects the actual generated content, not
// just page-level metadata.
//
// For every current Things-to-Do record, it independently re-derives the
// expected PT presentation strings via the same governed locale keys the
// generator itself uses (scripts/lib/things-to-do-keys.mjs — shared, not
// duplicated, specifically to avoid the two derivations drifting apart),
// then requires each one to be present in that record's
// <!-- BEGIN/END GENERATED EVENT: <id> --> region of pt/index.html, and
// requires the corresponding EN value to be ABSENT wherever EN and PT
// differ (a preserved-identity field like an official event title is
// expected to be identical in both and is not checked for absence).

import { isMinimal, loadUpcomingInputs, selectUpcoming, renderUpcoming, BEGIN, END } from './lib/things-to-do-upcoming.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { t } from './lib/locale.mjs';
import { bodyParagraphs, factKeyBase } from './lib/things-to-do-keys.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const events = JSON.parse(fs.readFileSync(path.join(root, 'data', 'things-to-do-events.json'), 'utf8')).records;
const homeHtml = fs.readFileSync(path.join(root, 'pt', 'index.html'), 'utf8');

const errors = [];

// Matches scripts/generate-things-to-do.mjs's escapeHtml() exactly: the
// generator always HTML-escapes governed presentation strings before
// emitting them into the Home region, so comparisons against that raw HTML
// must use the same escaped form rather than the raw governed string. New
// lines below follow this file's established LF-for-new-lines precedent
// (see the good_to_know block further down) rather than its CRLF outlier.
function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function extractRegion(recordId) {
  const begin = `<!-- BEGIN GENERATED EVENT: ${recordId} -->`;
  const end = `<!-- END GENERATED EVENT: ${recordId} -->`;
  const start = homeHtml.indexOf(begin);
  const stop = homeHtml.indexOf(end);
  if (start === -1 || stop === -1 || stop < start) return null;
  return homeHtml.slice(start + begin.length, stop);
}

function checkPair(recordId, field, region, enValue, ptValue) {
  if (!ptValue) {
    errors.push(`${recordId}: expected PT value for "${field}" is empty — cannot validate`);
    return;
  }
  if (!region.includes(escapeHtml(ptValue))) {
    errors.push(`${recordId}: PT Home region missing expected PT "${field}": "${ptValue}"`);
  }
  // Skip the absence check when the EN string is itself a substring of the
  // correct PT string (e.g. EN "Artist" vs PT "Artista") — that's a false
  // positive, not a regression.
  if (enValue && enValue !== ptValue && !ptValue.includes(enValue) && region.includes(escapeHtml(enValue))) {
    errors.push(`${recordId}: PT Home region still contains English "${field}": "${enValue}" (expected PT: "${ptValue}")`);
  }
}

// Chrome strings present on every card regardless of record content (same
// governed keys the generator uses). "Good to know" is checked separately
// below, only for records that actually have a good_to_know section.
const chromeChecks = [
  ['Details heading', t('things.shared.details_heading', 'en'), t('things.shared.details_heading', 'pt')],
  ['View page', t('ui.view_page', 'en'), t('ui.view_page', 'pt')],
];

let checkedRecords = 0;
for (const record of events) {
  if (isMinimal(record)) continue; // Shared fixed-template secondary region validated below.
  const region = extractRegion(record.id);
  if (!region) {
    // Expired/unpublished records are legitimately absent from Home —
    // that's covered by the existing currentness validator, not this one.
    continue;
  }
  checkedRecords += 1;

  checkPair(record.id, 'title', region, t(`event.${record.id}.title`, 'en'), t(`event.${record.id}.title`, 'pt'));
  checkPair(record.id, 'display.status (date)', region, t(`event.${record.id}.display.status`, 'en'), t(`event.${record.id}.display.status`, 'pt'));
  checkPair(record.id, 'display.meta', region, t(`event.${record.id}.display.meta`, 'en'), t(`event.${record.id}.display.meta`, 'pt'));
  checkPair(record.id, 'display.checked (currentness)', region, t(`event.${record.id}.display.checked`, 'en'), t(`event.${record.id}.display.checked`, 'pt'));
  // The detail body is rendered as one <p> per governed paragraph, so it is
  // checked one paragraph at a time via the same shared bodyParagraphs() rule
  // the generator renders with — looking for the whole multi-paragraph string
  // contiguously would fail on markup the generator is correct to emit. A
  // single-paragraph body yields exactly one check with the identical label
  // and expectation this had before paragraph support existed.
  {
    const enBody = bodyParagraphs(t(`event.${record.id}.detail.body`, 'en'));
    const ptBody = bodyParagraphs(t(`event.${record.id}.detail.body`, 'pt'));
    if (enBody.length !== ptBody.length) {
      errors.push(`${record.id}: governed EN detail body has ${enBody.length} paragraph(s) but PT has ${ptBody.length} — approved paragraph structure must match across locales`);
    }
    ptBody.forEach((paragraph, index) => {
      const field = ptBody.length === 1 ? 'detail.body' : `detail.body paragraph ${index + 1}`;
      checkPair(record.id, field, region, enBody[index], paragraph);
    });
  }
  checkPair(record.id, 'detail.checked', region, t(`event.${record.id}.detail.checked`, 'en'), t(`event.${record.id}.detail.checked`, 'pt'));

  if (record.card_action) {
    checkPair(record.id, 'card_action label', region, t(`event.${record.id}.card_action.label`, 'en'), t(`event.${record.id}.card_action.label`, 'pt'));
  }
  if (record.detail?.action_label) {
    checkPair(record.id, 'detail.action_label', region, t(`event.${record.id}.detail.action_label`, 'en'), t(`event.${record.id}.detail.action_label`, 'pt'));
  }
  if (record.detail?.good_to_know) {
    // Same treatment as the detail body directly above, for the same reason:
    // the generator renders a governed "Good to know" block as one <p> per
    // approved paragraph, so a multi-paragraph value is never present in the
    // markup contiguously. Checking it one paragraph at a time through the
    // shared bodyParagraphs() rule is what keeps this validator's derivation
    // and the generator's rendering from drifting apart. A single-paragraph
    // value yields exactly one check with the identical label and expectation
    // this had before.
    //
    // These lines are LF-terminated while the rest of this file is CRLF: it is
    // the only CRLF file in the repository, and `git diff --check` rejects a CR
    // at end of line, so new lines here follow the repository convention rather
    // than the outlier. Normalizing the whole file instead would bury a 17-line
    // change in a 380-line diff.
    const enGood = bodyParagraphs(t(`event.${record.id}.detail.good_to_know`, 'en'));
    const ptGood = bodyParagraphs(t(`event.${record.id}.detail.good_to_know`, 'pt'));
    if (enGood.length !== ptGood.length) {
      errors.push(`${record.id}: governed EN good_to_know has ${enGood.length} paragraph(s) but PT has ${ptGood.length} — approved paragraph structure must match across locales`);
    }
    ptGood.forEach((paragraph, index) => {
      const field = ptGood.length === 1 ? 'detail.good_to_know' : `detail.good_to_know paragraph ${index + 1}`;
      checkPair(record.id, field, region, enGood[index], paragraph);
    });
    checkPair(record.id, 'Good to know heading', region, t('ui.good_to_know', 'en'), t('ui.good_to_know', 'pt'));
  }

  for (const fact of record.detail?.facts || []) {
    const base = factKeyBase(record.id, fact);
    checkPair(record.id, `fact.${base}.label`, region, t(`event.${record.id}.detail.fact.${base}.label`, 'en'), t(`event.${record.id}.detail.fact.${base}.label`, 'pt'));
    if (!fact.value_html) {
      checkPair(record.id, `fact.${base}.value_display`, region, t(`event.${record.id}.detail.fact.${base}.value_display`, 'en'), t(`event.${record.id}.detail.fact.${base}.value_display`, 'pt'));
    }
  }

  for (const [field, enValue, ptValue] of chromeChecks) {
    checkPair(record.id, field, region, enValue, ptValue);
  }
}

// The secondary region owns its own shared fixed-template EN/PT contract.
{
  const inputs=loadUpcomingInputs(root);
  const asOf=JSON.parse(fs.readFileSync(path.join(root,'data/things-to-do-currentness.json'),'utf8')).as_of;
  const expected=renderUpcoming(selectUpcoming(events,inputs.clearances,asOf),'pt',t,inputs.template);
  const start=homeHtml.indexOf(BEGIN),stop=homeHtml.indexOf(END);
  if (start===-1 || stop<start || homeHtml.slice(start+BEGIN.length,stop)!==(expected?'\n'+expected+'\n':'')) errors.push('PT Upcoming Events region differs from cleared canonical selection and approved locale output');
}

if (checkedRecords === 0) {
  errors.push('no current generated event regions found in pt/index.html — nothing was validated (is pt/index.html generated?)');
}

// --- Organization JSON-LD structured data ---
// Regression guard for the defect where pt/index.html's Organization
// schema description was carried over from EN unchanged: static-page
// localization deliberately treats <script> content as opaque raw text
// (it must never attempt to parse/rewrite arbitrary JavaScript), so the
// governed presentation text inside this one known JSON-LD payload needs
// its own explicit check rather than relying on the generic text
// localizer or a loose substring grep.
{
  const enHome = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const jsonLdMatch = homeHtml.match(/<script type="application\/ld\+json">\r?\n([\s\S]*?)\r?\n<\/script>/);
  const enJsonLdMatch = enHome.match(/<script type="application\/ld\+json">\r?\n([\s\S]*?)\r?\n<\/script>/);
  if (!jsonLdMatch) {
    errors.push('pt/index.html: Organization JSON-LD block not found');
  } else {
    let schema;
    try {
      schema = JSON.parse(jsonLdMatch[1]);
    } catch (e) {
      errors.push(`pt/index.html: Organization JSON-LD does not parse as valid JSON: ${e.message}`);
    }
    if (schema) {
      const expectedPt = t('home.structured_data.organization_description', 'pt');
      const expectedEn = t('home.structured_data.organization_description', 'en');
      if (schema.description !== expectedPt) {
        errors.push(`pt/index.html: Organization JSON-LD description is "${schema.description}", expected governed PT value "${expectedPt}"`);
      }
      if (expectedEn !== expectedPt && schema.description === expectedEn) {
        errors.push(`pt/index.html: Organization JSON-LD description still holds the English value`);
      }
      if (schema.name !== 'A PRASA') {
        errors.push(`pt/index.html: Organization JSON-LD name changed from the protected brand string: "${schema.name}"`);
      }
      if (schema['@context'] !== 'https://schema.org' || schema['@type'] !== 'Organization') {
        errors.push('pt/index.html: Organization JSON-LD @context/@type changed unexpectedly');
      }
      if (enJsonLdMatch) {
        const enSchema = JSON.parse(enJsonLdMatch[1]);
        if (schema.url !== enSchema.url) errors.push(`pt/index.html: Organization JSON-LD url changed from the canonical value ("${enSchema.url}" -> "${schema.url}")`);
        if (schema.logo !== enSchema.logo) errors.push('pt/index.html: Organization JSON-LD logo URL changed');
        if (JSON.stringify(schema.areaServed) !== JSON.stringify(enSchema.areaServed)) {
          errors.push('pt/index.html: Organization JSON-LD areaServed factual records diverged from EN (should be locale-independent)');
        }
      }
    }
  }
}

if (errors.length) {
  console.error(`[validate-pt-home-events] FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`[validate-pt-home-events] OK — ${checkedRecords} generated event region(s) and the Organization JSON-LD block on pt/index.html verified free of English presentation content.`);
