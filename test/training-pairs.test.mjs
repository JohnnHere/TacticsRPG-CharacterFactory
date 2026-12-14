import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {ROOT,readJSON,hash,json} from '../src/core.mjs';
import {library,classify} from '../src/training-pairs.mjs';
import {geometry} from '../src/pair-geometry.mjs';
import {decode} from '../src/images.mjs';

const lib=library(),all=lib.list();
const ref=all.find(p=>p.action==='Walk'&&p.status==='PENDING_REVIEW');
const file=path.join(ROOT,ref.files.pixelArt.path);
const pathV1='library/training-pairs/v1';
const im=decode(file).image;

test('acervo preserva apenas correspondências documentadas e o bruto C01',()=>{
  const historic=all.filter(p=>p.character==='orc-brawler'&&p.version==='playtest-v3');
  assert.equal(historic.length,88);
  assert.equal(new Set(historic.map(p=>p.provenance.shotId)).size,88);
  assert.equal(historic.filter(p=>p.files.depth!=='UNAVAILABLE').length,3);
  assert.equal(historic.filter(p=>p.status==='GEOMETRY_MISMATCH').length,59);
  assert.equal(readJSON(path.join(ROOT,pathV1,'historical-exclusions.json')).excluded.length,40);
  const archer=all.find(p=>p.provenance.shotId==='C01');
  assert.equal(archer.status,'RAW');
  assert.equal(archer.files.pixelArt,'UNAVAILABLE');
  assert.equal(archer.index,'UNAVAILABLE');
  assert.ok(historic.every(p=>!p.eligibleForTraining&&p.geometry.orientation.verified===false));
  assert.equal(ref.geometry.landmarks['knee.L'].observed,'UNAVAILABLE');
  assert.ok(!historic.some(p=>p.action==='Idle'));
});

test('projeção distingue erro de pose, solo, inversão e escala da matriz',()=>{
  const normal=geometry(im,im,{groundY:126,guidePoints:{head:[65,25]},transform:[1,0,0,0,1,0]});
  assert.equal(normal.iou,1);
  assert.equal(normal.transformIoU,1);
  assert.equal(normal.landmarks.head.delta,'UNAVAILABLE');
  const g=geometry(im,im,{groundY:100,direction:'front_l',guideDirection:'back_r',
    guidePoints:{head:[65,25]},finalPoints:{head:[1,1]},transform:[-1,0,0,0,1,0]});
  for(const k of ['GROUND_Y','DIRECTION_CONFLICT','REFLECTION','TRANSFORM_DRIFT','JOINT_head'])assert.ok(g.issues.includes(k));
});

test('decisões independentes e bloqueios têm precedência sobre elegibilidade',()=>{
  const pair={...ref,transform:[1,0,0,0,1,0]};
  const grants={art:'APPROVED_FOR_ART',rights:'CLEARED',training:'AUTHORIZED',geometry:'VERIFIED'};
  assert.equal(classify(pair,grants).status,'ELIGIBLE_FOR_TRAINING');
  for(const k of Object.keys(grants))assert.equal(classify(pair,{...grants,[k]:undefined}).eligibleForTraining,false);
  assert.equal(classify(ref,grants).eligibleForTraining,false);
  for(const art of ['ARTISTIC_REVISION_REQUIRED','REJECTED','APPROVED_FOR_ART'])
    assert.equal(classify(pair,{art}).status,art);
  assert.equal(classify({...pair,geometry:{issues:['GROUND_Y']}},grants).status,'GEOMETRY_MISMATCH');
});

function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pair-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const root='characters/example/',art=root+'sprites/Walk/test.png',cel=root+'guide.png';
  const input={character:'example',race:'Orc',job:'Brawler',version:'v1',action:'Walk',index:0,
    direction:'front_r',files:{cel,reference3d:root+'pose.json',provenance:root+'pose.json',pixelArt:art},
    provenance:{shotId:'Walk_front_r_00'},eligibleForTraining:true,status:'ELIGIBLE_FOR_TRAINING'};
  const manifest=path.join(dir,root,'source/training-pairs.json');
  json(manifest,{schemaVersion:1,frames:[input]});
  json(path.join(dir,root+'pose.json'),{shotId:'Walk_front_r_00'});
  fs.copyFileSync(file,path.join(dir,cel));
  fs.mkdirSync(path.dirname(path.join(dir,art)),{recursive:true});
  return {dir,db:library(dir),input,manifest,art:path.join(dir,art)};
}

test('captura por slot, deduplicação, revisão imutável, exportação offline e adulteração',t=>{
  const {db,dir,art}=fixture(t);
  db.capture('example');
  assert.equal(db.list()[0].status,'RAW');
  fs.copyFileSync(file,art);
  assert.deepEqual(db.capture('example','Walk/other.png'),[]);
  const ids=db.capture('example','Walk/test.png');
  assert.deepEqual(ids,db.capture('example'));
  fs.writeFileSync(art,'alterado depois');
  const records=db.list();
  assert.equal(records.length,2);
  assert.ok(records.every(p=>!p.eligibleForTraining));
  const dest=path.join(dir,db.pack('trial').folder);
  const out=readJSON(path.join(dest,'manifest.json'));
  assert.equal(out.purpose,'CURATION_ONLY');
  assert.equal(out.trainingStarted,false);
  for(const line of fs.readFileSync(path.join(dest,'SHA256SUMS'),'utf8').trim().split('\n')){
    const [sha,f]=line.split('  ');
    assert.equal(hash(fs.readFileSync(path.join(dest,f))),sha);
  }
  assert.throws(()=>db.pack('trial'),/existente/);
  fs.writeFileSync(path.join(dir,records[0].files.cel.object),'bad');
  assert.throws(()=>db.list(),/SHA-256/);
});

test('recusa origem fora da fábrica, decisão sem evidência e alteração do registro',t=>{
  const {db,dir,input}=fixture(t);
  assert.throws(()=>db.register({...input,files:{...input.files,cel:'characters/../../bad'}}),/Origem/);
  const [key]=db.capture('example');
  json(path.join(dir,pathV1,'reviews',key,'training.json'),{decision:'AUTHORIZED'});
  assert.throws(()=>db.list(),/Decisão/);
  const entry=path.join(dir,pathV1,'records',key+'.json');
  json(entry,{...readJSON(entry),eligibleForTraining:true});
  assert.throws(()=>db.list(),/adulterado/);
});
