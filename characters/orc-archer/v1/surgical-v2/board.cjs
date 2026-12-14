const fs=require("fs"),path=require("path"),crypto=require("crypto")
const root=process.cwd(), dir=__dirname
const eq="library/equipment/trail-v1"
function file(p){return "data:image/png;base64,"+fs.readFileSync(p).toString("base64")}
const names=["Warrior V11","Brawler V4 · careca","Archer V1"]
const floors=["grass","courtyard","mud","ice"].map(x=>file("references/tacticsrpg/Assets/Resources/Environment/ProvingGrounds/tile_"+x+"_a.png"))
const html=['<!doctype html><meta charset=utf-8><title>Archer V1</title><style>body{background:#161c24;color:#faf7ed;font:14px system-ui;margin:12px}section{display:flex;gap:5px;width:max-content}figure{margin:0;text-align:center}img{image-rendering:pixelated;display:block}h3{margin:10px 0}p{color:#b5c6d6}article{overflow:auto}figcaption{padding:4px}</style><h2>Orc Archer V1 · revisão 2 · olhos e queda</h2>']
for(const a of ["Idle","Defeat"]){
 const pose=a==="Idle"?"00":"04"
 const rel=a+"/orc_"+a.toLowerCase()+"_front_r_"+pose+".png"
 const images=["dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/"+rel,"characters/orc-brawler/playtest-v4-matte/package/"+rel,path.join(dir,a+".png")].map(file)
 html.push("<h3>"+a+" · front_r · F"+pose+"</h3><article><section>")
 for(let i=0;i<3;i++)html.push('<figure><figcaption>'+names[i]+'</figcaption><img width="384" style="background:#697079" src="'+images[i]+'"></figure>')
 html.push('</section></article><p>1× · Grama, pátio, lama e gelo de Proving Grounds</p>')
 for(let i=0;i<3;i++) html.push('<section>'+floors.map(f=>'<img width="128" style="background-image:url('+f+')" src="'+images[i]+'">').join("")+'<figure>'+names[i]+'</figure></section>')
 html.push('<details><summary>Molde 3D · '+a+'</summary><img width=384 src="'+file(path.join(dir,a==="Idle"?"../C02/molde.png":"molde.png"))+'"></details>')
}
html.push('<h3>Equipamento independente · estudos 3×</h3><section><img width=120 src="'+file(eq+'/trail-bow.png')+'"><figure><img width=192 src="'+file(eq+'/trail-arrow.png')+'"></figure></section>')
fs.writeFileSync(path.join(dir,'review.html'),html.join(''))

