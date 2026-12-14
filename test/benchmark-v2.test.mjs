import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,hash,readJSON,files} from '../src/core.mjs';
import {decode} from '../src/images.mjs';
const dir=path.join(ROOT,'experiments/benchmark-v2');
const at=f=>path.join(dir,f);
const read=f=>readJSON(at(f+'.json'));
const {poses,methods,sources}=read('sources');
const qa=read('protocol'),m=read('metrics');
test('inventário integral e amostra limitada a Idle e Defeat F04',()=>{
  const entries=fs.readFileSync(at('SHA256SUMS'),'utf8').trim().split('\n');
  assert.equal(entries.length,files(dir).length-1);
  for(const line of entries){
    const [expected,file]=line.split('  ');
    assert.equal(hash(fs.readFileSync(at(file))),expected,file);
  }
  assert.equal(poses.length,6);
  assert.equal(poses.at(-1),'Defeat_front_r_04');
  assert.equal(methods.length,5);
  for(const [file,record] of Object.entries(sources)){
    assert.equal(hash(fs.readFileSync(at(file))),record.sha256);
    if(record.source.startsWith('factory/'))assert.equal(hash(fs.readFileSync(path.join(ROOT,record.source.slice(8)))),record.sha256);
  }
});
test('a medição comum preserva o alfa e usa somente a paleta de 27 tons',()=>{
  const allowed=new Set(qa.application.style_profile.palette_hex.map(h=>parseInt(h.slice(1),16)));
  assert.equal(allowed.size,27);
  for(const method of methods)for(const [i,pose] of poses.entries()){
    const f=method+'/'+pose+'.png';
    const before=decode(at('native/'+f)).image,after=decode(at('common/'+f)).image;
    assert.equal(hash(fs.readFileSync(at('common/'+f))),qa.outputs[method][i].sha256);
    assert.deepEqual([after.width,after.height],[128,128]);
    assert.equal(m[method].common.stats[i].shaRGBA,hash(after.data));
    for(let j=0;j<after.data.length;j+=4){
      assert.equal(before.data[j+3],after.data[j+3]);
      if(after.data[j+3])assert.ok(allowed.has(after.data.readUIntBE(j,3)));
    }
  }
});
test('dez auditorias e duas animações com a mesma linha do tempo',()=>{
  for(const variant of ['common','native']){
    for(const method of methods){
      const report=read('qa/'+variant+'/'+method+'/temporal_report');
      assert.equal(report.frame_count,5);
      assert.equal(report.total_duration_ms,2200);
      assert.deepEqual(report.durations_ms,[400,450,500,450,400]);
      assert.equal(report.status,m[method][variant].temporal);
    }
    const png=fs.readFileSync(at('idle-'+variant+'.apng')),durations=[];
    for(let p=8;p<png.length;p+=12+png.readUInt32BE(p)){
      if(png.toString('ascii',p+4,p+8)==='fcTL')
        durations.push(1000*png.readUInt16BE(p+28)/png.readUInt16BE(p+30));
    }
    assert.deepEqual(durations,[400,450,500,450,400]);
  }
  assert.ok(m.nativeDelta.hybrid.every(x=>x.alpha===0));
  assert.equal(m.external.guide,undefined);
  assert.equal(m.anchor.guide,undefined);
});
