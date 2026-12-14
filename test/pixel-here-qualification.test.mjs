import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,readJSON,hash} from '../src/core.mjs';
import {decode} from '../src/images.mjs';

const dir=path.join(ROOT,'experiments/pixel-here-v2');
const read=f=>readJSON(path.join(dir,f+'.json'));
const m=read('mcp'),c=read('controls'),r=read('rig');
const ms=[400,450,500,450,400];
const digest=f=>hash(fs.readFileSync(path.join(dir,f)));
const original=f=>path.join(ROOT,'dist',f.split('/dist/')[1]);

test('MCP registrado diferencia contratos planos e hierárquicos',()=>{
  assert.equal(m.get_capabilities.v.contract_schema_version,'2.0.0');
  assert.ok(m.ready.v.valid && m.mappedSpec.v.valid);
  assert.equal(m.validate_style_profile.v.valid,false);
  assert.equal(m.styled0.v.outputs[0].materials_applied.skin.mapped_to,'global_palette');
  for(let i=0;i<5;i++){
    const out=m['mapped'+i].v.outputs[0];
    assert.equal(out.materials_applied.skin.mapped_to,'skin');
    assert.equal(out.sha256,digest('mapped/0'+i+'.png'));
    const src=decode(path.join(dir,'retarget/blender_eval/renders_3d/idle_combat_front_r_0'+i+'/cel_rgba.png')).image;
    const dst=decode(path.join(dir,'mapped/0'+i+'.png')).image;
    const alpha=image=>image.data.filter((_,j)=>j%4===3);
    const before=alpha(src),after=alpha(dst);
    assert.equal(before.filter((a,j)=>a!==after[j]).length,[261,215,240,258,218][i]);
    assert.deepEqual(before.map(a=>a?255:0),after);
  }
});

test('controles distinguem repetição de pose e clipe real',()=>{
  function distinct(pattern){
    return new Set(ms.map((_,i)=>hash(decode(path.join(dir,pattern+i+'.png')).image.data))).size;
  }
  assert.equal(distinct('guides/guides/guide_Idle_front_r_0'),1);
  assert.equal(distinct('retarget/blender_eval/guides/guide_idle_combat_front_r_0'),5);
  assert.equal(distinct('control/frames/ProbeOrc_Idle_front_r_0'),5);
  assert.ok(r.retarget.v.blend_verification.verified_reopen);
  assert.deepEqual(r.retarget.v.animation_spec.durations_ms,ms);
  assert.equal(r.retarget.v.source_clip_id,m.idle.v.summary.clip_id);
});

test('auditoria retrospectiva cobre as 52 sequências e os hashes originais',()=>{
  const a=readJSON(path.join(ROOT,'reports/style-v2/audit.json'));
  for(const [index,id] of ['W11','B3'].entries()){
    const clips=read(id),ref=a.characters[index];
    assert.equal(clips.length,index?20:32);
    const seen=new Set();
    for(const {k,args,frames,metrics} of clips){
      assert.deepEqual(args.durations_ms,ref.timing[k].ms);
      assert.equal(frames,metrics.length);
      assert.equal(frames,args.input_source.length);
      args.input_source.forEach(f=>{
        const key='dist/'+f.split('/dist/')[1];
        assert.equal(hash(fs.readFileSync(original(f))),ref.inputs[key]);
        seen.add(key);
      });
    }
    assert.equal(seen.size,Object.keys(ref.inputs).length);
  }
  for(const id of ['band2','shoulder'])
    assert.equal(m[id].v.identity_observations[0].status,'UNCERTAIN_INSUFFICIENT_EVIDENCE');
});

test('aviso temporal e falha de imagem sobrevivem à comparação dos controles',()=>{
  assert.equal(m.master.v.audit.status,'FAIL');
  assert.equal(m.temporal.v.status,'WARNING');
  for(const [master,qa] of [[c.exact,c.qaExact],[c.control,c.qaControl]]){
    assert.ok(master.v.aseprite.round_trip_ok && master.v.aseprite.rgba_exact_match);
    assert.deepEqual(master.v.aseprite.durations_ms,ms);
    assert.equal(master.v.audit.status,'WARNING');
    assert.equal(qa.v.status,'PASS');
    assert.equal(qa.v.frame_metrics.length,5);
    assert.ok(qa.v.frame_metrics.every(f=>f.skeleton_3d_alignment && !f.chromatic.foreign_colors_count));
  }
});

test('confere arquivos, ZIP e lacuna temporal nos bundles históricos',()=>{
  for(const [folder,job] of [['clean',m.clean],['control-bundle',c.finalBundle],['structured',read('structured')]]){
    const inv=read(folder+'/hashes');
    assert.equal(digest(folder+'/production_bundle.json'),job.v.manifest_sha256);
    assert.equal(digest(folder+'/hashes.json'),job.v.artifacts.hashes_sha256);
    assert.equal(Object.keys(inv.files_sha256).length,job.v.file_count);
    for(const [f,h] of Object.entries(inv.files_sha256)) assert.equal(digest(folder+'/'+f),h);
    const zip=folder+'/'+path.win32.basename(job.v.artifacts.zip_archive);
    assert.equal(digest(zip),fs.readFileSync(path.join(dir,zip+'.sha256'),'utf8').split(' ')[0]);
  }
  const key='front_r/Idle';
  assert.deepEqual(read('structured/production_bundle').clips[key].durations_ms,[]);
  assert.deepEqual(read('structured/package/factory-manifest').clips[key].durationsMs,ms);
  assert.equal(read('structured').v.masters_count,1);
  assert.equal(m.clean.v.audit_status,'FAIL');
});
