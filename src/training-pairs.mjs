import fs from 'node:fs';
import path from 'node:path';
import {ROOT,inside,hash,readJSON,json,write,files,slash,id} from './core.mjs';
import {decode} from './images.mjs';
import {geometry,missing as NA} from './pair-geometry.mjs';
import {historicalPairs} from './pair-history.mjs';
import {pairPanel} from './pair-panel.mjs';

const root='library/training-pairs/v1';
const roles='reference3d cel depth normals materialIds skeleton mask pixelArt palette provenance master raw preview recipe renderManifest pose timeline sheet intermediate'.split(' ');
const digest=f=>hash(fs.readFileSync(f));
const encoded=o=>JSON.stringify(o,null,2)+'\n';
const token=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(s);
const ensure=(ok,msg)=>{if(!ok) throw Error(msg);};
const decisions={art:['APPROVED_FOR_ART','ARTISTIC_REVISION_REQUIRED','REJECTED'],geometry:['VERIFIED','GEOMETRY_MISMATCH'],
  rights:['CLEARED','DENIED'],training:['AUTHORIZED','DENIED']};

export function classify(pair,review={}){
  const blockers=[];
  for(const k of ['reference3d','cel','skeleton','mask','pixelArt','palette','provenance'])
    if(!pair.files[k]||pair.files[k]===NA) blockers.push('missing:'+k);
  const raw=pair.geometry===NA||pair.index===NA||pair.action==='Concept';
  const mismatch=!raw&&(pair.geometry.issues.length>0||review.geometry==='GEOMETRY_MISMATCH');
  if(raw) blockers.push('incomplete');
  if(mismatch) blockers.push('geometry-mismatch');
  if(review.geometry!=='VERIFIED') blockers.push('geometry-unverified');
  if(!Array.isArray(pair.transform)) blockers.push('transform-unknown');
  if(review.art!=='APPROVED_FOR_ART') blockers.push('art-not-approved');
  if(review.rights!=='CLEARED') blockers.push('rights-not-cleared');
  if(review.training!=='AUTHORIZED') blockers.push('training-not-authorized');
  const status=review.art==='REJECTED'?'REJECTED':raw?'RAW':mismatch?'GEOMETRY_MISMATCH':
    review.art==='ARTISTIC_REVISION_REQUIRED'?review.art:!blockers.length?'ELIGIBLE_FOR_TRAINING':
    review.art==='APPROVED_FOR_ART'?review.art:'PENDING_REVIEW';
  return {status,eligibleForTraining:!blockers.length,blockers,
    approval:review.art??'PENDING_REVIEW',usageRights:review.rights??NA,
    trainingAuthorization:review.training??'NOT_AUTHORIZED',geometryReview:review.geometry??NA};
}

function immutable(file,data){
  if(fs.existsSync(file)) ensure(digest(file)===hash(data),'Registro imutável divergente '+file);
  else {fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data,{flag:'wx'});}
}

