import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync,spawnSync } from 'node:child_process';
import { selectUpcoming,renderUpcoming,recordDigest,minimalProblems,loadUpcomingInputs,TEMPLATE_REVISION,HEADING_KEY,fixedMinimalValues,formatMinimalDateRange } from './lib/things-to-do-upcoming.mjs';
import { HOME_PREVIEW_IDS,THINGS_TO_DO_HUB_PUBLIC } from './lib/things-to-do-collection.mjs';
import { loadLocaleData,t } from './lib/locale.mjs';
import { requiredPtKeys,requiredLocaleRows,validatePacket } from './lib/event-publication-contract.mjs';
import { prepareRealWriteCandidate,rollbackRealWriteCandidate } from './lib/event-publication-write.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const r=(id,start='2026-12-05',end='2026-12-06')=>({presentation_profile:'minimal-event',id,kind:'dated-event',title:id,
  category:'culture',location:{name:'Fixture venue',locality:'Mindelo'},source_url:'https://example.org/events/'+id,
  source_type:'official-event-listing',checked_at:'2026-12-04',publication_state:'published',media_policy:'fallback_allowed',
  media:null,media_manifest_title:id,detail_page:`things-to-do/${id}/`,start_date:start,end_date:end});
// Synthetic P25 receipts and template adapter, never owner approvals or production inputs.
const clearance=records=>({version:1,held_event_ids:[],entries:records.map(e=>({event_id:e.id,owner:'PROJECT_25',project25_status:'approved',
  qualified_minimal_class:true,geography:'sao-vicente-cv',source_url:e.source_url,checked_at:e.checked_at,record_sha256:recordDigest(e)}))});
