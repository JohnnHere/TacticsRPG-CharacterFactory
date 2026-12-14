import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {ROOT, files, hash, readJSON} from '../src/core.mjs';

function invoke(root,...args) {
  return spawnSync(process.execPath,[path.join(root,'src/cli.mjs'),...args],{cwd:os.tmpdir(),encoding:'utf8'});
}
function query(root,...args) {
  const result=invoke(root,...args);
  assert.equal(result.status,0,result.stderr);
  return JSON.parse(result.stdout);
}

test('retomadas em processos independentes distinguem âncora, playtest e conceito',()=>{
  const archer=path.join(ROOT,'characters/orc-archer');
  const snapshot=()=>files(archer).map(p=>[p,hash(fs.readFileSync(p))]);
  const before=snapshot();
  const b=query(ROOT,'production-resume','--character','OrcBrawler');
  assert.equal(b.production.version,'playtest-v4');
  assert.equal(b.production.status.promotionBlocked,true);
  assert.equal(b.production.status.gate3PlayMode,'PENDING_CREATOR');
  assert.ok(b.references.every(r=>r.available));
  assert.ok(b.lessons.every(l=>l.available));
  assert.ok(b.production.provenance.decision.includes('coque'));
  const v3=query(ROOT,'context','--character','orc-brawler','--version','playtest-v3');
  assert.equal(v3.production.packageId,'orc-brawler.playtest-v3');
  assert.equal(v3.production.pixelHere.version,'UNAVAILABLE');
  assert.equal(v3.lessons.find(l=>l.id==='soco').projection.length,5);
  const ar=query(ROOT,'production-resume','--character','OrcArcher');
  assert.equal(ar.production.pending,'representative');
  assert.equal(ar.production.lastGate,'base');
  assert.deepEqual(ar.production.currentApprovals,['concept','base']);
  assert.equal(ar.production.status,'ARTISTIC_REVISION_REQUIRED');
  assert.ok(ar.production.artifacts.some(a=>a.path.endsWith('nano_raw.png')));
  assert.ok(ar.production.pixelHere.used.includes('prepare_reference_guide'));
  assert.equal(ar.recipes.race.candidate.status,'candidate');
  assert.equal(ar.recipes.race.active,null);
  const w=query(ROOT,'production-status','--character','OrcWarrior');
  assert.equal(w.production.style.status,'CREATOR_APPROVED');
  assert.equal(w.production.gate3.status,'PENDING_CREATOR');
  assert.deepEqual(snapshot(),before);
});

test('contexto por raça e Job, busca insensível a acentos e origem das medições',()=>{
  const orcs=query(ROOT,'context','--race','Orc');
  assert.ok(orcs.candidates.every(x=>x.race==='orc'));
  assert.ok(orcs.candidates.some(x=>x.id==='orc-brawler'));
  const jobs=query(ROOT,'context','--job','Archer');
  assert.ok(jobs.candidates.some(x=>x.id==='undead-01'));
  assert.ok(jobs.candidates.every(x=>x.job==='archer'));
  assert.equal(query(ROOT,'lessons-search','--query','braco','--confidence','hypothesis')[0].id,'encurtamento');
  const luma=query(ROOT,'lessons-search','--query','luminosidade')[0];
  assert.deepEqual(luma.measurements.meanLuma255.Idle,[43.399,43.37]);
  assert.notEqual(invoke(ROOT,'context','--character','../missing').status,0);
  assert.notEqual(invoke(ROOT,'context','--character','orc-brawler','--version','v9').status,0);
});

test('impedimentos técnicos e fronteira de promoção não concedem exceção',()=>{
  const check=(operation,name,...args)=>query(ROOT,'conflict-check','--character',name,'--operation',operation,...args);
  for(const result of [check('promotion','orc-brawler'),
      check('import','orc-v1'),check('import','orc-archer','--provider','A4'),check('prepare','orc-pixellab-01')]){
    assert.equal(result.status,'BLOCKED');
    assert.equal(result.token,null);
    assert.ok(result.source && result.impact && result.alternative);
  }
});

test('registro isolado, consulta automática e confirmação vinculada ao escopo', t=>{
  fs.mkdirSync(path.join(ROOT,'tmp'),{recursive:true});
  const root=fs.mkdtempSync(path.join(ROOT,'tmp/memory-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const name of ['src','catalogs','config','memory','docs','references','AGENTS.md']){
    fs.cpSync(path.join(ROOT,name),path.join(root,name),{recursive:true});
  }
  fs.mkdirSync(path.join(root,'characters'));
  const run=(...args)=>query(root,...args);
  const name='fixture-orc';
  const create=['--id',name,'--race','Orc','--job','Archer'];
  const change=['--deviation','orc-standard','--change','pele azul'];
  const scope=['--operation','new',...create,...change];
  const check=run('conflict-check',...scope);
  assert.equal(check.status,'CONFIRMATION_REQUIRED');
  assert.notEqual(invoke(root,'new',...create,...change).status,0);
  assert.equal(fs.existsSync(path.join(root,'characters',name)),false);
  const record=['exception-record',...scope,'--decision','confirmed','--reviewer','TEST','--evidence','synthetic only'];
  assert.notEqual(invoke(root,...record,'--confirm','wrong').status,0);
  run(...record,'--confirm',check.token);
  assert.equal(run('conflict-check',...scope).status,'CONFIRMED_FOR_SCOPE');
  assert.notEqual(invoke(root,'conflict-check',...scope,'--version','v2').status,0);
  assert.equal(run('conflict-check',...scope.slice(0,-1),'tons de cinza').status,'CONFIRMATION_REQUIRED');
  const created=invoke(root,'new',...create,...change);
  assert.equal(created.status,0,created.stderr);
  const handoff=readJSON(path.join(root,'characters',name,'handoff/production-context.json'));
  assert.equal(handoff.records.at(-1).kind,'exception');
  assert.equal(handoff.production.lastGate,null);
  run('memory-add','--character',name,'--kind','problem','--source','AGENTS.md','--text','teste isolado','--confidence','hypothesis');
  assert.equal(run('lessons-search','--query','teste isolado').length,1);
  assert.equal(run('production-resume','--character',name).records.length,2);
  const missing = run('conflict-check','--operation','prepare','--character',name,'--purpose','animation');
  assert.equal(missing.status,'BLOCKED');
  assert.equal(missing.rule,'concept');
  assert.equal(missing.token,null);
  assert.ok(missing.source && missing.impact && missing.alternative);
  assert.equal(run('conflict-check','--operation','prepare','--id',name,...change).status,'CONFIRMATION_REQUIRED');
  run('exception-record',...scope,'--decision','rejected','--reviewer','TEST','--evidence','revogado','--confirm',check.token);
  assert.equal(run('conflict-check',...scope).status,'CONFIRMATION_REQUIRED');
  for(const version of ['playtest-v3','playtest-v4']){
    const file='characters/orc-brawler/'+version+'/history.json';
    fs.cpSync(path.join(ROOT,file),path.join(root,file));
  }
  const revision=['--character','orc-brawler','--operation','prepare',...change];
  const v3=run('conflict-check',...revision,'--version','playtest-v3');
  run('exception-record',...revision,'--version','playtest-v3','--decision','confirmed','--reviewer','TEST',
    '--evidence','synthetic only','--confirm',v3.token);
  assert.equal(run('conflict-check',...revision,'--version','playtest-v4').status,'CONFIRMATION_REQUIRED');
});
