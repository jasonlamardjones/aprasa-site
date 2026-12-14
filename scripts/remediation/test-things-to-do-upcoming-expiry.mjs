// Synthetic owner receipts prove mechanics only; no factual or release approval.
import test from 'node:test';
import {isolateMinimalEventFixture} from '../lib/minimal-event-test-fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { t } from '../lib/locale.mjs';
import { BEGIN, END, inspectUpcomingRegion, recordDigest, loadUpcomingInputs, replaceUpcoming } from '../lib/things-to-do-upcoming.mjs';
import { capeVerdeDate, parseValidatorDriftIds, resolvePreviewTransition, homeRegionAuthorizedIds, expectedWriteSetForTransition, assertBoundedWriteSet, assertHomeRegionChangeBounded, upcomingExpiryProof } from './lib/things-to-do-currentness-remediation.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const before='2026-12-05',after='2026-12-06',homes=['index.html','pt/index.html'];
const read=(dir,p)=>fs.readFileSync(path.join(dir,p),'utf8');
const write=(dir,p,v)=>fs.writeFileSync(path.join(dir,p),JSON.stringify(v,null,2)+'\n');
const run=(dir,script,args=[])=>spawnSync(process.execPath,[script,...args],{cwd:dir,encoding:'utf8'});
const ok=result=>assert.equal(result.status,0,result.stderr+result.stdout);
const event=(id,start,end)=>({presentation_profile:'minimal-event',id,kind:'dated-event',title:id,category:'culture',location:{name:'Synthetic venue',locality:'Mindelo'},source_url:'https://example.org/events/'+id,source_type:'official-event-listing',checked_at:'2026-12-04',publication_state:'published',media_policy:'fallback_allowed',media:null,media_manifest_title:id,detail_page:`things-to-do/${id}/`,start_date:start,end_date:end});
const receipt=r=>({event_id:r.id,owner:'PROJECT_25',project25_status:'approved',qualified_minimal_class:true,geography:'sao-vicente-cv',record_sha256:recordDigest(r),source_url:r.source_url,checked_at:r.checked_at});
function fixture(endStart, onlyOne=false) {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aprasa-upcoming-expiry-'));
 fs.cpSync(root,dir,{recursive:true,filter:p=>path.basename(p)!=='.git'});
 isolateMinimalEventFixture(dir);
 const synthetic=[event('fixture-a',endStart,before),event('fixture-b',before,'2026-12-08'),event('fixture-c',before,'2026-12-08'),event('fixture-d',after,'2026-12-08')];
 if(onlyOne)synthetic.splice(1);
 const corpus=JSON.parse(read(dir,'data/things-to-do-events.json'));corpus.records.push(...synthetic);write(dir,'data/things-to-do-events.json',corpus);
 write(dir,'internal/things-to-do-upcoming-clearances.json',{version:1,entries:synthetic.map(receipt),held_event_ids:[]});
 const media=JSON.parse(read(dir,'internal/provider-media-manifest.json'));
 for(const e of synthetic)media.records.push({section:'things-to-do',title:e.media_manifest_title,source_url:e.source_url,media_type:'editorial-fallback',media_state:'fallback-final',media_asset:null,fallback_category:'things-culture',fallback_reason:'Synthetic test uses approved generic fallback.',media_alt:null});
 write(dir,'internal/provider-media-manifest.json',media);
 const build=date=>{const currentness=JSON.parse(read(dir,'data/things-to-do-currentness.json'));currentness.as_of=date;write(dir,'data/things-to-do-currentness.json',currentness);ok(run(dir,'scripts/build-all.mjs',[`--as-of=${date}`]));};
 build(before);
 return {dir,synthetic,records:corpus.records,build};
}
function inventory(dir) {const out=new Map();function walk(p=''){for(const e of fs.readdirSync(path.join(dir,p),{withFileTypes:true})){if(e.name==='.git')continue;const f=path.posix.join(p,e.name);if(e.isDirectory())walk(f);else out.set(f,fs.readFileSync(path.join(dir,f)).toString('base64'));}}walk();return out;}
const changed=(a,b)=>[...new Set([...a.keys(),...b.keys()])].filter(p=>a.get(p)!==b.get(p)).sort();
const listItems=html=>new Map([...html.matchAll(/<li data-upcoming-event-id="([^"]+)">[\s\S]*?<\/li>/g)].map(m=>[m[1],m[0]]));
for(const start of [before,'2026-12-04'])test(`actual validator and Phase 2B staged generation: ${start===before?'single day':'range'} expiry, retained items, fourth-item promotion`,()=>{
 const f=fixture(start),{dir,records,build}=f;
 try {
  const old=inventory(dir),homeBefore=homes.map(p=>read(dir,p));
  for(const html of homeBefore)assert.deepEqual(inspectUpcomingRegion(html).ids,['fixture-a','fixture-b','fixture-c']);
  ok(run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${capeVerdeDate('2026-12-06T00:59:59Z')}`]));
  const stale=run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${capeVerdeDate('2026-12-06T01:00:00Z')}`]);
  assert.equal(stale.status,1,stale.stderr);const driftIds=parseValidatorDriftIds(stale.stderr);assert.deepEqual(driftIds,['fixture-a']);
  // The preserved candidate's actual validator misses this exact stale list.
  const prior=path.join(root,'../upcoming-events-p09-correction/scripts/validate-things-to-do-currentness.mjs');
  if(fs.existsSync(prior)){fs.writeFileSync(path.join(dir,'scripts/prior-currentness.mjs'),fs.readFileSync(prior));const replay=run(dir,'scripts/prior-currentness.mjs',[`--as-of=${after}`]);assert.equal(replay.status,0,replay.stderr);fs.unlinkSync(path.join(dir,'scripts/prior-currentness.mjs'));}
  const transition=resolvePreviewTransition({records,fromAsOf:before,toAsOf:after});
  const args={driftIds,...transition},allowed=expectedWriteSetForTransition(args),ids=homeRegionAuthorizedIds(args);
  const proof=upcomingExpiryProof({records,...loadUpcomingInputs(dir),fromAsOf:before,toAsOf:after,t});
  build(after);
  const newHomes=homes.map(p=>read(dir,p)),diff=changed(old,inventory(dir));
  assert.deepEqual(diff,['data/things-to-do-currentness.json','index.html','pt/index.html','pt/things-to-do/fixture-a/index.html','things-to-do/fixture-a/index.html']);
  assertBoundedWriteSet(diff,allowed);
  for(const [i,p] of homes.entries()) {
   const html=newHomes[i],locale=i?'pt':'en';
   assert.deepEqual(inspectUpcomingRegion(html).ids,['fixture-b','fixture-c','fixture-d']);
   assert.throws(()=>assertHomeRegionChangeBounded(homeBefore[i],html,ids,p),/OUTSIDE_GENERATED/);
   assertHomeRegionChangeBounded(homeBefore[i],html,ids,p,proof[locale]);
   for(const id of ['fixture-b','fixture-c'])assert.equal(listItems(homeBefore[i]).get(id),listItems(html).get(id));
   for(const bad of [html.replace('fixture-b</a>','TAMPER</a>'),html.replace('View event information','Wrong source label').replace('Ver informações sobre o evento','Wrong source label'),html.replace(END,END+END),html.replace(BEGIN,''),html+'unrelated chrome'])assert.throws(()=>assertHomeRegionChangeBounded(homeBefore[i],bad,ids,p,proof[locale]));
   assert.throws(()=>assertHomeRegionChangeBounded(homeBefore[i].replace('fixture-b</a>','TAMPER</a>'),html,ids,p,proof[locale]));
  }
  for(const locale of ['','pt/']){const detail=read(dir,`${locale}things-to-do/fixture-a/index.html`);assert(detail.includes(t('ui.past_event',locale?'pt':'en')));}
  for(const [script,args] of [
   ['scripts/validate-things-to-do-currentness.mjs',[`--as-of=${after}`]],
   ['scripts/validate-things-to-do-events.mjs',[]],
   ['scripts/validate-things-to-do-surface-equivalence.mjs',[`--as-of=${after}`]],
   ['scripts/validate-things-to-do-sitemap.mjs',[]],
   ['scripts/validate-card-media.mjs',[]],
   ['scripts/validate-locale-contract.mjs',['--html','pt']],
   ['scripts/validate-pt-home-events.mjs',[]],
   ['scripts/validate-training-opportunities-currentness.mjs',[`--as-of=${after}`,'--home=index.html','--home=pt/index.html']],
  ])ok(run(dir,script,args));
  const stage=inventory(dir);build(after);assert.deepEqual(changed(stage,inventory(dir)),[]);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('validator independently detects PT-only stale list and refuses ambiguous/unknown identities',()=>{
 const {dir}=fixture(before);
 try {
  const en=read(dir,homes[0]),pt=read(dir,homes[1]);
  fs.writeFileSync(path.join(dir,homes[0]),replaceUpcoming(en,''));
  const drift=run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${after}`]);assert.equal(drift.status,1);assert.deepEqual(parseValidatorDriftIds(drift.stderr),['fixture-a']);
  for(const bad of [pt+END,pt.replace(BEGIN,''),pt.replace('data-upcoming-event-id="fixture-a"','data-upcoming-event-id="unknown-id"'),pt.replace('data-upcoming-event-id="fixture-b"','data-upcoming-event-id="fixture-a"'),pt+`<li data-upcoming-event-id="fixture-a">outside</li>`]){
   fs.writeFileSync(path.join(dir,homes[1]),bad);const result=run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${after}`]);assert.equal(result.status,2,result.stderr);assert.deepEqual(parseValidatorDriftIds(result.stderr),[]);
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('P25 holds, missing clearance, uncertain end and contradictory classification cannot ride an expiry repair',()=>{
 const {dir,records,synthetic}=fixture(before);
 try {
  const original=loadUpcomingInputs(dir),html=read(dir,'index.html');
  for(const mutate of [
   o=>o.clearances.entries=[],o=>o.clearances.held_event_ids=['fixture-a'],
   o=>o.records.find(r=>r.id==='fixture-a').end_date=null,
   o=>o.records.find(r=>r.id==='fixture-a').source_type='unknown',
   o=>o.records.find(r=>r.id==='fixture-a').source_url='https://contradictory.example/',
  ]){
   const inputs=structuredClone({records,...original});mutate(inputs);
   // Even a newly fabricated synthetic receipt cannot bless an unknown source role.
   if(inputs.records.find(r=>r.id==='fixture-a').source_type==='unknown')inputs.clearances.entries[0]=receipt(inputs.records.find(r=>r.id==='fixture-a'));
   assert.throws(()=>{const proof=upcomingExpiryProof({...inputs,fromAsOf:before,toAsOf:after,t});assertHomeRegionChangeBounded(html,replaceUpcoming(html,''),['fixture-a'],'index.html',proof.en);});
  }
  const unknown={...synthetic[0],end_date:null,end_precision:'month',end_month:'2026-12'};
  write(dir,'data/things-to-do-events.json',{records:records.map(r=>r.id===unknown.id?unknown:r)});
  for(const home of homes)fs.writeFileSync(path.join(dir,home),replaceUpcoming(read(dir,home),''));
  const due=run(dir,'scripts/validate-things-to-do-currentness.mjs',['--as-of=2027-01-01']);assert.equal(due.status,3,due.stderr);assert.deepEqual(parseValidatorDriftIds(due.stderr),[]);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('runner wires canonical upcoming proof into both Home containment checks without widening file authority',()=>{
 const runner=read(root,'scripts/remediation/run-things-to-do-currentness-remediation.mjs');
 assert(runner.includes('fromAsOf: trackedAsOf, toAsOf: auth.asOf, t'));
 assert(runner.includes("upcomingProof[file === 'index.html' ? 'en' : 'pt']"));
});

test('actual Phase 2B last-item expiry produces empty EN/PT slots and retains both historical routes',()=>{
 const {dir,records,build}=fixture(before,true);
 try {
  const old=inventory(dir),beforeHomes=homes.map(p=>read(dir,p));
  const stale=run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${after}`]);assert.equal(stale.status,1);
  const args={driftIds:parseValidatorDriftIds(stale.stderr),...resolvePreviewTransition({records,fromAsOf:before,toAsOf:after})};
  const proof=upcomingExpiryProof({records,...loadUpcomingInputs(dir),fromAsOf:before,toAsOf:after,t});
  build(after);
  assertBoundedWriteSet(changed(old,inventory(dir)),expectedWriteSetForTransition(args));
  for(const [i,p] of homes.entries()) {
   const html=read(dir,p);assert.equal(inspectUpcomingRegion(html).body,'');assert(!html.includes('class="upcoming-events"'));
   assertHomeRegionChangeBounded(beforeHomes[i],html,homeRegionAuthorizedIds(args),p,proof[i?'pt':'en']);
  }
  ok(run(dir,'scripts/validate-things-to-do-currentness.mjs',[`--as-of=${after}`]));
  for(const locale of ['','pt/'])assert(read(dir,`${locale}things-to-do/fixture-a/index.html`).includes(t('ui.past_event',locale?'pt':'en')));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
