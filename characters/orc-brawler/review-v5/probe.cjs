const fs=require('fs'),{PNG}=require('pngjs')
let n=0, list=[]
for(let a of ['Idle','Walk','AttackUnarmed','Hit','Defeat'])for(let d of ['front_r','front_l','back_r','back_l'])for(let i=0;i<(a=='Walk'?(d.startsWith('front')?16:8):5);i++){
let f=a+'/orc_'+(a=='AttackUnarmed'?'unarmed':a.toLowerCase())+'_'+d+'_'+String(i).padStart(2,'0')+'.png',p=PNG.sync.read(fs.readFileSync('characters/orc-brawler/playtest-v4-matte/package/'+f)),k=p.data
let t=k.findIndex((v,j)=>j%4==3&&v>0)>>9,lo=127,hi=0
for(let y=t;y<=t+3;y++)for(let x=0;x<128;x++)if(k[4*(128*y+x)+3]){lo=Math.min(lo,x);hi=Math.max(hi,x)}
let mid=Math.floor((lo+hi)/2)
let cols=[]
for(let j=0;j<12;j++){
let s=''
for(let x=mid-12;x<=mid+12;x++){let m=4*((j+t)*128+x),[r,g,b,alpha]=k.subarray(m,m+4);s+=!alpha?' ':g>r&&g>b?'g':r>g*1.6?'b':r<25?'#':'-'}
cols.push(s)}
list.push({n:n++,f,t,mid,cols})
}
fs.writeFileSync(__dirname+'/heads.json',JSON.stringify(list))
console.log(list.slice(0,108).map(x=>x.n+':'+x.mid+','+x.t).join(' '))
for(let j of [0,5,10,15,20,36,52,60,69,74,79,84])console.log(j,list[j].cols.join('\n'))
