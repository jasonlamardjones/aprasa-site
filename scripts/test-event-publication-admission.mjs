import test from 'node:test';
import {isolateMinimalEventFixture} from './lib/minimal-event-test-fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {ADMISSION_FILES,admissionHash,loadPublicationAdmission,applyPublicationAdmission,assertPublicationAdmission} from './lib/event-publication-admission.mjs';
import {recordDigest} from './lib/things-to-do-upcoming.mjs';
import {prepareRealWriteCandidate,rollbackRealWriteCandidate,assertRealWriteSafety,reportFor} from './lib/event-publication-write.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const event={presentation_profile:'minimal-event',id:'sodade-2026-serenata',kind:'dated-event',title:'Sodade 2026 — Serenata',provider:'Associação Cesária Évora',category:'culture',location:{name:'Praça Dom Luís',locality:'Mindelo, São Vicente'},source_url:'https://inforpress.cv/pt/sao-vicente-associacao-cesaria-evora-assinala-15-anos-da-morte-da-cantora-com-tres-dias-de-actividades',source_type:'news-agency-report',checked_at:'2026-12-04',publication_state:'published',media_policy:'fallback_allowed',media:null,media_manifest_title:'Sodade 2026 — Serenata',detail_page:'things-to-do/sodade-2026-serenata/',start_date:'2026-12-18',end_date:'2026-12-18'};
// Exact P25 issuance supplied by the manager; replayed only in disposable copies.
const receipt={event_id:event.id,owner:'PROJECT_25',project25_status:'approved',qualified_minimal_class:true,geography:'sao-vicente-cv',record_sha256:recordDigest(event),source_url:event.source_url,checked_at:event.checked_at};
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'admission-unit-'));fs.cpSync(root,dir,{recursive:true,filter:p=>path.basename(p)!=='.git'});
 isolateMinimalEventFixture(dir);
 const write=(p,v)=>fs.writeFileSync(path.join(dir,p),JSON.stringify(v,null,2)+'\n');
 const c=JSON.parse(fs.readFileSync(path.join(dir,'internal/things-to-do-upcoming-clearances.json')));c.entries=c.entries.filter(x=>x.event_id!==event.id);c.held_event_ids=c.held_event_ids.filter(x=>x!==event.id);write('internal/things-to-do-upcoming-clearances.json',c);
 const base='a'.repeat(40),packet={event:structuredClone(event),control:{expected_main_sha:base}};
 const files=ADMISSION_FILES.map(p=>{const content=fs.readFileSync(path.join(root,p),'utf8');return{path:p,base_sha256:admissionHash(fs.readFileSync(path.join(dir,p))),sha256:admissionHash(content),content};});
 const input={version:1,base_sha:base,receipt:structuredClone(receipt),files};
 const admissionPath=path.join(os.tmpdir(),path.basename(dir)+'.json');
 const save=()=>{fs.writeFileSync(admissionPath,JSON.stringify(input));return admissionHash(fs.readFileSync(admissionPath));};
 const load=()=>loadPublicationAdmission({root:dir,packet,admissionPath,admissionSha256:save()});
 return {dir,packet,input,admissionPath,save,load,write,cleanup(){fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(admissionPath,{force:true});}};
}
test('issued receipt + separately pinned exact implementation stage without changing P09 or unrelated holds',()=>{const f=fixture();try{const a=f.load();assert(Object.isFrozen(a));applyPublicationAdmission(f.dir,a);assertPublicationAdmission(f.dir,a);assert.equal(JSON.parse(fs.readFileSync(path.join(f.dir,'internal/things-to-do-upcoming-clearances.json'))).entries.filter(c=>c.event_id===event.id).length,1);assert.throws(()=>applyPublicationAdmission(f.dir,{input:f.input}),/UNVERIFIED/);}finally{f.cleanup();}});
test('admission refuses missing/wrong external authorization and packet/event changes',()=>{const f=fixture();try{const digest=f.save();for(const admissionSha256 of [undefined,'0'.repeat(64)])assert.throws(()=>loadPublicationAdmission({root:f.dir,packet:f.packet,admissionPath:f.admissionPath,admissionSha256}));f.packet.event.title='Changed';assert.throws(()=>f.load(),/ISSUED_RECEIPT_BINDING/);assert(digest);}finally{f.cleanup();}});
test('no new or self-issued factual authority: altered receipt/base, unknown inputs, holds and duplicate receipt refuse',()=>{
 for(const mutate of [f=>f.input.receipt.owner='PROJECT_04',f=>f.input.receipt.source_url+='?changed',f=>f.input.receipt.checked_at='2026-12-05',f=>f.input.base_sha='b'.repeat(40),f=>f.input.extra=true,f=>f.write('internal/things-to-do-upcoming-clearances.json',{version:1,entries:[],held_event_ids:[event.id]}),f=>f.write('internal/things-to-do-upcoming-clearances.json',{version:1,entries:[receipt],held_event_ids:[]})]){const f=fixture();try{mutate(f);assert.throws(()=>f.load());}finally{f.cleanup();}}
});
test('only fixed reviewed paths and exact source/base bytes accepted; no path escape or symlink',()=>{
 for(const mutate of [f=>f.input.files[0].path='../escape',f=>f.input.files[0].path='.git/config',f=>f.input.files.push(f.input.files[0]),f=>f.input.files[0].content+='tamper',f=>f.input.files[0].base_sha256='0'.repeat(64),f=>{const p=path.join(f.dir,f.input.files[0].path);fs.unlinkSync(p);fs.symlinkSync('/tmp',p);},f=>{const p=path.join(f.dir,f.input.files[0].path);fs.unlinkSync(p);fs.symlinkSync(path.join(f.dir,'missing-target'),p);f.input.files[0].base_sha256=null;},f=>{const p=path.join(f.dir,'.github/workflows');fs.rmSync(p,{recursive:true,force:true});fs.symlinkSync(path.join(f.dir,'missing-directory'),p);f.input.files[0].base_sha256=null;}]){const f=fixture();try{mutate(f);assert.throws(()=>f.load());}finally{f.cleanup();}}
});
test('P09 immutability and staged code/receipt tampering remain fail-closed',()=>{for(const what of ['p09','code','receipt']){const f=fixture();try{const a=f.load();applyPublicationAdmission(f.dir,a);const p=what==='p09'?'data/locales/minimal-event-template.source.json':what==='code'?ADMISSION_FILES[0]:'internal/things-to-do-upcoming-clearances.json';fs.appendFileSync(path.join(f.dir,p),' ');assert.throws(()=>assertPublicationAdmission(f.dir,a));}finally{f.cleanup();}}});
test('complete bounded writer retains clean-main gate, proves combined scope and can roll back locally',()=>{
 const f=fixture();let result;try{
  const git=(...args)=>execFileSync('git',args,{cwd:f.dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  // Strip the real integration only inside the fixture, then use an explicitly
  // local origin. This proves mechanics, not actual GitHub provenance.
  const corpus=JSON.parse(fs.readFileSync(path.join(f.dir,'data/things-to-do-events.json')));corpus.records=corpus.records.filter(r=>r.id!==event.id);f.write('data/things-to-do-events.json',corpus);
  const media=JSON.parse(fs.readFileSync(path.join(f.dir,'internal/provider-media-manifest.json')));media.records=media.records.filter(r=>r.title!==event.media_manifest_title);f.write('internal/provider-media-manifest.json',media);
  for(const prefix of ['','pt/'])fs.rmSync(path.join(f.dir,prefix+event.detail_page),{recursive:true,force:true});
  for(const p of ADMISSION_FILES)fs.appendFileSync(path.join(f.dir,p),'\n');
  execFileSync(process.execPath,['scripts/build-all.mjs','--as-of=2026-11-30'],{cwd:f.dir,stdio:'pipe'});
  git('init','-q','-b','main');git('config','user.name','Local fixture');git('config','user.email','test@example.invalid');git('add','.');git('commit','-qm','Disposable baseline');git('remote','add','origin',f.dir);git('checkout','-qb','feature/admission-test');
  const packet=JSON.parse(fs.readFileSync(path.join(root,'automation/things-to-do/fixtures/ready.json')));packet.event=structuredClone(event);packet.localization={pt_status:'not_required',new_strings_required:false,pt_values:{}};packet.media={rights_status:'approved',alt_status:'approved',source_url:null,local_asset:null,approved_manifest:{section:'things-to-do',title:event.media_manifest_title,provider:event.provider,source_url:event.source_url,media_type:'editorial-fallback',media_state:'fallback-final',media_source:null,media_asset:null,fallback_category:'things-culture',fallback_reason:'Existing generic fallback.',media_provenance:'Existing A PRASA generic editorial fallback; no event image.',media_asset_source_url:null,media_checked_date:null,media_alt:''}};packet.control={dry_run:false,real_write:true,as_of:'2026-11-30',expected_main_sha:git('rev-parse','HEAD'),allow_branch:true,allow_commit:true,allow_pr:true,merge_allowed:false};
  f.packet=packet;f.input.base_sha=packet.control.expected_main_sha;for(const file of f.input.files)file.base_sha256=admissionHash(fs.readFileSync(path.join(f.dir,file.path)));
  const packetPath=f.admissionPath+'.packet';fs.writeFileSync(packetPath,JSON.stringify(packet));const admissionSha256=f.save();
  fs.appendFileSync(path.join(f.dir,'index.html'),' ');assert.throws(()=>assertRealWriteSafety(f.dir,packet),/DIRTY/);git('checkout','--','index.html');
  result=prepareRealWriteCandidate({root:f.dir,packet,packetPath,admissionPath:f.admissionPath,admissionSha256});assert.equal(result.admission_sha256,admissionSha256);assert.equal(result.idempotent,true);assert.equal(result.merge_allowed,false);assert(result.changed_files.includes('internal/things-to-do-upcoming-clearances.json'));assert(ADMISSION_FILES.every(p=>result.changed_files.includes(p)));assert(fs.readFileSync(path.join(f.dir,'index.html'),'utf8').includes('data-upcoming-event-id="'+event.id+'"'));
  rollbackRealWriteCandidate(f.dir,result);result=null;assert.equal(git('status','--porcelain'),'');fs.rmSync(packetPath,{force:true});
 }finally{if(result)rollbackRealWriteCandidate(f.dir,result);f.cleanup();}
});

test('minimal generic-media report does not claim an additive locale package or verified event asset',()=>{
 const result={packet_sha256:'0'.repeat(64),media_gate_open:false,media_gate:'PASSED',validation_outcomes:[],changed_files:[]};
 const packet={event,control:{as_of:'2026-11-30'},media:{local_asset:null}};
 const report=reportFor(packet,result);assert(report.includes('shared fixed EN/PT template'));assert(report.includes('generic fallback; no local event asset'));assert(!report.includes('approved manifest and verified local asset'));assert(!report.includes('Localization: Project 09-approved additive package'));
 const full=reportFor({...packet,event:{...event,presentation_profile:undefined},media:{local_asset:'assets/events/fixture.jpg'}},result);assert(full.includes('Localization: Project 09-approved additive package'));assert(full.includes('approved manifest and verified local asset'));
});
