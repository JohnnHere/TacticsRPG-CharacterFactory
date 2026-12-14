const fs=require('fs'),assert=require('assert/strict'),d=__dirname+'/',img=p=>require('pngjs').PNG.sync.read(fs.readFileSync(d+p+'.png')).data;
const a=img('old'),b=img('new'),frame='orc_defeat_front_r_04',size=128*128*4;
assert.equal(a.length,20*size);assert.equal(b.length,a.length)
for(const [data,name] of [[a,'../playtest-v4-matte/package/Defeat/'+frame],[b,frame]]) assert(data.subarray(size*4,size*5).equals(img(name)))
const l=require('./old.json'),r=require('./new.json')
assert.deepEqual(l.meta.layers,r.meta.layers);assert.deepEqual(l.meta.frameTags,r.meta.frameTags);assert.deepEqual(l.frames.map(f=>f.duration),r.frames.map(f=>f.duration))
const changes=[]
for(let j=0;j<a.length;j+=4)if(a.readUInt32BE(j)!=b.readUInt32BE(j)){
let x=j/4%128,y=Math.floor(j/512)%128
assert(Math.floor(j/size)==4&&x>=88&&x<=98&&y>=100&&y<=113&&a[j+3]==255&&b[j+3]==255&&a[j+1]>a[j]&&a[j+1]>a[j+2])
changes.push([x,y,a.toString('hex',j,j+3),b.toString('hex',j,j+3)])
}
assert(changes.length);console.log(changes.length, [...new Set(changes.map(c=>c[2]))],r.frames.slice(0,5).map(f=>f.duration))
fs.writeFileSync(d+'diff.json',JSON.stringify({frame,changed:changes.length,unchangedFrames:19,alphaChanges:0,changes},null,2))
