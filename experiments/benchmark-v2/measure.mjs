import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {hash,readJSON,json,files,slash,write} from '../../src/core.mjs';
import {decode} from '../../src/images.mjs';
import {measureFrame} from '../../src/style-audit.mjs';
import {geometry} from '../../src/pair-geometry.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const at=f=>path.join(dir,f);
const im=f=>decode(at(f)).image;
const {poses,methods,sources}=readJSON(at('sources.json'));
const palette=readJSON(at('protocol.json')).application.style_profile.palette_hex;
const round=n=>+n.toFixed(4);
const mean=a=>round(a.reduce((s,n)=>s+n,0)/a.length);
const native={},common={},results={};
function difference(a,b){
  let alpha=0,changed=0,union=0;
  assert.equal(a.data.length,b.data.length);
  for(let i=0;i<a.data.length;i+=4){
    if(a.data[i+3]!==b.data[i+3])alpha++;
    if(!a.data[i+3]&&!b.data[i+3])continue;
    union++;
    if(a.data.readUInt32BE(i)!==b.data.readUInt32BE(i))changed++;
  }
  return {alpha,changed,union,share:round(changed/union)};
}
for(const [f,x] of Object.entries(sources))assert.equal(hash(fs.readFileSync(at(f))),x.sha256);
for(const key of methods){
  const row=results[key]={};
  for(const [variant,store] of [['native',native],['common',common]]){
    const frames=store[key]=poses.map(p=>im(variant+'/'+key+'/'+p+'.png'));
    const stats=frames.map((frame,i)=>{
      const m=measureFrame(frame);
      const foreign=Object.entries(m.colors).reduce((n,[hex,x])=>n+(palette.includes(hex)?0:x),0);
      const diff=difference(native[key][i],frame);
      assert.equal(diff.alpha,0);
      if(variant==='common')assert.equal(foreign,0);
      const {colors,silhouette,lumaBins,...metrics}=m;
      return {...metrics,colors:Object.keys(colors).length,foreignPct:round(100*foreign/m.pixels),
        altered:diff.changed,shaRGBA:hash(frame.data)};
    });
    const qa=readJSON(at('qa/'+variant+'/'+key+'/temporal_report.json'));
    const idle=stats.slice(0,5);
    const averages=Object.fromEntries(['height','width','canvasPct','luma','saturation','detailPct','inkPct','foreignPct'].map(k=>[k,mean(idle.map(x=>x[k]))]));
    row[variant]={stats,averages,temporal:qa.status,unionColors:qa.chromatic_summary.clip_union_colors,
      flicker:qa.chromatic_summary.max_aba_flicker_ratio,
      loop:difference(frames[4],frames[0]),adjacent:idle.slice(1).map((_,i)=>difference(frames[i],frames[i+1]))};
  }
  if(['anchor','external'].includes(key))continue;
  row.guide=poses.map((pose,i)=>{
    const guide=im('passes/'+pose+'/cel_rgba.png');
    const m=geometry(guide,native[key][i],{direction:'front_r',guideDirection:'front_r',groundY:126});
    return {pose,iou:m.iou,scale:m.diagnosticTransform.scale,aspect:m.aspectRatio};
  });
  if(key!=='hybrid')row.repeat=[0,5].map(i=>difference(native[key][i],im('repeat/'+key+'/'+poses[i]+'.png')));
}
for(const [variant,frames] of [['native',native],['common',common]])
  results[variant+'Delta']=Object.fromEntries(['v2','hybrid'].map(k=>[k,frames[k].map((f,i)=>difference(f,frames.b1[i]))]));
json(at('metrics.json'),results);
for(const k of methods){
  const x=results[k],n=x.native,c=x.common;
  console.log(k,n.averages,n.unionColors,c.unionColors,n.flicker,c.flicker,c.averages.luma,
   n.loop.share,n.stats[5].height,x.guide?.map(x=>x.iou),x.repeat);
}
console.log(results.nativeDelta.hybrid,results.commonDelta.hybrid);
const sums=files(dir).filter(f=>!f.endsWith('SHA256SUMS')).map(f=>hash(fs.readFileSync(f))+'  '+slash(path.relative(dir,f)));
write(at('SHA256SUMS'),sums.join('\n')+'\n');
