import fs from 'node:fs';
import assert from 'node:assert/strict';
import { hash } from '../../../../src/core.mjs';
import { decode } from '../../../../src/images.mjs';
import { fileURLToPath } from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const master=JSON.parse(fs.readFileSync(here+'master.json'));
const images=(dir,folder)=>fs.readdirSync(here+dir+folder).filter(x=>x.endsWith('.png')).sort().map(f=>decode(here+dir+folder+'/'+f).image.data);
for(const [folder,frames] of [['package/AttackBow',master.frames],['package_body_only',master.layersOff.frames],['package_weapons_only',null]]){
 const old=images('../representative-v1/',folder), next=images('',folder);
 assert.equal(next.length,8);
 for(let i=0;i<8;i++){
  if(frames) assert.equal(hash(next[i]),frames[i].rgbaSha256);
  if(!frames||i===0||i===7) assert.equal(hash(next[i]),hash(old[i]));
  for(let j=3;j<next[i].length;j+=4) assert.equal(next[i][j],old[i][j]);
 }
}
const body=images('','package_body_only'), armed=images('','package/AttackBow');
const probes=[];
for(let f=0;f<8;f++){
 let headChanges=0, hiddenMetal=0;
 for(let y=73;y<94;y++)for(let x=115;x<140;x++){
  const j=4*((y+Number(f===0||f===6))*256+x), k=4*(y*256+x);
  if(body[f].readUInt32LE(j)!==body[7].readUInt32LE(k)) headChanges++;
 }
 for(let y=109;y<117;y++)for(let x=128;x<137;x++){
  const j=4*(y*256+x);
  if([0x46494e,0x595b60,0x6f7175].includes(body[f].readUIntBE(j,3)) && body[f].readUInt32LE(j)!==armed[f].readUInt32LE(j)) hiddenMetal++;
 }
 probes.push({f,headChanges,hiddenMetal});
}
// F05 differs from Idle by one outside ink pixel on the right cheek.
assert.equal(probes[5].headChanges,1);
assert.equal(body[5].readUInt32BE(4*(89*256+137)),0x0c0f12ff);
assert.equal(body[7][4*(89*256+137)+3],0);
assert.ok(probes[1].hiddenMetal>0);
console.log(JSON.stringify({master:master.sourceSha256,rgbaMatches:16,unchangedAlpha:24,unchangedEquipment:8,probes},null,2));