const fixtureTemplate=()=>structuredClone(loadUpcomingInputs(root).template);
const ids=x=>x.records.map(r=>r.id);
const select=(records,c=clearance(records),at='2026-12-04')=>selectUpcoming(records,c,at);
test('P09 exact single/range strings and singular/plural labels match in EN/PT',()=>{
  for(const [start,end,en,pt,label] of [
    ['2026-12-12','2026-12-12','12 December 2026','12 de dezembro de 2026','date'],
    ['2026-12-12','2026-12-15','12–15 December 2026','12–15 de dezembro de 2026','dates'],
    ['2026-11-28','2026-12-03','28 November 2026–3 December 2026','28 de novembro de 2026–3 de dezembro de 2026','dates'],
    ['2026-12-28','2027-01-03','28 December 2026–3 January 2027','28 de dezembro de 2026–3 de janeiro de 2027','dates']
  ]) {
    const e=r('date-fidelity',start,end),values={en:fixedMinimalValues(e,'en',t,fixtureTemplate()),pt:fixedMinimalValues(e,'pt',t,fixtureTemplate())};
    assert.equal(values.en.date,en);assert.equal(values.pt.date,pt);
    assert.equal(values.en.dateLabel,label==='date'?'Date':'Dates');assert.equal(values.pt.dateLabel,label==='date'?'Data':'Datas');
    assert(!values.en.date.includes(' – '));assert(!values.pt.date.includes(' – '));
  }
});
test('P09 checked prefix and Venue/Local labels are exact, without changing generic locale keys',()=>{
  const e=r('labels-fidelity'),en=fixedMinimalValues(e,'en',t,fixtureTemplate()),pt=fixedMinimalValues(e,'pt',t,fixtureTemplate());
  assert.equal(en.checked,'Checked 4 December 2026');assert.equal(pt.checked,'Revisto em 4 de dezembro de 2026');
  assert.equal(en.locationLabel,'Venue');assert.equal(pt.locationLabel,'Local');
  assert.equal(t('ui.checked','pt'),'Revisto');assert.equal(t('ui.location','pt'),'Localização');
});
test('P09 source labels follow verified source classification; independent event listing stays event information',()=>{
  const event=r('source-fidelity');event.source_url='https://www.agendacultural.cv/eventos/independent-fixture';
  for(const [source_type,en,pt] of [
    ['official-event-listing','View event information','Ver informações sobre o evento'],
    ['official-organizer-page','View organizer information','Ver informações da organização']
  ]) {
    const e={...event,source_type,source_url:source_type==='official-organizer-page'?'https://organizer.example.org/':event.source_url};assert.equal(fixedMinimalValues(e,'en',t,fixtureTemplate()).sourceLabel,en);assert.equal(fixedMinimalValues(e,'pt',t,fixtureTemplate()).sourceLabel,pt);
  }
  const s=select([event]),html=renderUpcoming(s,'pt',t,fixtureTemplate());assert(html.includes(event.source_url));assert(html.includes('Ver informações sobre o evento'));assert(!html.includes('Ver informações da organização'));
  assert.throws(()=>fixedMinimalValues({...event,source_type:'official-organizer-page'},'pt',t,fixtureTemplate()),/DESTINATION_CONFLICT/);
});
test('unknown source representation fails closed instead of guessing from host or path',()=>{
  for(const source_type of [undefined,'unknown','homepage','news'])assert.throws(()=>fixedMinimalValues({...r('unknown-source'),source_type},'pt',t,fixtureTemplate()),/DESTINATION_UNCLASSIFIED/);
});
test('verified locality and venue remain verbatim; absent locality is not inferred',()=>{
  const e=r('locality-fidelity');e.location={name:'Official <venue> & café',locality:'São Pedro'};
  const html=renderUpcoming(select([e]),'pt',t,fixtureTemplate());assert(html.includes('Official &lt;venue&gt; &amp; café<br>São Pedro'));assert(!html.includes('Mindelo'));
  delete e.location.locality;assert.throws(()=>fixedMinimalValues(e,'pt',t,fixtureTemplate()),/VERIFIED_LOCALITY_REQUIRED/);
});
test('invalid or reversed dates cannot manufacture approved-looking date output',()=>{
  assert.throws(()=>formatMinimalDateRange('2026-12-15','2026-12-12','pt'));
  assert.throws(()=>formatMinimalDateRange('2026-02-30','2026-03-01','en'));
});
test('old incorrect fixture labels cannot be reapproved merely by replacing their digest',()=>{
  const bad=fixtureTemplate();bad.template.labels.venue.pt='Localização';bad.template_sha256=recordDigest(bad.template);
  assert.throws(()=>fixedMinimalValues(r('tamper'),'pt',t,bad),/CONTRACT_INVALID/);
});
function sandbox(records,{resolved=true}={}) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aprasa-upcoming-test-'));
  fs.cpSync(root,dir,{recursive:true,filter:p=>path.basename(p)!=='.git'});
  const write=(p,v)=>fs.writeFileSync(path.join(dir,p),JSON.stringify(v,null,2)+'\n');
  const corpus=JSON.parse(fs.readFileSync(path.join(dir,'data/things-to-do-events.json')));corpus.records.push(...records);write('data/things-to-do-events.json',corpus);
  write('internal/things-to-do-upcoming-clearances.json',clearance(records));
  write('data/locales/minimal-event-template.source.json',resolved?fixtureTemplate():{...fixtureTemplate(),template_status:'approval_required',template:null,template_sha256:null});
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'internal/provider-media-manifest.json')));
  for(const e of records)manifest.records.push({section:'things-to-do',title:e.media_manifest_title,source_url:e.source_url,media_type:'editorial-fallback',media_state:'fallback-final',media_asset:null,fallback_category:'things-culture',media_alt:null});
  write('internal/provider-media-manifest.json',manifest);
  return dir;
}
function run(dir,script,args=[]) {return execFileSync(process.execPath,[script,...args],{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']});}
function generate(dir,date='2026-12-04') {
  run(dir,'scripts/build-all.mjs',[`--as-of=${date}`]);
}
const read=(dir,p)=>fs.readFileSync(path.join(dir,p),'utf8');
test('empty corpus renders no secondary section and requires no unresolved locale input',()=>{assert.equal(renderUpcoming(select([]),'en',t,{...fixtureTemplate(),template_status:'approval_required',template:null,template_sha256:null}),'');});
test('one, three and more-than-three are bounded to three',()=>{for(const n of [1,3,5]){const records=Array.from({length:n},(_,i)=>r('fixture-'+i));assert.equal(select(records).records.length,Math.min(3,n));}});
test('verified start day then stable ID determines ordering',()=>{const records=[r('z','2026-12-06'),r('b'),r('a'),r('c')];assert.deepEqual(ids(select(records)),['a','b','c']);});
test('missing or self-asserted clearance is not sufficient',()=>{const record=r('one');assert.equal(select([record],{version:1,entries:[],held_event_ids:[]}).records.length,0);const c=clearance([record]);c.entries[0].owner='PROJECT_04';assert.equal(select([record],c).records.length,0);});
test('owner hold and non-published candidates remain excluded',()=>{const record=r('one'),c=clearance([record]);c.held_event_ids=['one'];assert.equal(select([record],c).records.length,0);for(const publication_state of ['draft','withdrawn','expired']){record.publication_state=publication_state;assert.equal(select([record]).records.length,0);}});
test('expired and review-due records never enter the minimum list',()=>{const old=r('old','2026-12-01','2026-12-03');assert.equal(select([old]).records.length,0);const review={...r('review'),end_date:null,end_precision:'month',end_month:'2026-12'};assert.equal(select([review],clearance([review]),'2027-01-01').records.length,0);});
test('next Cabo Verde calendar day removes single and multi-day events',()=>{for(const e of [r('single','2026-12-05','2026-12-05'),r('multi','2026-12-04','2026-12-05')]){assert.equal(select([e],clearance([e]),'2026-12-05').records.length,1);assert.equal(select([e],clearance([e]),'2026-12-06').records.length,0);}const day=stamp=>new Intl.DateTimeFormat('en-CA',{timeZone:'Atlantic/Cape_Verde',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(stamp));assert.equal(day('2026-12-06T00:59:59Z'),'2026-12-05');assert.equal(day('2026-12-06T01:00:00Z'),'2026-12-06');});
test('changed source dates, identity, venue or checked date invalidates receipt',()=>{for(const delta of [{title:'changed'},{location:{name:'different',locality:'Mindelo'}},{checked_at:'2026-12-03'},{end_date:'2026-12-07'}]){const e=r('one'),c=clearance([e]);assert.equal(select([{...e,...delta}],c).records.length,0);}});
test('duplicate canonical IDs or clearance IDs fail closed',()=>{const e=r('one');assert.throws(()=>select([e,e]));const c=clearance([e]);c.entries.push(c.entries[0]);assert.throws(()=>select([e],c));});
test('same-source duplicate identities are excluded rather than silently competing',()=>{const e=r('one'),other={...r('two'),source_url:e.source_url};assert.equal(select([e,other]).records.length,0);});
test('same identity across distinct source URLs is not listed twice',()=>{const e=r('one'),other={...r('two'),title:e.title};assert.equal(select([e,other]).records.length,0);});
test('malformed clearance entries and prior-like input fail closed without legacy prototype reuse',()=>{assert.throws(()=>select([r('one')],{version:1,entries:[null],held_event_ids:[]}));assert.throws(()=>select([r('one')],{version:1,entries:[],held_event_ids:[null]}));});
test('unqualified class and wrong island clearance cannot select',()=>{for(const delta of [{qualified_minimal_class:false},{geography:'other'}]){const e=r('one'),c=clearance([e]);Object.assign(c.entries[0],delta);assert.equal(select([e],c).records.length,0);}});
test('unresolved or changed template fails closed before nonempty rendering',()=>{const s=select([r('one')]);assert.throws(()=>renderUpcoming(s,'en',t,{...fixtureTemplate(),template_status:'approval_required',template:null,template_sha256:null}),/UNRESOLVED/);const changed=fixtureTemplate();changed.template.labels.eventSource.pt='unknown';assert.throws(()=>renderUpcoming(s,'en',t,changed),/UNRESOLVED/);});
test('heading is exact section-scoped approval, with no namespace collision',()=>{const row=loadLocaleData().keys[HEADING_KEY];assert.equal(row.en,'Upcoming Events');assert.equal(row.pt,'Próximos eventos');assert.equal(row.source_revision,TEMPLATE_REVISION);assert.equal(row.record_id,null);});
test('EN/PT fixed projections have identical event identities, dates, links and safe names',()=>{const e=r('a-name');e.title='A < B & C';const s=select([e]),en=renderUpcoming(s,'en',t,fixtureTemplate()),pt=renderUpcoming(s,'pt',t,fixtureTemplate());assert(en.includes('5–6 December 2026'));assert(pt.includes('5–6 de dezembro de 2026'));assert(en.includes('A &lt; B &amp; C'));assert(en.includes('data-upcoming-event-id="a-name"'));assert(pt.includes('data-upcoming-event-id="a-name"'));assert(pt.includes('href="things-to-do/a-name/"'));assert(en.includes(e.source_url));assert(pt.includes(e.source_url));assert(!en.includes('free'));});
test('optional organizer and prose are absent, never dummy-filled or individually translated',()=>{const e=r('one');assert.deepEqual(minimalProblems(e),[]);assert.deepEqual(requiredPtKeys(e),[]);assert.equal(requiredLocaleRows(e).size,0);assert(!Object.hasOwn(e,'provider'));assert(!Object.hasOwn(e,'summary'));assert(minimalProblems({...e,summary:'new substantive prose'}).length);assert(minimalProblems({...e,provider:''}).length);});
test('full-record localization requirements stay unchanged',()=>{const full={...r('one'),presentation_profile:undefined};assert(requiredPtKeys(full).includes('event.one.summary'));assert(requiredPtKeys(full).includes('event.one.detail.body'));});
test('minimal packet remains blocked by missing exact template and P25; normal required fields stay enforced',()=>{const p=JSON.parse(read(root,'automation/things-to-do/fixtures/blocked-localization.json'));p.event=r('one');p.localization={pt_status:'not_required',new_strings_required:false,pt_values:{}};const heldRoot=sandbox([],{resolved:false});let result;try{result=validatePacket(p,{root:heldRoot,checkRepository:false});}finally{fs.rmSync(heldRoot,{recursive:true,force:true});}assert.equal(result.ok,false);assert(result.issues.some(i=>i.code==='BLOCKED_LOCALIZATION'));assert(!result.issues.some(i=>/event.(provider|summary) is required/.test(i.reason)));delete p.event.presentation_profile;const full=validatePacket(p,{root,checkRepository:false});assert(full.issues.some(i=>/event.provider is required/.test(i.reason)));});
test('current main build with empty real clearance keeps curated cards/Spotlight and historical pages byte-identical',()=>{const dir=sandbox([]);try{const baseline=JSON.parse(read(dir,'data/things-to-do-currentness.json')).as_of;const before=read(dir,'index.html');const details=JSON.parse(read(dir,'data/things-to-do-events.json')).records.map(r=>r.detail_page+'index.html');const old=details.map(p=>read(dir,p));generate(dir,baseline);const strip=s=>s.replace(/<!-- BEGIN GENERATED UPCOMING EVENTS -->[\s\S]*?<!-- END GENERATED UPCOMING EVENTS -->/,'');assert.equal(strip(read(dir,'index.html')),strip(before));for(let i=0;i<details.length;i++)assert.equal(read(dir,details[i]),old[i]);assert(!read(dir,'index.html').includes('class="upcoming-events"'));assert.equal(THINGS_TO_DO_HUB_PUBLIC,false);assert.deepEqual(HOME_PREVIEW_IDS,JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',`import {HOME_PREVIEW_IDS} from './scripts/lib/things-to-do-collection.mjs';console.log(JSON.stringify(HOME_PREVIEW_IDS))`],{cwd:dir,encoding:'utf8'})));}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('real generator writes one/three/bounded nonempty static lists in both locales using synthetic clearances/template only',()=>{for(const n of [1,3,5]){const records=Array.from({length:n},(_,i)=>r('fixture-'+i)),dir=sandbox(records);try{generate(dir);for(const locale of ['en','pt']){const html=read(dir,locale==='pt'?'pt/index.html':'index.html');assert.equal((html.match(/data-upcoming-event-id=/g)??[]).length,Math.min(3,n));assert(html.includes(locale==='pt'?'Próximos eventos':'Upcoming Events'));assert(!fs.existsSync(path.join(dir,locale==='pt'?'pt/things-to-do/index.html':'things-to-do/index.html')));}const en=read(dir,'index.html'),pt=read(dir,'pt/index.html');generate(dir);assert.equal(read(dir,'index.html'),en);assert.equal(read(dir,'pt/index.html'),pt);const detail=read(dir,'things-to-do/fixture-0/index.html');assert(!detail.includes('class="provider"'));assert(!detail.includes('<p></p>'));assert(!detail.includes('"organizer"'));assert(!detail.includes('name="description"'));}finally{fs.rmSync(dir,{recursive:true,force:true});}}});
test('static expiry removes list entries next day while preserving historical minimal detail pages',()=>{const e=r('boundary','2026-12-04','2026-12-05'),dir=sandbox([e]);try{generate(dir,'2026-12-05');assert(read(dir,'index.html').includes('data-upcoming-event-id="boundary"'));generate(dir,'2026-12-06');for(const p of ['index.html','pt/index.html'])assert(!read(dir,p).includes('class="upcoming-events"'));assert(fs.existsSync(path.join(dir,'things-to-do/boundary/index.html')));assert(read(dir,'things-to-do/boundary/index.html').includes(t('ui.past_event','en')));}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('missing template fails before generator writes Home or detail pages',()=>{const e=r('blocked'),dir=sandbox([e],{resolved:false});try{const before=read(dir,'index.html');const out=spawnSync(process.execPath,['scripts/generate-things-to-do.mjs','--as-of=2026-12-04','--locale=en','--write'],{cwd:dir,encoding:'utf8'});assert.notEqual(out.status,0);assert.equal(read(dir,'index.html'),before);assert(!fs.existsSync(path.join(dir,'things-to-do/blocked/index.html')));}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('missing or held P25 receipt blocks minimal detail publication as well as Home',()=>{for(const held of [false,true]){const e=r('held'),dir=sandbox([e]);try{fs.writeFileSync(path.join(dir,'internal/things-to-do-upcoming-clearances.json'),JSON.stringify({version:1,entries:[],held_event_ids:held?[e.id]:[]}));const before=read(dir,'index.html');const out=spawnSync(process.execPath,['scripts/generate-things-to-do.mjs','--as-of=2026-12-04','--locale=en','--write'],{cwd:dir,encoding:'utf8'});assert.notEqual(out.status,0);assert(out.stderr.includes('MINIMAL_PUBLICATION_CLEARANCE_REQUIRED'));assert.equal(read(dir,'index.html'),before);assert(!fs.existsSync(path.join(dir,e.detail_page,'index.html')));}finally{fs.rmSync(dir,{recursive:true,force:true});}}});
test('minimal synthetic packet passes the incumbent preparation validators and exact dry-run file proof',()=>{
  const e=r('packet-ready'),dir=sandbox([]);try {
    fs.writeFileSync(path.join(dir,'internal/things-to-do-upcoming-clearances.json'),JSON.stringify(clearance([e])));
    const packet=JSON.parse(read(dir,'automation/things-to-do/fixtures/ready.json'));packet.event=e;
    packet.localization={pt_status:'not_required',new_strings_required:false,pt_values:{}};
    packet.media={rights_status:'approved',alt_status:'approved',source_url:null,local_asset:null};
    packet.control.as_of='2026-12-04';
    const input=path.join(dir,'synthetic-minimal-packet.json');fs.writeFileSync(input,JSON.stringify(packet));
    const output=run(dir,'scripts/prepare-event-publication.mjs',['--packet='+input]);
    assert(output.includes('REVIEW_READY'));assert(!read(dir,'data/things-to-do-events.json').includes('packet-ready'));
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('minimal guarded promotion is exact and reversible in a disposable local-only Git fixture',()=>{
  const e=r('promotion-fixture'),dir=sandbox([]),outside=fs.mkdtempSync(path.join(os.tmpdir(),'aprasa-packet-fixture-'));
  let result;
  try {
    fs.writeFileSync(path.join(dir,'internal/things-to-do-upcoming-clearances.json'),JSON.stringify(clearance([e])));
    const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
    git('init','-q','-b','main');git('config','user.name','Synthetic test');git('config','user.email','test@example.invalid');git('add','.');git('commit','-qm','Synthetic fixture only');
    // origin is the same disposable local fixture. No network push, remote mutation or real PR.
    git('remote','add','origin',dir);git('checkout','-qb','feature/synthetic-minimal');
    const packet=JSON.parse(read(dir,'automation/things-to-do/fixtures/ready.json'));packet.event=e;
    packet.localization={pt_status:'not_required',new_strings_required:false,pt_values:{}};
    packet.control={dry_run:false,real_write:true,as_of:'2026-12-04',expected_main_sha:git('rev-parse','HEAD'),allow_branch:true,allow_commit:true,allow_pr:true,merge_allowed:false};
    packet.media={rights_status:'approved',alt_status:'approved',source_url:null,local_asset:null,
      approved_manifest:{section:'things-to-do',title:e.media_manifest_title,source_url:e.source_url,media_type:'editorial-fallback',media_state:'fallback-final',media_source:null,media_asset:null,fallback_category:'things-culture',fallback_reason:'Synthetic fixture only.',media_provenance:'Synthetic fixture only.',media_asset_source_url:null,media_checked_date:e.checked_at,media_alt:''}};
    const packetPath=path.join(outside,'packet.json');fs.writeFileSync(packetPath,JSON.stringify(packet));
    result=prepareRealWriteCandidate({root:dir,packet,packetPath});
    assert.equal(result.status,'FOUNDER_APPROVAL_REQUIRED');assert.equal(result.merge_allowed,false);assert.equal(result.idempotent,true);
    assert(!result.changed_files.some(p=>p.includes('pt-overlay-event-')||p==='data/locales/locale-data.generated.json'));
    assert(read(dir,'index.html').includes('data-upcoming-event-id="promotion-fixture"'));
    assert(fs.existsSync(path.join(dir,e.detail_page,'index.html')));
    rollbackRealWriteCandidate(dir,result);result=null;assert.equal(git('status','--porcelain'),'');
  } finally {if(result)rollbackRealWriteCandidate(dir,result);fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(outside,{recursive:true,force:true});}
});

test('secondary title links resolve to the same-locale existing detail route; PT media still reaches shared assets',()=>{
 const e=r('same-locale');
 for(const locale of ['en','pt']) {
  const html=renderUpcoming(select([e]),locale,t,fixtureTemplate()),base='https://aprasa.org/'+(locale==='pt'?'pt/':'');
  const href=html.match(/<a href="([^"]+)">/)[1];assert.equal(new URL(href,base).pathname,'/'+(locale==='pt'?'pt/':'')+e.detail_page);
  const image=html.match(/<img src="([^"]+)"/)[1];assert.equal(new URL(image,base).pathname,'/assets/brand/A_PRASA_Symbol_v2_Primary_Green.svg');
 }
});
