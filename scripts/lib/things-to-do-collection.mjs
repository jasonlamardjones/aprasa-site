// Single source of truth for Things-to-Do COLLECTION MEMBERSHIP: which
// canonical records belong on the dedicated collection hub, and which subset
// of those the Home preview shows.
//
// This exists for the same anti-drift reason as scripts/lib/things-to-do-keys.mjs
// and scripts/lib/things-to-do-currentness.mjs: the generator that renders the
// surfaces and the validators that police them must resolve membership from
// one definition, never from two copies that can diverge.
//
// It adds NO currentness rule of its own. Eligibility is exactly
// isPubliclyCurrent() from the parity-gated universal resolver
// (./things-to-do-universal-resolver.mjs) — CURRENT and REVIEW_DUE are both
// eligible, only EXPIRED is not — so the hub and Home consume the same
// canonical currentness state the generated Things-to-Do presentation consumes.
// That resolver fails hard if the universal and incumbent states ever
// disagree, so temporal eligibility cannot drift silently. It grants nothing
// beyond temporal eligibility: publication state and the curated Home
// selection below remain separate, independent gates.
//
// --- Ordering -------------------------------------------------------------
//
// Hub order is the canonical record order of data/things-to-do-events.json,
// filtered to the eligible records. That is the incumbent deterministic
// ordering: Home's generated marker slots already sit in canonical record
// order, so the hub keeps it.
//
// It is deliberately NOT ordered by popularity, SEO demand, provider status,
// commercial relationship, payment or sponsorship, and nothing here may make
// it so.
//
// --- Home preview membership ----------------------------------------------
//
// Home membership is a GOVERNED CURATED SUBSET (HOME_PREVIEW_IDS below), not a
// count. It used to be "the first three eligible records in canonical order",
// which is a rule that decides for itself which records appear the moment the
// corpus changes. Project 03's EXPAND_HOME_PREVIEW ruling of 17 September 2026
// is not expressible that way: it approved five specific records, and the
// eligible record sitting fourth in canonical order is deliberately NOT one of
// them. Raising a limit from 3 to 5 would have surfaced it.
//
// So the selection is stated, not derived. This is the only editorial ranking
// input in the module, it is an explicit approved list and nothing more, and
// it must never grow into a scoring or popularity rule.

import { isPubliclyCurrent } from './things-to-do-universal-resolver.mjs';

// --- Hub publication state -------------------------------------------------
//
// TEMPORARILY UNPUBLISHED, on founder approval of 13 September 2026.
//
// The standalone collection hubs (/things-to-do/ and /pt/things-to-do/) are
// dormant, not removed. Home stays the public Things-to-Do surface — its
// preview, its cards, its links — and every individual detail page stays
// public at its unchanged canonical URL. What is withdrawn is the standalone
// collection page at each locale root.
//
// The reason is product sequencing, not a fault in the collection machinery:
// a dedicated collection page should become public when that area is
// sufficiently developed and the operating/automation/QA system is stable,
// and this one went public ahead of that.
//
// Everything the hub needs is deliberately left intact and exercised against
// this flag flipped inside a sandbox: membership selection, canonical
// ordering, the renderer, the locale keys, the canonical/hreflang helpers
// below. See enableHub() in scripts/test-things-to-do-hub.mjs.
//
// REACTIVATION IS NOT FLAG-ONLY. Flipping this to `true` and running
// scripts/build-all.mjs restores three of the five things that were withdrawn:
//
//   * both hub surfaces;
//   * their sitemap entries;
//   * the breadcrumb on GENERATED detail pages.
//
// Two more are hand-authored and no generator owns them, so they must be
// restored by hand:
//
//   * the Home call to action in index.html (PT follows via
//     scripts/build-static-pages.mjs);
//   * the breadcrumb on things-to-do/water-adventure-activities-mindelo/ and
//     things-to-do/street-art-mindelo/, each of which carries a note saying so.
//
// enableHub() performs all of them, so if republication ever grows another step
// the negative-coverage cases stop getting a valid published baseline and fail
// — which is the alarm we want, rather than discovering it at reactivation.
//
// KNOWN GAP while dormant, deliberately left open here: the post-publication
// live QA no longer exercises the two withdrawn routes (they leave the sitemap,
// so they leave scripts/qa/lib/qa-targets.mjs's derived target set), which
// means no live pass would notice a stale CDN still serving them. Closing it
// needs a NEGATIVE live target — a route required to be absent — and that is a
// new finding code in the governed QA contract (scripts/qa/lib/qa-contract.mjs),
// not a publication change, so it belongs to the QA tranche rather than to this
// one. Absence itself is proven in the repository: the files are deleted, the
// routes are out of the sitemap, and no shipped page links to them.
//
// Reactivation is its own founder-approved tranche, not a side effect of some
// later change.
export const THINGS_TO_DO_HUB_PUBLIC = false;

