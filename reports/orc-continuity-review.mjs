import fs from 'node:fs';
import assert from 'node:assert/strict';
import { hash } from '../src/core.mjs';
import { decode } from '../src/images.mjs';
import { sampleMaterial } from '../src/continuity.mjs';
const a='characters/orc-archer/v1/representative-v2/', old=a.replace('v2','v1');
const b='dist/orc-brawler/playtest-v4-r3/', review='reports/brawler-v4-r3-continuity/';
const bp='Assets/Resources/Characters/OrcBrawler/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const uri=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
const bg=uri('references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_mud_a.png');
const frames=d=>fs.readdirSync(d).filter(f=>f.endsWith('.png')).sort().map(f=>uri(d+'/'+f));
const bow=d=>({on:frames(d+'package/AttackBow'),off:frames(d+'package_body_only')});
const archer={before:bow(old),after:bow(a),ref:frames(old+'package/Idle')[0],ms:read(a+'master.json').durationsMs,
 series:['rejected-body','body'].map(k=>read(a+k+'.json').motionChecks.find(c=>c.detail.startsWith('cabeça')).frames.map(f=>f.luma))};
const clips=read(b+bp+'factory-manifest.json').clips;
const hashes=read(b+'hashes.json').hashes;
for(const [file,digest] of Object.entries(hashes)){
 assert.equal(hash(fs.readFileSync(b+file)),digest);
 assert.equal(hash(fs.readFileSync('../TacticsRPG/Assets/Art/Quarantine/OrcBrawlerV4R3/'+file.slice(bp.length))),digest);
}
const summary={},brawler={};
for(const [k,c] of Object.entries(clips)){
 const report=read(review+k+'/temporal_report.json');
 assert.deepEqual(report.durations_ms,c.durationsMs);
 const files=c.frames.map(f=>b+f.file);
 const flags=files.map((_,i)=>[...new Set(report.findings.filter(f=>f.frame_index===i).map(f=>f.rule.startsWith('HEAD')?'cabeça':'faixa'))].join(' e '));
 const skin=files.map(p=>sampleMaterial(decode(p).image,{box:[0,0,128,128],family:'skin'}).luma);
 summary[k]={status:report.status,flags,skin};
 brawler[k]={frames:files.map(uri),flags,ms:c.durationsMs};
}
fs.writeFileSync(review+'summary.json',JSON.stringify({matched:Object.keys(hashes).length,clips:summary},null,2));
const template=fs.readFileSync('reports/orc-continuity-view.html','utf8');
for(const [data,d,title] of [[archer,a,'Archer · AttackBow'],[brawler,review,'Brawler · V4 R3']]){
 fs.writeFileSync(d+'review.html',template.replace('TITLE',title).replace('DATASET',JSON.stringify(data)).replace('FLOOR',bg));
}
