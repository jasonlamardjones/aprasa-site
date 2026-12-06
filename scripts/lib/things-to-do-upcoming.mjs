import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalize } from './ttd-canonical-json.mjs';
import { currentnessState } from './things-to-do-universal-resolver.mjs';
import { CURRENT } from './things-to-do-currentness.mjs';

export const TEMPLATE_REVISION='P09-PT-TTD-MINIMAL-EVENT-LISTING-2026-12-04-r1';
export const HEADING_KEY='home.things.upcoming_events.heading';
export const BEGIN='<!-- BEGIN GENERATED UPCOMING EVENTS -->';
export const END='<!-- END GENERATED UPCOMING EVENTS -->';
// P03-admitted event-specific reporting; P25 still binds the exact source and
// facts. Technical compatibility only: never amend the P09 language package
// or infer an organizer destination from a news article.
const TECHNICAL_SOURCE_ROLES=Object.freeze({'news-agency-report':'event'});
export const isMinimal=r=>r?.presentation_profile==='minimal-event';
export const recordDigest=r=>createHash('sha256').update(canonicalize(r)).digest('hex');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const http=s=>{try {const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false}};
export function minimalProblems(r) {
  if(!isMinimal(r))return [];
  const errors=[];
  for(const k of ['id','title','source_url','source_type','checked_at','media_manifest_title','detail_page'])if(!nonempty(r[k]))errors.push(`minimal-event: missing ${k}`);
  if(r.kind!=='dated-event'||r.category!=='culture')errors.push('minimal-event: dated cultural event required');
  if(!day(r.start_date)||!day(r.end_date)||r.end_date<r.start_date||!day(r.checked_at)||(r.end_precision??'day')!=='day'||r.end_month!=null)errors.push('minimal-event: exact supported day range required');
  if(!nonempty(r.location?.name)||!nonempty(r.location?.locality)||!http(r.source_url))errors.push('minimal-event: verified location and public source required');
  if(r.provider!==undefined&&!nonempty(r.provider))errors.push('minimal-event: omit unknown organizer');
  for(const k of ['summary','display','detail','seo','card_action','start_datetime','end_datetime'])if(r[k]!==undefined)errors.push(`minimal-event: ${k} requires full-record treatment`);
  if(r.media!=null||r.media_policy!=='fallback_allowed')errors.push('minimal-event: shared generic fallback only');
  return errors;
}
export function loadUpcomingInputs(root) {
  const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
  return {clearances:read('internal/things-to-do-upcoming-clearances.json'),template:read('data/locales/minimal-event-template.source.json')};
}
export function verifiedTemplate(source) {
  const body=source?.template;
  if(source?.source_revision!==TEMPLATE_REVISION||source?.template_status!=='approved'||!body||recordDigest(body)!==source.template_sha256)throw Error('MINIMAL_TEMPLATE_INPUT_UNRESOLVED');
  const expected=['mediaLabel','mediaNote'];
  const labels={date:['Date','Data'],dates:['Dates','Datas'],venue:['Venue','Local'],checked:['Checked','Revisto em'],eventSource:['View event information','Ver informações sobre o evento'],organizerSource:['View organizer information','Ver informações da organização']};
  if(Object.keys(body.keys??{}).sort().join()!==expected.sort().join()||Object.values(body.keys).some(k=>!nonempty(k))||body.dateLocales?.en!=='en-GB'||body.dateLocales?.pt!=='pt-PT'||Object.keys(body.labels??{}).sort().join()!==Object.keys(labels).sort().join()||Object.entries(labels).some(([key,[en,pt]])=>body.labels[key]?.en!==en||body.labels[key]?.pt!==pt)||canonicalize(body.sourceTypes)!==canonicalize({event:['official-event-listing'],organizer:['official-organizer-page']}))throw Error('MINIMAL_TEMPLATE_CONTRACT_INVALID');
  return body;
}
export function publicationClearanceValid(r, clearances) {
  if (!Array.isArray(clearances?.entries) || !Array.isArray(clearances?.held_event_ids) || clearances.held_event_ids.includes(r.id)) return false;
  const rows=clearances.entries.filter(c=>c?.event_id===r.id);
  const c=rows[0];
  return rows.length===1&&c.owner==='PROJECT_25'&&c.project25_status==='approved'&&c.qualified_minimal_class===true&&c.geography==='sao-vicente-cv'&&c.record_sha256===recordDigest(r)&&c.source_url===r.source_url&&c.checked_at===r.checked_at;
}
const semanticIdentity=r=>canonicalize([r.title?.normalize('NFKC').trim().toLowerCase(),r.location?.name?.normalize('NFKC').trim().toLowerCase(),r.location?.locality?.normalize('NFKC').trim().toLowerCase(),r.start_date??null,r.end_date??null]);
export function selectUpcoming(records,clearances,asOf) {
  if(!day(asOf)||!Array.isArray(records)||clearances?.version!==1||!Array.isArray(clearances.entries)||!Array.isArray(clearances.held_event_ids))throw Error('UPCOMING_INPUT_INVALID');
  const ids=new Set(),receipts=new Map(),audit=[],eligible=[];
  for(const v of clearances.held_event_ids)if(!nonempty(v))throw Error('UPCOMING_HOLD_INPUT_INVALID');
  for(const c of clearances.entries) {
    if(!c||typeof c!=='object'||!nonempty(c.event_id)||receipts.has(c.event_id))throw Error('UPCOMING_CLEARANCE_AMBIGUOUS');
    receipts.set(c.event_id,c);
  }
  const sources=new Map(),identities=new Map();
  for(const r of records) {
    if(!r||!nonempty(r.id)||ids.has(r.id))throw Error('UPCOMING_CANONICAL_ID_AMBIGUOUS');
    ids.add(r.id);
    if (r.kind==='dated-event'&&nonempty(r.title)&&nonempty(r.location?.name)&&nonempty(r.location?.locality)&&day(r.start_date)&&day(r.end_date)) {const identity=semanticIdentity(r);identities.set(identity,(identities.get(identity)??0)+1);}
    if(r.source_url)sources.set(r.source_url,(sources.get(r.source_url)??0)+1);
  }
  for(const r of records) {
    let reason=null;const c=receipts.get(r.id);
    if(r.kind!=='dated-event'||r.publication_state!=='published')reason='NOT_PUBLISHED_DATED_EVENT';
    else if(clearances.held_event_ids.includes(r.id))reason='OWNER_HOLD';
    else if(!day(r.start_date)||!day(r.end_date)||(r.end_precision??'day')!=='day'||r.end_month!=null)reason='EXACT_DATE_REQUIRED';
    else if(currentnessState(r,asOf)!==CURRENT)reason='NOT_CURRENT';
    else if(!c||c.owner!=='PROJECT_25'||c.project25_status!=='approved'||c.qualified_minimal_class!==true||c.geography!=='sao-vicente-cv')reason='P25_CLEARANCE_REQUIRED';
    else if(c.record_sha256!==recordDigest(r)||c.source_url!==r.source_url||c.checked_at!==r.checked_at)reason='P25_CLEARANCE_STALE_OR_MISMATCHED';
    else if(!nonempty(r.location?.name)||!nonempty(r.location?.locality)||!http(r.source_url))reason='MINIMUM_FACTS_REQUIRED';
    else if(sources.get(r.source_url)>1)reason='DUPLICATE_SOURCE_IDENTITY';
    else if(identities.get(semanticIdentity(r))>1)reason='DUPLICATE_EVENT_IDENTITY';
    else if(minimalProblems(r).length)reason='MINIMAL_RECORD_INVALID';
    if(reason){audit.push({event_id:r.id,included:false,reason});continue;}
    eligible.push(r);
  }
  eligible.sort((a,b)=>a.start_date<b.start_date?-1:a.start_date>b.start_date?1:a.id<b.id?-1:a.id>b.id?1:0);
  const selected=eligible.slice(0,3);
  for(const r of eligible)audit.push({event_id:r.id,included:selected.includes(r),reason:selected.includes(r)?'SELECTED_FOR_SECONDARY_LIST':'THREE_ITEM_LIMIT'});
  return {records:selected,audit};
}
export function formatMinimalDateRange(start,end,locale) {
  if(!['en','pt'].includes(locale)||!day(start)||!day(end)||end<start)throw Error('MINIMAL_DATE_INVALID');
  const format=(d,options)=>new Intl.DateTimeFormat(locale==='pt'?'pt-PT':'en-GB',{...options,timeZone:'Atlantic/Cape_Verde'}).format(new Date(d+'T12:00:00Z'));
  const full=d=>format(d,{dateStyle:'long'});
  if(start===end)return full(start);
  if(start.slice(0,7)===end.slice(0,7))return `${Number(start.slice(8))}–${full(end)}`;
  return `${full(start)}–${full(end)}`;
}
export function fixedMinimalValues(r,locale,t,source) {
  if(!['en','pt'].includes(locale))throw Error('UPCOMING_LOCALE_INVALID');
  const template=verifiedTemplate(source);
  if(!day(r.start_date)||!day(r.end_date)||!day(r.checked_at))throw Error('MINIMAL_DATE_INVALID');
  if(!nonempty(r.location?.name)||!nonempty(r.location?.locality))throw Error('MINIMAL_VERIFIED_LOCALITY_REQUIRED');
  const roles=Object.entries(template.sourceTypes).filter(([,types])=>types.includes(r.source_type)).map(([role])=>role);
  if(typeof r.source_type==='string'&&Object.hasOwn(TECHNICAL_SOURCE_ROLES,r.source_type))roles.push(TECHNICAL_SOURCE_ROLES[r.source_type]);
  if(roles.length!==1)throw Error('MINIMAL_SOURCE_DESTINATION_UNCLASSIFIED');
  // source_type is part of the P25-bound canonical record, not inferred by
  // translating a URL. Reject a contradictory organizer claim for the known
  // event-specific cultural-listing paths; never relabel them as organizers.
  const destination=new URL(r.source_url);
  const culturalEvent=['www.agendacultural.cv','cvcultural.cv'].includes(destination.hostname)&&destination.pathname.startsWith('/eventos/');
  if(culturalEvent&&roles[0]!=='event')throw Error('MINIMAL_SOURCE_DESTINATION_CONFLICT');
  const label=key=>template.labels[key][locale];
  const single=d=>formatMinimalDateRange(d,d,locale);
  return {title:r.title,date:formatMinimalDateRange(r.start_date,r.end_date,locale),venue:r.location.name,locality:r.location.locality,
    checked:`${label('checked')} ${single(r.checked_at)}`,sourceLabel:label(roles[0]==='event'?'eventSource':'organizerSource'),
    dateLabel:label(r.start_date===r.end_date?'date':'dates'),locationLabel:label('venue'),
    mediaLabel:t(template.keys.mediaLabel,locale),mediaNote:t(template.keys.mediaNote,locale)};
}
export function renderUpcoming(selection,locale,t,source) {
  if(!selection.records.length)return '';
  // Preflight both locales before any generator writes either surface.
  const heading={en:t(HEADING_KEY,'en'),pt:t(HEADING_KEY,'pt')};
  for(const r of selection.records)for(const l of ['en','pt'])fixedMinimalValues(r,l,t,source);
  return `<section class="upcoming-events" aria-labelledby="upcoming-events-title">\n<h3 id="upcoming-events-title">${esc(heading[locale])}</h3>\n<ul>\n`+selection.records.map(r=>{
    const v=fixedMinimalValues(r,locale,t,source),prefix=locale==='pt'?'../':'';
    return `<li data-upcoming-event-id="${esc(r.id)}"><div class="upcoming-event-media" aria-hidden="true"><img src="${prefix}assets/brand/A_PRASA_Symbol_v2_Primary_Green.svg" alt="" width="32" height="32"><span>${esc(v.mediaLabel)}</span><small>${esc(v.mediaNote)}</small></div><a href="${esc(r.detail_page)}">${esc(v.title)}</a><dl><dt>${esc(v.dateLabel)}</dt><dd>${esc(v.date)}</dd><dt>${esc(v.locationLabel)}</dt><dd>${esc(v.venue)}<br>${esc(v.locality)}</dd></dl><p>${esc(v.checked)}</p><a href="${esc(r.source_url)}" rel="noopener noreferrer">${esc(v.sourceLabel)}</a></li>`;
  }).join('\n')+'\n</ul>\n</section>';
}
export function replaceUpcoming(html,body) {
  if(html.split(BEGIN).length!==2||html.split(END).length!==2)throw Error('UPCOMING_MARKERS_MISSING_OR_AMBIGUOUS');
  const from=html.indexOf(BEGIN)+BEGIN.length,to=html.indexOf(END);
  if(to<from)throw Error('UPCOMING_MARKERS_REVERSED');
  return html.slice(0,from)+(body?'\n'+body+'\n':'')+html.slice(to);
}