/**
 * The approved Home preview, in approved order.
 *
 * Project 03, EXPAND_HOME_PREVIEW, 17 September 2026: Home shows exactly these
 * five records -- the three already visible, in their existing positions, plus
 * the two evergreen recurring-venue gateways appended after them.
 *
 * Membership here is NECESSARY, NOT SUFFICIENT. A listed record still has to be
 * publicly current to appear: homePreviewRecords() resolves this list against
 * collectionRecords(), so a selected record that expires or is withdrawn drops
 * off Home exactly as it does today. Selecting an id can add a record to the
 * preview; it can never keep a stale one alive.
 *
 * The order is the approved order and is what the hub validator compares the
 * rendered Home against. It currently coincides with canonical record order,
 * but this list is the authority, not that coincidence.
 *
 * Project 03, URDI 2026 (23 November 2026): one explicit sixth id is appended
 * after the five above, which keep their ids and order unchanged. It is an
 * exact, time-bounded curated selection, not a rule: the record leaves current
 * Home discovery on its own through the normal currentness gate (from
 * 2026-11-30, absent a verified extension), and appending the id publishes
 * nothing -- the record must still exist, be published and be publicly current.
 */
// Project03,11 December2026: append the approved Le Metalo recurring gateway;
// preserve every incumbent id/order and its independent publication/currentness gate.
export const HOME_PREVIEW_IDS = Object.freeze([
  'cartinha-dholanda-mindelo-2026',
  'sinergia-da-materia',
  'voyage-obi-margo-kafe-djan-djan-2026',
  'taverna-live-music',
  'nautilus-live-music',
  'urdi-2026-mindelo',
  'le-metalo-live-music',
]);

/**
 * Selected ids approved AHEAD of their record's publication.
 *
 * The URDI id is selected here, in the same reviewed change as the guarded-writer
 * contract, because the guarded writer may not edit this module while publishing
 * (the real write requires a clean tree at remote main, and its changed-file
 * scope is the event's data and generated pages only). The record is added later
 * by that writer. Until then the id matches no record, which unknownHomePreviewIds()
 * would otherwise report as a typo and fail the hub validator on main.
 *
 * This is an exact id list, not a pattern, and it only tolerates "no record
 * yet": once any record carries the id the normal selection rules apply to it
 * unchanged, and every other unmatched id is still reported.
 */
export const HOME_PREVIEW_PENDING_PUBLICATION_IDS = Object.freeze(['urdi-2026-mindelo']);

/**
 * Number of records the approved Home preview shows.
 *
 * Derived from the governed list so the two can never disagree. It remains the
 * upper bound consumers assert against; it is no longer the thing that DECIDES
 * membership.
 */
export const HOME_PREVIEW_LIMIT = HOME_PREVIEW_IDS.length;

/** Route of the collection hub, relative to a locale root. */
export const HUB_ROUTE = 'things-to-do/';

