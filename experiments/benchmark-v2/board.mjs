import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f+'.json')));
const png=f=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,f+'.png')).toString('base64');
const {poses}=read('sources'),metrics=read('metrics');
const order=[
 ['K4','v2','A · Local V2','Prototipagem'],
 ['M8','external','C · Externo','Produção assistida'],
 ['Q2','b1','A · B1','Prototipagem'],
 ['R6','anchor','D · Âncora','Estilo aprovado'],
 ['T9','hybrid','B · Híbrido v10','Experimental']
];
const data=order.map(([id,k,label,decision])=>({id,label,decision,variants:['common','native'].map(v=>{
 const m=metrics[k][v];
 return {images:poses.map(f=>png(v+'/'+k+'/'+f)),luma:m.averages.luma,detail:m.averages.detailPct,
   change:m.loop.share*100,qa:m.temporal};
})}));
const floors=['courtyard','grass','mud','ice'].map(k=>png('floors/'+k));
const html=`<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Estudo cego · 01</title>
<style>
body{margin:0;font:14px/1.45 system-ui;color:var(--foreground,#28323a)}
*{box-sizing:border-box}button,select{font:inherit;border:1px solid var(--border,#98a2aa);background:var(--card,#fff);color:inherit;padding:6px 9px;border-radius:6px;cursor:pointer}
button:hover,select:hover{border-color:#32b7a2}button:disabled{opacity:.48}
nav,.line,.track,.zooms,.head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.head{justify-content:space-between}strong,small{letter-spacing:.06em}small{font:600 12px monospace;color:var(--muted-foreground,#758189)}
nav{padding:10px 0}.track{justify-content:space-between;gap:6px}
figure{margin:0;text-align:center}figcaption{font-weight:650;padding:5px}
.tile{background:#797979;image-rendering:pixelated;position:relative;border-radius:4px}
.tile img{display:block;width:128px;height:128px;image-rendering:pixelated}
.tile:before{content:'';inset:0;position:absolute;background:#0001}.tile img{position:relative}
.line{margin:12px 0}.line button.active,button#reveal{color:#052b28;background:#88dcce;border-color:#88dcce;font-weight:600}
.zooms{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.zoom{overflow:auto;display:grid;justify-items:safe center;max-width:100%}
.zoom .tile img{width:384px;height:384px}.zoom .tile{background-size:192px}
h3{font-size:16px;margin:12px 0 4px}p{margin:8px 0}.reveal{margin-top:14px;padding-top:12px;border-top:1px solid var(--border,#98a2aa)}
table{border-collapse:collapse;width:100%;font-size:13px;text-align:right}th,td{padding:6px 4px;border-bottom:1px solid var(--border,#98a2aa)}td:first-child,th:first-child{text-align:left}
#analysis{overflow:auto}.bar{display:inline-block;height:7px;background:#42b6a6;margin-right:5px;vertical-align:middle}
@media(max-width:600px){.zooms{grid-template-columns:1fr}.track{justify-content:center}}
</style>
<div class="head"><strong>PROVING GROUNDS　/　01</strong><small>5 AMOSTRAS　·　128 × 128</small></div>
<nav><select id="pose" aria-label="Pose"><option>Idle · 2,2 s</option><option>Defeat · F04</option></select>
<select id="mode" aria-label="Cores"><option>27 tons comuns</option><option>Cores originais</option></select>
<select id="floor" aria-label="Piso"><option>Pátio</option><option>Grama</option><option>Lama</option><option>Gelo</option><option>Cinza</option></select>
<button id="play">Pausar</button></nav>
<div id="track" class="track"></div>
<div class="line" id="timeline"><small>1×</small></div>
<div class="head"><h3>Inspeção lado a lado · 3×</h3><small>SEM INTERPOLAÇÃO</small></div>
<div class="zooms" id="zooms"></div>
<p>Compare rosto, postura, roupa e estabilidade das sombras. Selecione um quadro para pausar todas as amostras no mesmo instante.</p>
<div class="reveal"><button id="reveal">Revelar métodos e medições</button>
<div id="analysis" hidden></div></div>
<script>
const samples=${JSON.stringify(data)},floors=${JSON.stringify(floors)};
const byId=id=>document.getElementById(id);
const durations=[400,450,500,450,400],picks=[],images=[],buttons=[];
let frame=0,running=true,start=performance.now();
const paused=()=>byId('play').textContent=running?'Pausar':'Reproduzir';
function cell(parent,i,big){
 const box=document.createElement('figure'),img=new Image(),tile=document.createElement('div');
 const cap=document.createElement('figcaption');tile.className='tile';tile.append(img);
 if(big){
   const select=document.createElement('select');select.setAttribute('aria-label','Amostra ampliada');
   samples.forEach(s=>select.add(new Option(s.id)));select.selectedIndex=i;
   select.onchange=()=>{entry.i=select.selectedIndex;paint()};cap.append(select);picks.push(select);
   const wrap=document.createElement('div');wrap.className='zoom';wrap.append(tile);box.append(cap,wrap);
 }else{cap.textContent=samples[i].id;box.append(tile,cap)}
 const entry={i,img,tile};images.push(entry);byId(parent).append(box);
}
samples.forEach((s,i)=>cell('track',i,false));cell('zooms',0,true);cell('zooms',1,true);
durations.forEach((ms,i)=>{const b=document.createElement('button');b.textContent='F0'+i+' · '+ms;b.onclick=()=>{running=false;paused();frame=i;paint()};byId('timeline').append(b);buttons.push(b)});
const mode=()=>byId('mode').selectedIndex;
function paint(){
 const defeat=byId('pose').selectedIndex===1;
 byId('play').disabled=defeat;byId('timeline').style.display=defeat?'none':'flex';
 const bg=floors[byId('floor').selectedIndex];
 for(const {i,img,tile} of images){
   img.src=samples[i].variants[mode()].images[defeat?5:frame];img.alt=samples[i].id;
   tile.style.backgroundImage=bg?'url('+bg+')':'none';
 }
 buttons.forEach((b,i)=>b.classList.toggle('active',i===frame));
}
function tick(){
 if(running&&!byId('pose').selectedIndex){
   let t=(performance.now()-start)%2200,i=0;while(i<4&&t>=durations[i])t-=durations[i++];
   if(frame!==i){frame=i;paint()}
 }
 requestAnimationFrame(tick);
}
byId('play').onclick=()=>{running=!running;start=performance.now()-durations.slice(0,frame).reduce((s,n)=>s+n,0);paused()};
byId('pose').onchange=byId('floor').onchange=paint;
function metrics(){
 const fmt=x=>x.toFixed(1).replace('.',',');
 let rows='<h3>Idle · valores do ciclo selecionado</h3><table><tr><th>ID e método</th><th>Luma</th><th>Detalhe</th><th>Troca F04 → F00</th><th>QA</th></tr>';
 for(const s of samples){
   const r=s.variants[mode()];
   rows+='<tr><td>'+s.id+'　'+s.label+'</td><td>'+fmt(r.luma)+'</td><td>'+fmt(r.detail)+'%</td><td><i class="bar" style="width:'+r.change*2+'px"></i>'+fmt(r.change)+'%</td><td>'+r.qa+'</td></tr>';
 }
 byId('analysis').innerHTML=rows+'</table><p>A, em duas variantes, e B compartilham os passes 3D. C usou outra base e retoques. D é o Warrior V11, referência estética. O coque é histórico e continua rejeitado.</p><p>Detalhe mede transições internas. A troca de pixels inclui movimento. O veredito temporal considera a paleta de referência também na visualização original.</p>';
}
byId('mode').onchange=()=>{paint();metrics()};
byId('reveal').onclick=()=>{const a=byId('analysis');a.hidden=!a.hidden;metrics();byId('reveal').textContent=a.hidden?'Revelar métodos e medições':'Ocultar métodos e medições'};
paint();tick();
function center(){document.querySelectorAll('.zoom').forEach(n=>n.scrollLeft=(n.scrollWidth-n.clientWidth)/2)}
center();window.addEventListener('resize',center);
</script></html>`;
fs.writeFileSync(path.join(dir,'blind.html'),html);
