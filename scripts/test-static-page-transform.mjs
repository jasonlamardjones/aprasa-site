// Focused contract checks for whitespace, entities, and governed transit copy.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { loadLocaleData } from './lib/locale.mjs';
import { localizeStaticHtml } from './lib/static-page-transform.mjs';

const { keys } = loadLocaleData();
const link = keys['mindelo.transit.transcor.link_1'];
const body = keys['mindelo.transit.transcor.body_3'];
const protectedIdentity = 'A PRASA';
const encodeFixture = (s) => s.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');
const pt = (html) => localizeStaticHtml(html, 'pt').html;

test('the exact decoded match keeps the established translation', () => {
  assert.equal(pt(`<a>${encodeFixture(link.en)}</a>`), `<a>${link.pt}</a>`);
});

test('named entity: keep leading and trailing raw indentation, but no raw English suffix', () => {
  assert.equal(pt(`<a>\n\t ${encodeFixture(link.en)} \t\r\n</a>`), `<a>\n\t ${link.pt} \t\r\n</a>`);
});

test('numeric entity: preserve governed colon and raw whitespace once', () => {
  assert.equal(pt(`<p> \n ${encodeFixture(body.en)} \t</p>`), `<p> \n ${body.pt} \t</p>`);
});

test('recursive dash and colon affixes are unchanged with an entity in the match', () => {
  assert.equal(pt(`<p> \t&mdash; ${encodeFixture(link.en)}: \r\n</p>`), `<p> \t— ${link.pt}: \r\n</p>`);
});

test('EN output, link destinations, and technical accessibility attributes survive tokenization', () => {
  const open = '<a href="/fixture?x=1&amp;y=2" aria-labelledby="transit-label">';
  const html = `${open} ${encodeFixture(link.en)} </a>`;
  assert.equal(localizeStaticHtml(html, 'en').html, html);
  assert.equal(pt(html), `${open} ${link.pt} </a>`);
});

test('protected identity and generated event/training regions remain unchanged', () => {
  assert.equal(pt(`<p> ${protectedIdentity} </p>`), `<p> ${protectedIdentity} </p>`);
  for (const owner of ['EVENT', 'TRAINING']) {
    const region = `<!-- BEGIN GENERATED ${owner}: fixture --><p> ${encodeFixture(link.en)} </p><!-- END GENERATED ${owner}: fixture -->`;
    assert.equal(pt(region), region);
  }
});

test('actual EN transit markup renders the two exact approved Portuguese values', () => {
  const html = fs.readFileSync(new URL('../mindelo-essentials/index.html', import.meta.url), 'utf8');
  const transit = html.match(/<section[^>]*\bid="transit"[\s\S]*?<\/section>/);
  assert.ok(transit, 'expected the actual transit section');
  const localized = pt(transit[0]);
  assert.ok(localized.includes(`>${link.pt} <span`), 'expected the approved link text exactly before the arrow');
  assert.ok(localized.includes(`<p>${body.pt} <a `), 'expected the approved paragraph segment exactly before the link');
  assert.doesNotMatch(localized, /linhaline|operador:ator:/);
});
