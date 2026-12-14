import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual as same} from 'node:util';
import {ROOT, hash, inside, readJSON, canonicalPackageTreeSha256, files, slash, write} from './core.mjs';
import {decode} from './images.mjs';
import {GUARDRAIL_PROFILES} from './guardrails.mjs';

export const registryPath = 'config/style-v2/profiles.json';
const load = p => readJSON(inside(ROOT,p));
const key = p => p.id+'@'+p.version;
const kind = p => p.id.split('/')[0];
const additive = new Set(['checks','materials','signals','variation','individual','face']);
const types = ['UniverseStyleProfile','RaceStyleProfile','JobStyleProfile','CharacterStyleProfile'];

export function profileLinks(race,job,character,version) {
  const registry = load(registryPath);
  const wanted = ['universe/tactics','race/'+race,'job/'+job,'character/'+character+'/'+version];
  const profiles = wanted.map(id => registry.profiles.filter(p=>p.id===id).sort((a,b)=>b.version-a.version)[0]).filter(Boolean);
  return {registry:registryPath,schemaVersion:registry.schemaVersion,profiles:profiles.map(key)};
}

// Resolve a diamond once. A child can add signals, but cannot silently replace an ancestor.
export function inherit(registry, requested) {
  if (registry.schemaVersion!==2 || !requested.length) throw Error('Perfil V2 ausente.');
  const lookup = new Map(), visiting=new Set(), done=new Set(), chain=[];
  for(const p of registry.profiles) {
    if(p.schemaVersion!==2 || !/^(universe|race|job|character)\/[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(p.id) ||
       !Number.isSafeInteger(p.version) || p.version<1 ||
       !types.includes(p.type) || p.type.toLowerCase()!==kind(p)+'styleprofile' ||
       !Array.isArray(p.parents) || !p.rules || !Array.isArray(p.sources) ||
       Object.keys(p).some(k=>!['schemaVersion','version','type','id','parents','rules','sources','character','build','reference'].includes(k)))
      throw Error('Contrato ou aprovação indevida em '+p.id);
    if(lookup.has(key(p))) throw Error('Perfil duplicado '+key(p));
    lookup.set(key(p),p);
  }
  function visit(k) {
    if(done.has(k)) return;
    if(visiting.has(k)) throw Error('Ciclo de perfis em '+k);
    const p=lookup.get(k);
    if(!p) throw Error('Perfil ou versão ausente '+k);
    visiting.add(k);
    p.parents.forEach(visit);
    const expected={universe:[],race:['universe'],job:['universe'],character:['race','job']};
    if(!same(p.parents.map(parent=>kind(lookup.get(parent))),expected[kind(p)]))
      throw Error('Herança incompatível em '+k);
    visiting.delete(k);
    done.add(k);
    chain.push(p);
  }
  requested.forEach(visit);
  const rules={}, origins={}, seen=new Map();
  for(const p of chain) {
    if(seen.has(p.type)) throw Error('Conflito de perfis '+key(p)+' e '+seen.get(p.type));
    seen.set(p.type,key(p));
    if(p.reference && kind(p)!=='race') throw Error('Paleta de referência fora da raça.');
    if(kind(p)==='character' && p.id!=='character/'+p.character+'/'+p.build) throw Error('Identidade divergente.');
    for(const [name,value] of Object.entries(p.rules)) {
      if(!/^[a-z][A-Za-z0-9]*$/.test(name) || /approv|status|gate3|promotion|authoriz/i.test(name))
        throw Error('Regra não pode conceder aprovação: '+name);
      if(additive.has(name)){
        if(!Array.isArray(value) || value.some(v=>typeof v!=='string')) throw Error('Lista inválida '+name);
        rules[name]=[...new Set([...(rules[name]??[]),...value])];
      } else if(Object.hasOwn(rules,name) && !same(value,rules[name])) {
        throw Error('Conflito '+name+' entre '+origins[name].join(', ')+' e '+key(p)+'. Preserve o perfil superior e revise a proposta.');
      } else rules[name]=value;
      (origins[name]??=[]).push(key(p));
    }
  }
  return {chain,rules,origins};
}

export function warriorRoot() {
  const id=load('config/golden-lineup.json').calibrationPolicy.soleApprovedCharacterAnchorId;
  const anchor=load('config/frozen-anchors.json').anchors[id];
  const root=inside(ROOT,anchor.stagingRoot+'/Assets/Resources/Characters/'+anchor.runtimeVisualId);
  if(id!=='orc-v1.guardrails-v11' || anchor.styleReferenceApproval.status!=='CREATOR_APPROVED' ||
     canonicalPackageTreeSha256(root).packageTreeSha256!==anchor.packageTreeSha256)
    throw Error('Âncora V11 divergente. Não exportar.');
  return {id,anchor,root};
}

export function orcPalette(ref,root) {
  const data=fs.readFileSync(inside(ROOT,ref.gpl),'utf8');
  const inventory=load('characters/orc-brawler/playtest-v3/history.json').inventory;
  if(hash(data)!==inventory['evidence/OrcWarrior_v11.gpl']) throw Error('GPL V11 alterada em relação ao inventário V3.');
  const rgb=data.split(/\r?\n/).filter(line=>/^\s*\d/.test(line)).map(line=>line.trim().split(/\s+/).slice(0,3).map(Number));
  const colors=rgb.map(c=>'#'+Buffer.from(c).toString('hex').toUpperCase());
  const frames=files(path.join(root,'Idle')).filter(f=>f.endsWith('.png'));
  const observed=new Set();
  for(const file of frames){
    const {image}=decode(file);
    for(let i=0;i<image.data.length;i+=4) if(image.data[i+3]) observed.add('#'+image.data.subarray(i,i+3).toString('hex').toUpperCase());
  }
  if(frames.length!==20 || colors.length!==27 || observed.size!==27 || !same(observed,new Set(colors)) ||
     !same(Object.values(ref.groups).flat().sort((a,b)=>a-b),colors.map((_,i)=>i)))
    throw Error('GPL ou famílias divergentes do Idle V11.');
  const pick=indices=>indices.map(i=>colors[i]);
  const ramps=Object.fromEntries(Object.entries(ref.groups).map(([k,v])=>[k,pick(v)]));
  if(!ref.productionSkin.every(i=>ref.groups.skin.includes(i)) || ![4,5].includes(new Set(ref.productionSkin).size))
    throw Error('Seleção de pele fora da rampa racial.');
  return {source:ref.gpl,colors,ramps,shadows:pick(ref.shadowIndices),suggestedSkin:pick(ref.productionSkin),requireAll:false};
}

export function resolveStyle(ctx,registry=load(registryPath)) {
  const links=ctx.styleProfiles;
  const {chain,rules,origins}=inherit(registry,links.profiles);
  const master=load('config/master-materials.json'), idle=load('config/idle-art-standard-v1.json');
  const {id,anchor,root}=warriorRoot();
  const foundation={outline:master.rules.canonicalOutlineInk,canvas:[128,128],groundY:126,outlinePx:1,
    light:'screen-top-left',lightDeg:45,pitchDeg:[35,40],flipX:false,idle:idle.id,visibility:'attack-only-v1',
    animation:'3D-headless',finish:'aseprite',alpha:[0,255],views:['front_r','front_l','back_r','back_l']};
  for(const [k,v] of Object.entries(foundation)) if(!same(rules[k],v)) throw Error('Conflito com contrato obrigatório: '+k);
  const race=chain.find(p=>kind(p)==='race'), job=chain.find(p=>kind(p)==='job');
  const character=chain.find(p=>kind(p)==='character');
  if(ctx.character?.blocked || (ctx.character && !character) ||
    (ctx.race && race?.id!=='race/'+ctx.race.id) || (ctx.job && job?.id!=='job/'+ctx.job.id) ||
    (character && (ctx.character?.id!==character.character || ctx.production.version!==character.build)))
    throw Error('Sem perfil V2 compatível para a seleção. Não herdar outro personagem.');
  const ref=race?.reference;
  if(race?.id==='race/orc'){
    const slot=load('config/golden-lineup.json').triadSlots.find(x=>x.packageId===id);
    if(ref?.packageId!==id || !same(rules.heads,slot.targetHeads) || !same(rules.usefulHeight,slot.targetHeightPx) ||
      rules.body!==slot.bodyCategory || rules.skin!=='olive' || rules.hair!=='bald') throw Error('Conflito com padrão Orc. Consultar orc-standard.');
  }
  const palette=ref ? orcPalette(ref,root) : null;
  const selected=rules.materials.map(name=>{
    if(!Object.hasOwn(master.ramps,name)) throw Error('Material desconhecido '+name);
    return master.ramps[name];
  });
  const productionColors=[...new Set([rules.outline,...(palette?.suggestedSkin??[]),
    ...(selected.length ? selected.flat() : master.pixellabBasePalette)])];
  if(productionColors.length>master.rules.maxColorsByKind.character) throw Error('Limite de cores excedido.');
  const sources=[...new Set([registryPath,'config/frozen-anchors.json',...chain.flatMap(p=>p.sources)])]
    .map(file=>({file,sha256:hash(fs.readFileSync(inside(ROOT,file)))}));
  const examples=ctx.candidates.filter(c=>!c.blocked && registry.profiles.some(p=>p.character===c.id))
    .map(c=>({id:c.id,version:c.current,status:c.status,pending:c.pending,
      scope:c.id===anchor.characterId?'style-reference-only':'candidate'}));
  return {schemaVersion:2,profiles:chain.map(key),rules,origins,sources,
    governance:{profileStatus:'candidate',styleAnchor:id,styleApproval:anchor.styleReferenceApproval,
      anchorTreeSha256:anchor.packageTreeSha256,anchorGate3:anchor.gate3PlayModeEvidence.status,
      character:ctx.character?.id??null,characterStatusScope:ctx.character?.id===anchor.characterId?'style-reference-only':'candidate',
      characterStatus:ctx.production?.status??null,gate3:ctx.production?.gate3?.status??ctx.production?.status?.gate3PlayMode??'UNAVAILABLE',
      recipeVersions:{race:ctx.recipes.race?.active?.version??null,job:ctx.recipes.job?.active?.version??null},
      examples:character?[]:examples,grantsApproval:false,grantsTraining:false},
    playback:idle.requiredPlayback,referencePalette:palette,sharedMaterials:master.ramps,
    anchorVariants:master.declaredAnchorVariants[id],productionColors,selection:'suggested-subset'};
}

export function toGPL(colors,name) {
  return ['GIMP Palette','Name: '+name,'Columns: 8','# Character Factory V2',
    ...colors.map(h=>[...Buffer.from(h.slice(1),'hex')].map(v=>String(v).padStart(3)).join(' ')+'\t'+h)].join('\n')+'\n';
}

export function pixelHereStyle(profile,reference=false) {
  const {rules,referencePalette:palette,sharedMaterials}=profile;
  if(reference && !palette) throw Error('Sem referência racial.');
  const colors=reference?palette.colors:profile.productionColors;
  const materialNames=rules.materials.length ? rules.materials : Object.keys(sharedMaterials);
  const ramps=Object.fromEntries(materialNames.map(name=>[name,sharedMaterials[name].filter(c=>colors.includes(c))])
    .filter(([,colors])=>colors.length));
  if(palette) ramps.skin=palette.suggestedSkin;
  const id=profile.profiles.at(-1).replace(/[/@]/g,'-')+'-'+hash(JSON.stringify(profile.profiles)).slice(0,10);
  return {schema_version:'2.0.0',profile_id:reference?'orc-idle-v11-reference':'tactics-'+id,
    name:reference?'OrcWarrior V11 Idle':'TacticsRPG • '+id,audit_profile:'tactics-128',
    target_size:rules.canvas,ground_y:rules.groundY,outline_hex:rules.outline,
    max_colors:colors.length,palette_mode:reference?'exact_lock':'soft_snap',palette_hex:colors,
    material_ramps:reference?palette.ramps:ramps,require_top_left_light:true,
    lighting_direction:[-0.64,0.62,-0.23],max_saturation_budget:GUARDRAIL_PROFILES.character.maxAvgSat};
}

export function exportStyle(profile) {
  const dest=inside(ROOT,'reports/style-v2/exports/'+profile.profiles.map(p=>p.replaceAll('/','-')).join('__'));
  const save=(file,content)=>write(inside(ROOT,path.join(dest,file)),content);
  save('profile.json',JSON.stringify(profile,null,2)+'\n');
  save('pixel-here.style.json',JSON.stringify(pixelHereStyle(profile),null,2)+'\n');
  if(profile.referencePalette)
    save('pixel-here.reference.json',JSON.stringify(pixelHereStyle(profile,true),null,2)+'\n');
  if(profile.referencePalette) save('idle-v11.gpl',fs.readFileSync(inside(ROOT,profile.referencePalette.source)));
  save('suggested.gpl',toGPL(profile.productionColors,'TacticsRPG V2'));
  const template={tool:'masterize_external_art',arguments:{input_path:'INPUT_ABSOLUTE_PNG',out_dir:'NEW_OUTPUT_DIRECTORY',
    mode:'single',target_size:profile.rules.canvas[0],ground_y:profile.rules.groundY,
    max_colors:profile.productionColors.length,reference_palette_path:'ABSOLUTE_SUGGESTED_GPL',
    auto_relight_mirror:false,pack_aseprite:false}};
  save('pixel-here.template.json',JSON.stringify(template,null,2)+'\n');
  return {folder:slash(path.relative(ROOT,dest)),profiles:profile.profiles,cloudCalls:'none'};
}
