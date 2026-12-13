import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,hash,json,write,inside,readJSON} from '../../src/core.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const engine=readJSON(path.join(dir,'discovery.json')).doctor.repo_root;
const sources={};
const mirror=(file,rel,root=engine)=>{
  const data=fs.readFileSync(inside(root,file)),out=inside(dir,rel);
  if(fs.existsSync(out))throw Error('Snapshot existente '+rel);
  write(out,data);
  sources[rel]={source:(root===engine?'pixel-here/':'factory/')+file,sha256:hash(data)};
};
const prep='outputs/neural_refiner_exp_v1_prep/',bench=prep+'pre_training_benchmark/';
const local='outputs/local_renderer_v2_benchmark/',multi=local+'renders_multipass/';
const methods=['b1','v2','hybrid','external','anchor'];
const poses=[0,1,2,3,4].map(i=>'Idle_front_r_0'+i).concat('Defeat_front_r_04');
const audit=readJSON(path.join(ROOT,'reports/style-v2/audit.json'));
for(const pose of poses){
  const idle=pose.startsWith('Idle');
  for(const pass of ['cel_rgba','mat_id','depth_normal','object_id','ao_curv_nz','anatomy_surface'])
    mirror(multi+pose+'/'+pass+'.png','passes/'+pose+'/'+pass+'.png');
  const f=pose+'.png';
  const files=[local+'b1_cpu/'+f,bench+(idle?'idle_seq_local_v2':'local_v2_cpu')+'/'+f,
    bench+(idle?'idle_seq_b2_v10':'b2_local_v10_prev')+'/'+f];
  files.forEach((file,i)=>mirror(file,'native/'+methods[i]+'/'+f));
  for(const [i,key] of [[0,'anchor'],[1,'external']]){
    const hits=Object.keys(audit.characters[i].inputs).filter(k=>k.endsWith('/orc_'+f.toLowerCase()));
    if(hits.length!==1)throw Error(f);
    mirror(hits[0],'native/'+key+'/'+f,ROOT);
    if(sources['native/'+key+'/'+f].sha256!==audit.characters[i].inputs[hits[0]])throw Error('Hash divergente');
  }
}
for(const f of ['Idle_front_r_00.png','Defeat_front_r_04.png']){
  mirror(bench+'b1_cpu/'+f,'repeat/b1/'+f);
  mirror(local+'local_v2_cpu/'+f,'repeat/v2/'+f);
  mirror(bench+'blender_cel_raw/'+f,'repeat/cel/'+f);
}
for(const f of [multi+'render_manifest.json',multi+'blender_job.json',prep+'experiment_v1_protocol.json',
  local+'benchmark_v2_report.json','models/core/pixelhere_local_v10/training_manifest.json'])
  mirror(f,'sources/'+path.basename(f));
for(const f of ['config/master-materials.json','characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl',
  'characters/orc-brawler/playtest-v3/evidence/provenance.json','recipes/races/orc.candidate.json',
  'reports/style-v2/exports/universe-tactics@1__race-orc@1__job-brawler@1__character-orc-brawler-playtest-v3@1/profile.json'])
  mirror(f,'sources/'+path.basename(f),ROOT);
for(const tile of ['courtyard','grass','mud','ice'])mirror('references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_'+tile+'_a.png','floors/'+tile+'.png',ROOT);
const files=['src/pixel_here/supervised/experiment_prep.py','src/pixel_here/chassis3d/verniz.py','models/core/pixelhere_local_v10/pytorch_lora_weights.safetensors','datasets/training_exports/v10_variety/metadata.jsonl'];
const inventory=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(inside(engine,f)))]));
const meta=fs.readFileSync(inside(engine,files.at(-1)),'utf8').trim().split(/\r?\n/);
json(path.join(dir,'sources.json'),{sources,inventory,metadata:{rows:meta.length,namedMatches:meta.filter(l=>/orc.?brawler|tacticsrpg/i.test(l)).length},methods,poses});
