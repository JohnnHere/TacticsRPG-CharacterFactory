import fs from 'node:fs';
import {ROOT,inside,readJSON,hash} from './core.mjs';
import {decode} from './images.mjs';
import {brawlerProjection} from './pair-geometry.mjs';

export function historicalPairs(){
  const base='characters/orc-brawler/playtest-v3/',ev=base+'evidence/',bl=ev+'blender/';
  const read=f=>readJSON(inside(ROOT,f));
  const inventory=read(base+'history.json').inventory;
  for(const [f,digest] of Object.entries(inventory)){
    if(hash(fs.readFileSync(inside(ROOT,base+f)))!==digest) throw Error('Inventário V3 divergente em '+f);
  }
  const records=[],excluded=[];
  for(const [frame,key] of Object.entries(read(bl+'timeline.json'))){
    const [,action,direction,num]=key.match(/^(\w+?)_((?:front|back)_[rl])_(\d+)$/);
    const index=Number(num),walk=action==='Walk',attack=action==='AttackUnarmed',defeat=action==='Defeat';
    const skip=action==='Idle'?'base reused':defeat&&index===0?'Hit F03 reused':
      (attack||action==='Hit')&&[0,4].includes(index)?'Idle reused':null;
    if(skip){excluded.push({key,reason:skip});continue;}
    const surgical=attack&&direction==='front_r';
    const prior=ev+'prior/anim_surgical_attack_unarmed_v3/';
    const folder=surgical?prior+'guides_3d/mode1_3d_b1/renders_3d/':bl+'guides/Walk_'+direction+'/';
    const shotId=surgical?'attack_unarmed_front_r_'+num:key;
    const manifest=folder+'render_manifest.json',render=read(manifest);
    const shots=render.shots.filter(s=>s.id===shotId);
    if(shots.length!==1||shots[0].view!==direction) throw Error('Guia ambíguo '+key);
    const shot=shots[0],prefix=folder+shotId+'/',cel=prefix+'cel_rgba.png';
    const family=walk?'walk':'actions';
    const final=base+'package/'+action+'/orc_'+(attack?'unarmed':action.toLowerCase())+'_'+direction+'_'+num+'.png';
    if(!inventory[final.slice(base.length)]||!inventory[cel.slice(base.length)]) throw Error('Sem origem '+key);
    const files={reference3d:surgical?manifest:bl+'OrcBrawler.blend',cel,
      skeleton:surgical?undefined:manifest,mask:cel,pixelArt:final,palette:ev+'OrcWarrior_v11.gpl',
      provenance:ev+'provenance.json',recipe:ev+'recipe/tools/brawler_playtest.py',
      master:base+'masters/'+action+'.aseprite',renderManifest:manifest,
      raw:surgical?prior+'nano_banana_attack_v3_3x2_raw.png':ev+'nano/'+direction+'_'+family+'_raw.png'};
    if(surgical) Object.assign(files,{depth:prefix+'depth_normal.png',normals:prefix+'depth_normal.png',
      materialIds:prefix+'mat_id.png',intermediate:prior+'shielded_attack_unarmed/OrcBrawler_AttackUnarmed_'+num+'.png'});
    else Object.assign(files,{timeline:bl+'timeline.json',sheet:ev+'nano/'+direction+'_'+family+'_3d.png'});
    const corrections=attack&&((direction==='front_l'&&index===2)||(direction==='back_l'&&[2,3].includes(index)));
    records.push({character:'orc-brawler',race:'Orc',job:'Brawler',version:'playtest-v3',
      action,direction,index,files,groundY:126,guideDirection:shot.view,
      guidePoints:brawlerProjection(shot,render.camera,decode(inside(ROOT,cel)).image.width),
      provenance:{shotId,tool:'Nano Banana',timelineFrame:surgical?'UNAVAILABLE':Number(frame),
        source:surgical?'surgical-v3':'sheet',sheetCell:surgical?'UNAVAILABLE':walk||attack?index:defeat?7+index:3+index,
        correction:corrections?'Ver retouch na receita. Braçadeira ou ombreira e tira corrigidas.':'UNAVAILABLE',
        depthChannels:surgical?'B depth, RG normal XY':'UNAVAILABLE',maskChannel:'alpha'}});
  }
  const ar='characters/orc-archer/v1/C01/';
  records.push({character:'orc-archer',race:'Orc',job:'Archer',version:'v1',action:'Concept',direction:'front_r',
    index:'UNAVAILABLE',files:{reference3d:ar+'molde.blend',cel:ar+'molde.png',mask:ar+'molde.png',
      skeleton:ar+'reopen.json',pose:ar+'pose.json',raw:ar+'nano_raw.jpg',preview:ar+'nano_raw.png',
      provenance:ar+'nano.txt',sheet:ar+'guia/ref_anchor_1views_1x.png'},
    provenance:{shotId:'C01',source:'concept',tool:'Nano Banana',maskChannel:'alpha',
      divergence:'Abas, tira central, fivela e dedos divergentes registrados no nano.txt. Sem quadro runtime.'}});
  return {records,excluded};
}