export function library(base=ROOT){
  const at=f=>inside(base,f),loc=f=>at(root+'/'+f);
  const source=f=>{
    ensure(typeof f==='string'&&!path.isAbsolute(f)&&!f.includes('\\')&&!f.includes(':')&&
      !f.split('/').some(p=>['','.','..'].includes(p))&&/^(characters|config|experiments|dist|references|reports)\//.test(f),
      'Origem inválida '+f);
    return at(f);
  };
  function register(input,archive=true){
    const {character,race,job,version,action,direction,index,files:paths,provenance}=input;
    ensure([character,race,job,version,action].every(token)&&/^(front|back)_[lr]$/.test(direction)&&
      (Number.isSafeInteger(index)&&index>=0||index===NA&&!paths.pixelArt),'Identidade TrainingPair inválida');
    ensure([paths.reference3d,paths.cel,paths.provenance].every(f=>f&&f!==NA)&&token(provenance?.shotId)&&
      Object.keys(paths).every(k=>roles.includes(k)),'Exige guia, origem e shotId explícitos');
    const assets={};
    for(const role of roles){
      const f=paths[role];
      if(!f||f===NA){assets[role]=NA;continue;}
      const data=fs.readFileSync(source(f)),sha256=hash(data);
      const object=archive?root+'/objects/'+sha256:f;
      if(archive) immutable(at(object),data);
      assets[role]={path:f,object,sha256,bytes:data.length};
    }
    const get=role=>decode(at(assets[role].object)).image;
    const transform=input.transform??NA;
    if(transform!==NA) ensure(Array.isArray(transform)&&transform.length===6&&transform.every(Number.isFinite)&&
      Math.abs(transform[0]*transform[4]-transform[1]*transform[3])>1e-9,'Transformação afim inválida');
    const geom=assets.pixelArt===NA?NA:geometry(get('cel'),get('pixelArt'),input);
    const core={schemaVersion:1,type:'TrainingPair',character,race,job,version,action,direction,index,
      files:assets,provenance,geometry:geom,transform};
    const pairId=hash(encoded(core));
    const pair={...core,pairId,...classify(core)};
    immutable(loc('records/'+pairId+'.json'),encoded(pair));
    return pair;
  }
  function capture(character,slot){
    const f='characters/'+id(character)+'/source/training-pairs.json';
    if(!fs.existsSync(at(f)))return [];
    const manifest=readJSON(source(f));
    ensure(manifest.schemaVersion===1&&Array.isArray(manifest.frames),'Manifesto TrainingPair inválido');
    const result=[],seen=new Set();
    for(const item of manifest.frames){
      ensure(item.character===character,'Personagem divergente');
      const final=item.files.pixelArt;
      if(final&&final!==NA){
        ensure(!seen.has(final),'Vínculo ambíguo '+final);
        seen.add(final);
      }
      if(slot&&final!=='characters/'+character+'/sprites/'+slash(slot))continue;
      if(final&&final!==NA){
        ensure(final.startsWith('characters/'+character+'/sprites/'),'Destino de outro personagem');
        if(!fs.existsSync(source(final))){
          if(slot)continue;
          result.push(register({...item,files:{...item.files,pixelArt:NA,master:NA}}).pairId);
          continue;
        }
      }
      result.push(register(item).pairId);
    }
    return result;
  }
  function list(){
    const checked=new Set();
    return files(loc('records')).map(file=>{
      const item=readJSON(file);
      const {pairId,status,eligibleForTraining,blockers,approval,usageRights,trainingAuthorization,geometryReview,...core}=item;
      ensure(pairId===hash(encoded(core))&&path.basename(file)===pairId+'.json'&&
        encoded(item)===encoded({...core,pairId,...classify(core)}),'Registro TrainingPair adulterado');
      const evidence={},review={};
      for(const [kind,allowed] of Object.entries(decisions)){
        const rel=root+'/reviews/'+pairId+'/'+kind+'.json';
        if(!fs.existsSync(at(rel)))continue;
        const d=readJSON(at(rel));
        ensure(d.schemaVersion===1&&d.pairId===pairId&&d.kind===kind&&allowed.includes(d.decision)&&
          typeof d.reviewer==='string'&&d.reviewer.trim()&&Number.isFinite(Date.parse(d.date))&&
          typeof d.scope==='string'&&d.scope.trim()&&d.evidenceSha256===digest(source(d.evidence)),
          'Decisão inválida '+rel);
        review[kind]=d.decision;
        evidence[kind]={decision:{object:rel,sha256:digest(at(rel))},proof:{object:d.evidence,sha256:d.evidenceSha256}};
      }
      for(const a of Object.values(item.files)){
        if(a===NA)continue;
        const key=a.object+'#'+a.sha256;
        if(!checked.has(key))ensure(digest(at(a.object))===a.sha256,'SHA-256 divergente '+a.object);
        checked.add(key);
      }
      return {...item,...classify(item,review),evidence};
    }).sort((a,b)=>a.character.localeCompare(b.character)||a.action.localeCompare(b.action)||
      a.direction.localeCompare(b.direction)||a.index-b.index);
  }
  function report(){
    const pairs=list(),counts={};
    for(const p of pairs) counts[p.status]=(counts[p.status]??0)+1;
    const summary={schemaVersion:1,records:pairs.length,candidates:pairs.filter(p=>p.geometry!==NA).length,
      eligible:pairs.filter(p=>p.eligibleForTraining).length,counts,trainingStarted:false,ingestionStarted:false};
    const dir=at('reports/training-pairs');
    json(inside(dir,'eligibility.json'),{...summary,recordsById:pairs.map(({pairId,character,action,direction,index,status,eligibleForTraining,blockers})=>
      ({pairId,character,action,direction,index,status,eligibleForTraining,blockers}))});
    const embedded={};
    for(const p of pairs)for(const k of ['cel','pixelArt','preview']){
      const a=p.files[k];
      if(a!==NA)embedded[a.object]??='data:image/png;base64,'+fs.readFileSync(at(a.object)).toString('base64');
    }
    write(inside(dir,'index.html'),pairPanel(pairs,summary,embedded));
    return summary;
  }
  function pack(name){
    ensure(token(name),'Use um nome simples em --name');
    const target=at('reports/training-pairs/packages/'+name);
    ensure(!fs.existsSync(target),'Pacote existente. Escolha um novo nome.');
    const pairs=list(),inventory={};
    ensure(pairs.length,'Biblioteca vazia');
    const copy=a=>{
      if(a===NA)return;
      const dest='objects/'+a.sha256;
      if(!inventory[dest]){
        const data=fs.readFileSync(at(a.object));
        ensure(hash(data)===a.sha256,'SHA-256 alterado durante exportação');
        immutable(inside(target,dest),data);
        inventory[dest]=a.sha256;
      }
      a.object=dest;
    };
    for(const p of pairs){
      Object.values(p.files).forEach(copy);
      for(const d of Object.values(p.evidence)) Object.values(d).forEach(copy);
    }
    const manifest={schemaVersion:1,purpose:'CURATION_ONLY',trainingStarted:false,ingestionStarted:false,pairs};
    const data=encoded(manifest);
    immutable(inside(target,'manifest.json'),data);
    inventory['manifest.json']=hash(data);
    immutable(inside(target,'SHA256SUMS'),Object.entries(inventory).map(([k,v])=>v+'  '+k+'\n').join(''));
    return {folder:slash(path.relative(base,target)),records:pairs.length,manifestSha256:hash(data)};
  }
  return {register,capture,list,report,pack};
}

export function pairCommand(command,o){
  const lib=library();
  if(command==='pairs-history'){
    const {records,excluded}=historicalPairs();
    for(const r of records)lib.register(r,false);
    json(inside(ROOT,root+'/historical-exclusions.json'),{schemaVersion:1,excluded,
      styleOnly:'orc-v1.guardrails-v11',reason:'Sem guia 3D pareado comprovado'});
  }else if(command==='pairs-capture')lib.capture(o.id);
  else if(command==='pairs-export')return lib.pack(o.name);
  else if(command!=='pairs-report')throw Error('Comando de pares desconhecido');
  return lib.report();
}
