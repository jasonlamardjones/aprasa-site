// Bounded, operator-authorized Sodade admission. This input is deliberately
// outside the public packet. A caller must separately pin its complete bytes;
// neither a web source nor a packet flag can grant this authority.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { recordDigest, publicationClearanceValid } from './things-to-do-upcoming.mjs';
export const ADMISSION_FILES=Object.freeze([
  '.github/workflows/validate-things-to-do.yml',
  'scripts/lib/event-publication-admission.mjs',
  'scripts/lib/event-publication-write.mjs',
  'scripts/lib/minimal-event-test-fixture.mjs',
  'scripts/lib/things-to-do-upcoming.mjs',
  'scripts/remediation/test-things-to-do-upcoming-expiry.mjs',
  'scripts/test-event-publication-admission.mjs',
  'scripts/test-things-to-do-detail-paragraphs.mjs',
  'scripts/test-things-to-do-hub.mjs',
  'scripts/test-things-to-do-upcoming.mjs',
]);
export const CLEARANCE_PATH='internal/things-to-do-upcoming-clearances.json';
const RECORD='0c7b68e4cc6c38f81c36b7890b37b9f158d886ca4614ebc64368e25796d358e5';
const RECEIPT='ff8465b45f0838e11f4dd4fbec00cb1ecc1a4e7bcad730b4448a79804b8c6241';
const P09='data/locales/minimal-event-template.source.json';
const P09_SHA='454ad50118770c2cc0fcec03964ac7248c13e5db04969656b5f23c5c6ad90a65';
export const admissionHash=value=>crypto.createHash('sha256').update(value).digest('hex');
const hashFile=p=>admissionHash(fs.readFileSync(p));
const verifiedAdmissions=new WeakSet();
function freeze(value){if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
function fail(code){throw Error('ADMISSION_'+code);}
function keys(value,expected){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join('|')!==[...expected].sort().join('|'))fail('SHAPE');}
function safePath(root,relative){
  const parts=relative.split('/');let p=root;
  for(const part of parts){
    p=path.join(p,part);let stat;
    try{stat=fs.lstatSync(p);}catch(error){if(error.code!=='ENOENT')throw error;}
    if(stat?.isSymbolicLink())fail('SYMLINK');
  }
  return p;
}
export function loadPublicationAdmission({root,packet,admissionPath,admissionSha256}) {
  if(!/^[a-f0-9]{64}$/.test(admissionSha256??''))fail('AUTHORIZATION_HASH_REQUIRED');
  const bytes=fs.readFileSync(admissionPath);if(admissionHash(bytes)!==admissionSha256)fail('AUTHORIZATION_HASH_MISMATCH');
  const input=JSON.parse(bytes);keys(input,['version','base_sha','receipt','files']);
  if(input.version!==1||input.base_sha!==packet.control.expected_main_sha)fail('BASE');
  if(recordDigest(packet.event)!==RECORD||recordDigest(input.receipt)!==RECEIPT)fail('ISSUED_RECEIPT_BINDING');
  if(!publicationClearanceValid(packet.event,{version:1,entries:[input.receipt],held_event_ids:[]}))fail('RECEIPT');
  if(hashFile(safePath(root,P09))!==P09_SHA)fail('P09_CHANGED');
  if(!Array.isArray(input.files)||input.files.length!==ADMISSION_FILES.length)fail('FILE_SCOPE');
  const names=input.files.map(f=>f?.path);
  if(new Set(names).size!==names.length||[...names].sort().join('|')!==[...ADMISSION_FILES].sort().join('|'))fail('FILE_SCOPE');
  for(const f of input.files){
    keys(f,['path','base_sha256','sha256','content']);
    if(typeof f.content!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256)||admissionHash(f.content)!==f.sha256)fail('FILE_DIGEST');
    const p=safePath(root,f.path),old=fs.existsSync(p)?hashFile(p):null;
    if(f.base_sha256!==old)fail('FILE_BASE');
  }
  const clearanceBytes=fs.readFileSync(safePath(root,CLEARANCE_PATH));const clearances=JSON.parse(clearanceBytes);
  keys(clearances,['version','entries','held_event_ids']);
  if(clearances.version!==1||!Array.isArray(clearances.entries)||!Array.isArray(clearances.held_event_ids))fail('CLEARANCES');
  if(clearances.held_event_ids.includes(packet.event.id)||clearances.entries.some(c=>c?.event_id===packet.event.id))fail('HOLD_OR_EXISTING_RECEIPT');
  const result=freeze({sha256:admissionSha256,input,clearance_base_sha256:admissionHash(clearanceBytes),clearances:{...clearances,entries:[...clearances.entries,input.receipt]}});verifiedAdmissions.add(result);return result;
}
export function applyPublicationAdmission(stage,admission){
  if(!verifiedAdmissions.has(admission))fail('UNVERIFIED');
  for(const f of admission.input.files){const p=safePath(stage,f.path);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,f.content);}
  fs.writeFileSync(safePath(stage,CLEARANCE_PATH),JSON.stringify(admission.clearances,null,2)+'\n');
  assertPublicationAdmission(stage,admission);
}
export function assertPublicationAdmission(stage,admission){
  if(!verifiedAdmissions.has(admission))fail('UNVERIFIED');
  for(const f of admission.input.files)if(hashFile(safePath(stage,f.path))!==f.sha256)fail('STAGED_FILE_CHANGED');
  if(fs.readFileSync(safePath(stage,CLEARANCE_PATH),'utf8')!==JSON.stringify(admission.clearances,null,2)+'\n')fail('STAGED_RECEIPT_CHANGED');
  if(hashFile(safePath(stage,P09))!==P09_SHA)fail('P09_CHANGED');
}
