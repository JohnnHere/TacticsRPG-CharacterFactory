import fs from 'node:fs'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {enclosedMatteCandidates as scan} from '../../src/guardrails.mjs'
const read = f => PNG.sync.read(fs.readFileSync(f))
const a='characters/orc-archer/v1/surgical-v1/', b='characters/orc-brawler/'
function verify(source,clean,expected) {
  const before=read(source),after=read(clean)
  const regions=scan(before)
  assert.equal(regions.length,1)
  assert.equal(regions[0].pixels,expected)
  assert.deepEqual(scan(after),[])
  assert.equal(before.width,after.width)
  assert.equal(before.height,after.height)
  const mask=[]
  for(let i=0;i<before.data.length;i+=4){
    if(before.data.readUInt32LE(i)===after.data.readUInt32LE(i))continue
    assert.equal(after.data[i+3],0)
    assert.ok(['87898cff','6f7175ff'].includes(before.data.toString('hex',i,i+4)))
    mask.push([(i/4)%before.width,Math.floor(i/4/before.width)])
  }
  assert.equal(mask.length,expected)
  return {source,clean,regions,mask}
}
const checks=[verify(a+'pass-01/Idle.png',a+'Idle.png',77),verify(b+'playtest-v4/package/Walk/orc_walk_back_r_05.png',b+'matte-review-v4/orc_walk_back_r_05.png',40)]
assert.deepEqual(read(a+'Idle.png').data,read(a+'reopened-idle.png').data)
const audit=[]
for(const dir of [b+'playtest-v3/package',b+'playtest-v4/package','dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior']){
  const hits=[]
  let frames=0
  for(const f of fs.readdirSync(dir,{recursive:true}).filter(x=>x.endsWith('.png'))){
    const im=read(dir+'/'+f)
    if(![128,256].includes(im.width)||im.height!==im.width)continue
    frames++
    const regions=scan(im)
    if(regions.length)hits.push({f,regions})
  }
  audit.push({dir,frames,hits})
}
console.log(audit.map(({dir,frames,hits})=>[dir,frames,hits.length]))
fs.writeFileSync('reports/matte-review/results.json',JSON.stringify({audit,checks},null,2)+'\n')