/**
 * Canonical dated-event records eligible for the collection, in canonical order.
 *
 * Eligibility requires BOTH axes: the record is publicly published (the
 * isPubliclyPublishable() whitelist) AND publicly current. A withdrawn or draft
 * record is never a member, however current its dates read; its canonical
 * record and detail pages are unaffected (only membership is decided here).
 */
export function collectionRecords(records, asOf) {
  // Currentness is evaluated FIRST and for every record: the parity-gated resolver
  // rejects malformed dates by throwing, and a withdrawn or draft record must
  // not be able to hide a malformed date from generation by short-circuiting.
  return (records ?? []).filter((record) => isPubliclyCurrent(record, asOf) && isPubliclyPublishable(record));
}

/**
 * True only for a record whose publication state permits public display.
 *
 * currentness and publication state are DIFFERENT AXES, and isPubliclyCurrent()
 * resolves only the first. It treats publication_state "expired" as expired and
 * says nothing about the other two canonical states, so a "withdrawn" or
 * "draft" record reads as perfectly current -- which is correct for what that
 * resolver means, and wrong as a publication decision. Independent review
 * (Codex, PR #106) found that gap for Home; a later review (PR #143) found it
 * for collection membership, so collectionRecords() applies this whitelist too.
 *
 * This is a WHITELIST, not a list of excluded states, so it fails closed: a
 * publication_state added later is not publishable until someone decides it is,
 * rather than becoming publicly visible by default.
 */
export function isPubliclyPublishable(record) {
  return record?.publication_state === 'published';
}

/**
 * The approved Home preview: the governed HOME_PREVIEW_IDS selection, in
 * approved order, restricted to the records that may actually be shown.
 *
 * Membership requires BOTH conditions, and selection satisfies neither on its
 * own:
 *   1. the id is in HOME_PREVIEW_IDS;
 *   2. the record is publicly publishable AND publicly current.
 *
 * Both halves are collectionRecords() itself -- the same eligibility every
 * other Things-to-Do surface consumes -- so this adds no rule of its own and
 * cannot bypass one. The publishable filter below is kept as an explicit,
 * redundant statement of the publication half.
 */
export function homePreviewRecords(records, asOf) {
  const eligible = new Map(
    collectionRecords(records, asOf)
      .filter((record) => isPubliclyPublishable(record))
      .map((record) => [record.id, record]),
  );
  return HOME_PREVIEW_IDS.map((id) => eligible.get(id)).filter((record) => record !== undefined);
}

/**
 * Selected ids that no canonical record carries at all.
 *
 * A governed list of ids has one failure mode the old count-based rule did not:
 * a typo, or an id left behind when a record is renamed or removed, silently
 * selects nothing and Home quietly shrinks. That is invisible in the output --
 * a missing card looks exactly like an expired one -- so it is reported instead
 * of inferred. Deliberately distinct from "selected but not currently
 * eligible", which is normal, expected and must stay silent.
 */
export function unknownHomePreviewIds(records) {
  const known = new Set((records ?? []).map((record) => record.id));
  return HOME_PREVIEW_IDS.filter((id) => !known.has(id) && !HOME_PREVIEW_PENDING_PUBLICATION_IDS.includes(id));
}

/** Ids of the approved Home preview records. */
export function homePreviewIds(records, asOf) {
  return new Set(homePreviewRecords(records, asOf).map((record) => record.id));
}

/** Repository-relative output path of the hub for a locale. */
export function hubOutputPath(locale) {
  return locale === 'pt' ? `pt/${HUB_ROUTE}index.html` : `${HUB_ROUTE}index.html`;
}

/** Absolute public URL of the hub for a locale. */
export function hubCanonical(locale) {
  return locale === 'pt' ? `https://aprasa.org/pt/${HUB_ROUTE}` : `https://aprasa.org/${HUB_ROUTE}`;
}
