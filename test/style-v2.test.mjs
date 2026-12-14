import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {ROOT,readJSON,hash} from '../src/core.mjs';
import {context} from '../src/memory.mjs';
import {inherit,registryPath,resolveStyle,pixelHereStyle,toGPL} from '../src/style-profiles.mjs';
import {measureFrame} from '../src/style-audit.mjs';
import {decode} from '../src/images.mjs';

const load=()=>readJSON(path.join(ROOT,registryPath));
const archer=context({character:'OrcArcher'});
const selected=archer.styleProfiles.profiles;

test('os dois validadores verificaram os mesmos estilos publicados e a fotometria coincide',()=>{
  const dir=path.join(ROOT,'reports/style-v2');
  const local=readJSON(path.join(dir,'pixel-here-validation.json'));
  const mcp=readJSON(path.join(dir,'mcp-validation.json'));
  const idle=readJSON(path.join(dir,'audit.json')).characters[0].states.Idle;
  assert.equal(mcp.contract,'2.0.0');
  assert.deepEqual([...mcp.idle.colors].sort(),Object.keys(idle.palette).sort());
  assert.equal(mcp.idle.photometry.mean_luma_255,idle.means.luma);
  const files=fs.readdirSync(path.join(dir,'exports'),{recursive:true})
    .filter(f=>/pixel-here\.(style|reference)\.json$/.test(f))
    .map(f=>'exports/'+f.split(path.sep).join('/')).sort();
  assert.equal(files.length,17);
  for(const checks of [mcp.checks,local.files]){
    assert.deepEqual(checks.map(c=>c.file).sort(),files);
    for(const c of checks){
      const file=path.join(dir,c.file);
      assert.equal(hash(fs.readFileSync(file)),c.sha256);
      assert.deepEqual(c.warnings,[]);
      if(checks===mcp.checks) assert.equal(c.valid,true);
      else assert.equal(c.colors,readJSON(file).palette_hex.length);
    }
  }
});

test('identidade V2 resolve quatro camadas e preserva aprovação restrita',()=>{
  const a=resolveStyle(archer);
  assert.equal(a.profiles.length,4);
  assert.equal(a.rules.outline,'#0C0F12');
  assert.equal(a.rules.hair,'bald');
  assert.deepEqual(a.rules.heads,[5,5.5]);
  assert.deepEqual(a.playback.durationsMs,[400,450,500,450,400]);
  assert.ok(!a.rules.materials.includes('darkIron'));
  assert.equal(a.governance.characterStatus,'PENDING_CREATOR');
  assert.equal(a.governance.profileStatus,'candidate');
  assert.equal(a.governance.grantsApproval,false);
  const w=resolveStyle(context({character:'OrcWarrior'}));
  assert.ok(w.rules.materials.includes('darkIron'));
  assert.equal(w.governance.characterStatusScope,'style-reference-only');
  assert.equal(w.governance.gate3,'PENDING_CREATOR');
  assert.equal(w.sharedMaterials.darkIron[0],'#14141A');
  assert.equal(w.anchorVariants.darkIronRecessHex,'#181A20');
  for(const version of ['playtest-v3','playtest-v4']){
    const b=resolveStyle(context({character:'OrcBrawler',version}));
    assert.equal(b.governance.characterStatus.artistic,'VISUAL_REVIEW_REQUIRED');
    assert.equal(b.governance.characterStatus.promotionBlocked,true);
    assert.ok(b.profiles.at(-1).includes(version));
  }
});

test('rejeita ciclos, referências ausentes, sobreposição de regras, identidade e aceite forjado',()=>{
  const broken=fn=>{const db=load(); fn(db.profiles);return ()=>resolveStyle(archer,db);};
  assert.throws(broken(p=>p.at(-1).parents.push(selected.at(-1))),/Ciclo/);
  assert.throws(broken(p=>p.at(-1).parents[0]='race/orc@9'),/ausente/);
  assert.throws(broken(p=>p.at(-1).rules.outline='#FF0000'),/Conflito outline/);
  assert.throws(broken(p=>p[0].rules.flipX=true),/obrigatório/);
  assert.throws(broken(p=>p.at(-1).status='CREATOR_APPROVED'),/aprovação/);
  assert.throws(broken(p=>p.at(-1).parents[1]='job/warrior@1'),/Conflito/);
  assert.throws(broken(p=>p[1].reference.groups.skin[0]=1),/divergentes/);
  assert.throws(()=>inherit(load(),['race/orc@1','job/archer@1','job/brawler@1']),/Conflito/);
  assert.throws(()=>resolveStyle(context({character:'orc-pixellab-01'})),/compatível/);
});

test('as 27 cores são verificadas, propostas usam subconjuntos e o modo exato é separado',()=>{
  const p=resolveStyle(context({race:'orc',job:'Archer'}));
  const native=pixelHereStyle(p),ref=pixelHereStyle(p,true);
  assert.equal(ref.palette_mode,'exact_lock');
  assert.equal(ref.palette_hex.length,27);
  assert.equal(new Set(ref.palette_hex).size,27);
  assert.equal(ref.material_ramps.skin.length,6);
  assert.equal(native.palette_mode,'soft_snap');
  assert.equal(native.material_ramps.skin.length,5);
  assert.ok(native.palette_hex.length<27);
  assert.equal(native.schema_version,'2.0.0');
  assert.deepEqual(native.target_size,[128,128]);
  assert.equal(toGPL(native.palette_hex,'test').split('\n').filter(l=>/^\s*\d/.test(l)).length,native.max_colors);
  assert.equal(resolveStyle(context({job:'Archer'})).referencePalette,null);
});

test('auditoria usa imagens originais e distingue estudos, silhueta e temporização',()=>{
  const r=readJSON(path.join(ROOT,'reports/style-v2/audit.json'));
  const [w,b,v4]=r.characters;
  assert.equal(w.states.Idle.frames,20);
  assert.equal(w.states.Idle.colors,27);
  assert.equal(b.states.Idle.colors,23);
  assert.equal(v4.states.Idle.upperLeftMatches,20);
  for(const k of Object.keys(b.timing)) assert.deepEqual(b.timing[k].ms,v4.timing[k].ms);
  assert.ok(w.states.Idle.materialPct.neutral>b.states.Idle.materialPct.neutral);
  assert.ok(r.studies.some(s=>s.role==='blocked-audit-only'));
  assert.ok(r.excluded.some(s=>s.id==='orc-archer'));
  for(const c of [...r.characters,...r.studies]){
    for(const [file,digest] of Object.entries(c.inputs))
      assert.equal(hash(fs.readFileSync(path.join(ROOT,file))),digest);
    const {image}=decode(path.join(ROOT,c.frame));
    const m=measureFrame(image);
    assert.ok(m.pixels>0 && m.detailPct>0);
    assert.equal(m.lumaBins.reduce((a,b)=>a+b),m.pixels);
    assert.equal(Object.values(c.states).reduce((n,s)=>n+s.frames,0),Object.keys(c.inputs).length);
  }
});
