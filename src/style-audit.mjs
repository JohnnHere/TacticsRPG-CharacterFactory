import fs from 'node:fs';
import path from 'node:path';
import {ROOT,inside,slash,hash,readJSON,write,isLevel3Reference,canonicalPackageTreeSha256} from './core.mjs';
import {analyzeImagePixels,classifyMaterialBucket,GUARDRAIL_PROFILES} from './guardrails.mjs';
import {decode} from './images.mjs';
import {warriorRoot,orcPalette,registryPath} from './style-profiles.mjs';
import {styleBoard} from './style-board.mjs';

const at = rel => inside(ROOT,rel);
const rel = file => slash(path.relative(ROOT,file));
const read = file => readJSON(at(file));
const round = n => +n.toFixed(3);
const mean = values => round(values.reduce((a,b)=>a+b,0)/values.length);
const pct = (count,total) => total ? round(100*count/total) : 0;
const add = (obj,key,n=1) => { obj[key]=(obj[key]??0)+n; };

export function measureFrame(image) {
  const {width:w,height:h,data:d}=image;
  const stats=analyzeImagePixels(image);
  if(!stats.bbox) throw Error('Quadro vazio');
  const {bbox:b,opaque,semiAlpha,lightDelta}=stats;
  let changes=0,pairs=0,exact=0,lumaSum=0;
  const colors={}, silhouette=Array(8).fill(0), lumaBins=Array(8).fill(0);
  const filled=i=>d[i+3]>0;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    if(!filled(i)) continue;
    const rgb=d.readUIntBE(i,3);
    const key='#'+rgb.toString(16).padStart(6,'0').toUpperCase();
    add(colors,key);
    silhouette[Math.floor((y-b.minY)*8/b.h)]++;
    const luma=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
    lumaSum+=luma;
    lumaBins[Math.min(7,Math.floor(luma/32))]++;
    if(rgb===0x0c0f12 && (x===0 || y===0 || x===w-1 || y===h-1 ||
      !filled(i-4)||!filled(i+4)||!filled(i-w*4)||!filled(i+w*4))) exact++;
    if(x && filled(i-4)){pairs++; if(rgb!==d.readUIntBE(i-4,3)) changes++;}
    if(y && filled(i-4*w)){pairs++; if(rgb!==d.readUIntBE(i-4*w,3)) changes++;}
  }
  const pixels=opaque+semiAlpha;
  return {colors,lumaBins,pixels,semiAlpha,height:b.h,width:b.w,aspect:round(b.w/b.h),
    canvasPct:pct(pixels,w*h),fillPct:pct(pixels,b.w*b.h),detailPct:pct(changes,pairs),
    inkPct:pct(exact,stats.border.total),darkPct:stats.border.darkPct,
    luma:round(lumaSum/pixels),saturation:stats.sat.avg,dx:lightDelta.dx,dy:lightDelta.dy,
    silhouette:silhouette.map(n=>pct(n,pixels))};
}

function aggregate(frames,ramps) {
  const counts={}, lumaBins=Array(8).fill(0), materialPixels={};
  for(const frame of frames){
    for(const [hex,n] of Object.entries(frame.colors)) add(counts,hex,n);
    frame.lumaBins.forEach((n,i)=>lumaBins[i]+=n);
  }
  const total=frames.reduce((n,f)=>n+f.pixels,0);
  for(const [hex,n] of Object.entries(counts)) {
    const family=Object.keys(ramps).find(k=>ramps[k].includes(hex))??'other';
    add(materialPixels,family,n);
  }
  const means={};
  for(const k of ['height','width','aspect','pixels','canvasPct','fillPct','detailPct','inkPct','darkPct','luma','saturation','dx','dy'])
    means[k]=mean(frames.map(f=>f[k]));
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const inferredRamps={};
  const luma=([r,g,b])=>.2126*r+.7152*g+.0722*b;
  const rgb=h=>Buffer.from(h.slice(1),'hex');
  for(const h of Object.keys(counts).sort((a,b)=>luma(rgb(a))-luma(rgb(b)))){
    const family=classifyMaterialBucket(...rgb(h));
    (inferredRamps[family]??=[]).push(h);
  }
  return {frames:frames.length,means,colors:sorted.length,palette:Object.fromEntries(sorted),inferredRamps,
    lumaBinsPct:lumaBins.map(n=>pct(n,total)), silhouettePct:lumaBins.map((_,i)=>mean(frames.map(f=>f.silhouette[i]))),
    materialPct:Object.fromEntries(Object.entries(materialPixels).map(([k,n])=>[k,pct(n,total)])),
    upperLeftMatches:frames.filter(f=>f.dx<=GUARDRAIL_PROFILES.character.lightDxTolerance && f.dy<0).length,
    semiAlpha:frames.reduce((n,f)=>n+f.semiAlpha,0)};
}