// Shared structural check for the currentness validator and Phase 2B. Never
// infer an identity from visible/translated prose or accept ambiguous bounds.
export function inspectUpcomingRegion(html) {
  const starts=html.split(BEGIN).length-1,ends=html.split(END).length-1;
  if(starts===0&&ends===0) {
    if(html.includes('data-upcoming-event-id'))throw Error('UPCOMING_ITEM_OUTSIDE_REGION');
    return null;
  }
  if(starts!==1||ends!==1)throw Error('UPCOMING_MARKERS_MISSING_OR_AMBIGUOUS');
  const from=html.indexOf(BEGIN)+BEGIN.length,to=html.indexOf(END);
  if(to<from)throw Error('UPCOMING_MARKERS_REVERSED');
  const body=html.slice(from,to),outside=html.slice(0,from)+html.slice(to);
  if(outside.includes('data-upcoming-event-id'))throw Error('UPCOMING_ITEM_OUTSIDE_REGION');
  const ids=[...body.matchAll(/<li data-upcoming-event-id="([a-z0-9]+(?:-[a-z0-9]+)*)">/g)].map(m=>m[1]);
  if(ids.length!==body.split('data-upcoming-event-id').length-1||new Set(ids).size!==ids.length||ids.length>3)throw Error('UPCOMING_ITEM_ID_AMBIGUOUS');
  return {body,ids};
}
