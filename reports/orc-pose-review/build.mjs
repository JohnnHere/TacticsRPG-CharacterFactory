import fs from 'node:fs'
import {PNG} from 'pngjs'
import {compareDefeatPose} from '../../src/guardrails.mjs'
const output='reports/orc-pose-review/'
const data=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64')
const defs=['dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior','characters/orc-brawler/playtest-v4-matte/package','characters/orc-brawler/review-v5/package','characters/orc-archer/v1/surgical-v2','characters/orc-archer/v1/surgical-v3']
const sprite=(i,a)=>defs[i]+'/'+(i<3?a+'/orc_'+a.toLowerCase()+'_front_r_'+(a==='Idle'?'00':'04'):a)+'.png'
const grid=(items,a,zoom,top,height,left=0,width=128)=>'<div class="row">'+items.map(([i,name])=>'<figure><figcaption>'+name+'</figcaption><div class="crop" style="width:'+width*zoom+'px;height:'+height*zoom+'px"><img style="width:'+128*zoom+'px;left:-'+left*zoom+'px;top:-'+top*zoom+'px" src="'+data(sprite(i,a))+'"></div></figure>').join('')+'</div>'
let html='<!doctype html><meta charset="utf-8"><title>Orcs · revisão de pose</title><style>body{font:14px system-ui;color:#e8edf0;background:#18202a;margin:10px}h3{font-size:15px;margin:14px 0 5px}figcaption{padding:4px;font-size:13px}figure{margin:0;text-align:center}.row{display:flex;gap:6px;flex-wrap:wrap}.crop{background:#556371;overflow:hidden}img{display:block;position:relative;image-rendering:pixelated}summary{cursor:pointer;padding:10px 0}small{color:#c6d0da}</style>'
html+='<h3>Archer · direção da queda</h3>'+grid([[3,'Anterior'],[4,'Corrigido']], 'Defeat', 2,73,55)
html+='<h3>Brawler · cabeça e faixa</h3>'+grid([[1,'Anterior'],[2,'Corrigido'],[4,'Archer · referência anatômica']], 'Idle',5,6,35,45,40)
html+=grid([[1,'Queda anterior'],[2,'Queda corrigida']], 'Defeat', 4,83,45,53,74)
html+='<h3>Comparação em 1× · Proving Grounds</h3>'
for(const tile of ['mud','ice']){
 const floor=data('references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_'+tile+'_a.png')
 html+='<div class="row">'+[[0,'Warrior V11'],[2,'Brawler V5'],[4,'Archer V1']].map(([i,label])=>'<figure><figcaption>'+label+'</figcaption><div style="background-image:url('+floor+');width:128px;height:56px;overflow:hidden"><img style="top:-72px" src="'+data(sprite(i,'Defeat'))+'"></div></figure>').join('')+'</div>'
}
html+='<details><summary>Quadros inteiros em 3× e guia 3D do Archer</summary>'
for(const state of ['Idle','Defeat'])html+=grid([[0,'Warrior V11'],[2,'Brawler V5'],[4,'Archer V1']],state,3,0,128)
html+='<img width="512" src="'+data(defs[4]+'/molde.png')+'"></details>'
fs.writeFileSync(output+'index.html',html)
const summary=defs.map((_,i)=>({file:sprite(i,'Defeat'),...compareDefeatPose(PNG.sync.read(fs.readFileSync(sprite(i,'Defeat'))),'front_r')}))
fs.writeFileSync(output+'projection.json',JSON.stringify(summary,null,2))
console.log(summary.map(v=>[v.status,v.outside.length]))