function analyze(label,role,clips,ramps,source) {
  const groups={},timing={},inputs={};
  for(const [key,clip] of Object.entries(clips)) {
    const action=key.split('/').at(-1);
    const ms=clip.map(f=>f.durationMs);
    if(!ms.length || ms.some(n=>!(n>0))) throw Error('Ritmo inválido '+key);
    const frames=clip.map(f=>{
      const {image,sha256}=decode(at(f.png));
      if(f.sha256 && sha256!==f.sha256) throw Error('Hash divergente '+f.png);
      inputs[f.png]=sha256;
      return measureFrame(image);
    });
    timing[key]={ms,totalMs:ms.reduce((a,b)=>a+b,0),heightRange:[Math.min(...frames.map(f=>f.height)),Math.max(...frames.map(f=>f.height))]};
    (groups[action]??=[]).push(...frames);
  }
  const states=Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,aggregate(v,ramps)]));
  const frame=(clips['front_r/Idle']??clips.Idle)[0].png;
  return {label,role,source,frame,states,timing,inputs};
}

function packaged(label,role,root,ramps,expectedHash) {
  const file=path.join(root,'factory-manifest.json');
  if(hash(fs.readFileSync(file))!==expectedHash) throw Error('Manifesto divergente '+label);
  const entries=Object.entries(readJSON(file).clips).map(([key,clip])=>{
    const frames=clip.frames.map((f,i)=>{
      if(f.durationMs!==clip.durationsMs[i]) throw Error('Duração divergente '+key);
      const prefix='Assets/Resources/Characters/'+path.basename(root)+'/';
      if(!f.file.startsWith(prefix)) throw Error('Caminho fora do pacote '+f.file);
      return {png:rel(inside(root,f.file.slice(prefix.length))),durationMs:f.durationMs};
    });
    return [key,frames];
  });
  return analyze(label,role,Object.fromEntries(entries),ramps,rel(file));
}

export function styleAudit(){
  const {root,anchor}=warriorRoot();
  const ref=read(registryPath).profiles.find(p=>p.id==='race/orc' && p.version===1).reference;
  const palette=orcPalette(ref,root);
  const characters=[packaged('Warrior V11','style-anchor',root,palette.ramps,anchor.manifestSha256)];
  for(const version of ['playtest-v3','playtest-v4']){
    const history=read('characters/orc-brawler/'+version+'/history.json');
    const base=at('dist/orc-brawler/'+version+'/Assets/Resources/Characters/OrcBrawler');
    if(canonicalPackageTreeSha256(base).packageTreeSha256!==history.packageTreeSha256)
      throw Error('Pacote divergente '+version);
    characters.push(packaged('Brawler '+version.slice(-2).toUpperCase(),'experimental',base,palette.ramps,history.manifestSha256));
  }
  const studies=[];
  for(const name of fs.readdirSync(at('characters')).sort()){
    const folder='characters/'+name+'/source/studies';
    if(!fs.existsSync(at(folder+'/Idle/clip.json'))) continue;
    const clips={};
    for(const state of ['Idle','Walk']){
      const p=folder+'/'+state+'/clip.json';
      if(fs.existsSync(at(p))) clips[state]=read(p).frames;
    }
    studies.push(analyze(name,isLevel3Reference(name)?'blocked-audit-only':'study',clips,palette.ramps,folder));
  }
  const c01='characters/orc-archer/v1/C01/nano_raw.png';
  const {image,sha256}=decode(at(c01));
  const report={schemaVersion:2,palette,characters,studies,
    excluded:[{id:'orc-archer',path:c01,sha256,canvas:[image.width,image.height],reason:'C01 é conceito com fundo, sem clipe nativo.'},
      {id:'undead-01',reason:'Sem clipe nativo disponível.'}]};
  write(at('reports/style-v2/audit.json'),JSON.stringify(report)+'\n');
  write(at('reports/style-v2/board.html'),styleBoard(report));
  return {board:'reports/style-v2/board.html',audit:'reports/style-v2/audit.json',
    packages:characters.map(c=>({name:c.label,clips:Object.keys(c.timing).length,frames:Object.keys(c.inputs).length,idle:c.states.Idle.means})),
    studies:studies.length};
}
