// Remove real minimal records only from disposable synthetic test copies.
// Never manufacture replacement factual receipts for real records.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {replaceUpcoming} from './things-to-do-upcoming.mjs';
export function isolateMinimalEventFixture(root){
  if(!path.resolve(root).startsWith(path.resolve(os.tmpdir())+path.sep))throw Error('DISPOSABLE_FIXTURE_REQUIRED');
  const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
  const write=(p,v)=>fs.writeFileSync(path.join(root,p),JSON.stringify(v,null,2)+'\n');
  const corpus=read('data/things-to-do-events.json'),removed=corpus.records.filter(r=>r.presentation_profile==='minimal-event'),ids=new Set(removed.map(r=>r.id));
  if(!removed.length)return;
  corpus.records=corpus.records.filter(r=>!ids.has(r.id));write('data/things-to-do-events.json',corpus);
  const c=read('internal/things-to-do-upcoming-clearances.json');c.entries=c.entries.filter(r=>!ids.has(r.event_id));c.held_event_ids=c.held_event_ids.filter(id=>!ids.has(id));write('internal/things-to-do-upcoming-clearances.json',c);
  const media=read('internal/provider-media-manifest.json');media.records=media.records.filter(r=>!removed.some(e=>r.section==='things-to-do'&&r.title===e.media_manifest_title));write('internal/provider-media-manifest.json',media);
  for(const prefix of ['','pt/']){
    const home=path.join(root,prefix,'index.html');let html=replaceUpcoming(fs.readFileSync(home,'utf8'),'');
    for(const r of removed){html=html.replace(new RegExp('\\n[ \\t]*<!-- BEGIN GENERATED EVENT: '+r.id+' -->[\\s\\S]*?<!-- END GENERATED EVENT: '+r.id+' -->'),'');fs.rmSync(path.join(root,prefix,r.detail_page),{recursive:true,force:true});}
    fs.writeFileSync(home,html);
  }
}
