export function pairPanel(pairs,summary,embedded={}){
  const records=pairs.map(p=>({...p,files:Object.fromEntries(Object.entries(p.files).map(([k,a])=>
    [k,a==='UNAVAILABLE'?null:(['cel','pixelArt','preview'].includes(k)&&embedded[a.object])||'../../'+a.object.split('/').map(encodeURIComponent).join('/')]))}));
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Curadoria · TrainingPair V1</title>
  <style>body{margin:0;font:14px/1.5 system-ui;color:var(--foreground,#263646);max-width:1060px}
  header,nav,.grid{display:flex;gap:8px;flex-wrap:wrap}header{margin:12px 0}header div{flex:1;border-left:3px solid #489d92;padding-left:10px}b{display:block;font-size:22px}
  select,button{padding:7px;border-radius:6px;background:var(--secondary,#e4eaea);color:inherit;border:1px solid #83909088;max-width:100%}
  canvas{width:100%;display:block;image-rendering:pixelated;background:#777}figure{margin:0;flex:1;min-width:142px;text-align:center}
  h3{margin:14px 0 4px}p{margin:8px 0}small,code{overflow-wrap:anywhere}#state{color:var(--warning,#97571b);font-weight:bold}td,th{padding:3px 9px;text-align:left;border-bottom:1px solid #87939355}table{border-collapse:collapse;width:100%}a{color:inherit;margin-right:10px}</style>
  <header><div><b>${summary.candidates}</b>candidatos</div><div><b>${summary.counts.RAW??0}</b>brutos</div><div><b>${summary.counts.GEOMETRY_MISMATCH??0}</b>divergências</div><div><b>${summary.eligible}</b>elegíveis</div></header>
  <nav><select id="filter" aria-label="Estado"><option value="">Todos os estados</option></select><select id="pick" aria-label="Quadro"></select><button id="prev" aria-label="Anterior">←</button><button id="next" aria-label="Próximo">→</button></nav>
  <h3 id="name"></h3><div id="state"></div>
  <div class="grid"><figure><canvas id="cel"></canvas>Guia 3D</figure><figure><canvas id="art"></canvas><span id="label"></span></figure><figure id="overlay"><canvas id="diff"></canvas>Sobreposição estimada</figure></div>
  <p id="metrics"></p><p id="note"></p><p id="flags"></p><div id="links"></div>
  <details><summary>Articulações, bloqueios e identificação</summary><table id="points"></table><p id="blocks"></p><code id="digest"></code></details>
  <script>
  const data=${JSON.stringify(records).replaceAll('<','\\u003c')};
  const el=id=>document.getElementById(id),pick=el('pick'),filter=el('filter');
  let subset=[],revision=0;
  for(const state of new Set(data.map(p=>p.status)))filter.add(new Option(state,state));
  function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
  function draw(id,im){const canvas=el(id);canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d',{willReadFrequently:id==='diff'});ctx.drawImage(im,0,0);return ctx}
  async function show(){
    const turn=++revision,p=subset[pick.selectedIndex];if(!p)return;
    const g=p.geometry,raw=g==='UNAVAILABLE';
    el('name').textContent=p.character+' · '+p.version+' · '+p.provenance.shotId;
    el('state').textContent=p.status;
    el('blocks').textContent=p.blockers.join(' · ');el('digest').textContent=p.pairId;
    el('links').replaceChildren();
    for(const key of ['cel','pixelArt','skeleton','depth','materialIds','raw','provenance']){
      if(!p.files[key]||p.files[key].startsWith('data:'))continue;
      const a=document.createElement('a');a.href=p.files[key];a.textContent=key;el('links').append(a)
    }
    el('overlay').hidden=raw;el('label').textContent=raw?'Bruto sem final':'Pixel art final';
    el('metrics').textContent=raw?'Sem quadro final para medir a correspondência.':'IoU '+g.iou+' · espelhada '+g.mirrorIoU+' · escala estimada '+g.diagnosticTransform.scale+' · chão Y '+g.final.bottom+' · alvo '+g.groundY;
    el('flags').textContent=raw?p.provenance.divergence||'':g.issues.join(' · ')||'Sem alerta automático. Revisão anatômica pendente.';
    el('note').textContent=raw?'': 'Verde mostra a interseção. Azul indica apenas guia e rosa apenas arte. Os pontos amarelos são projeções do guia. A distância à silhueta não mede a posição real da articulação.';
    el('points').replaceChildren();
    if(!raw)for(const [key,l] of Object.entries(g.landmarks)){
      const row=el('points').insertRow();row.insertCell().textContent=key;
      row.insertCell().textContent=l==='UNAVAILABLE'?'Sem projeção':l.outside+' px até a máscara';
      row.insertCell().textContent=typeof l.delta==='number'?l.delta+' px de desvio':'Sem anotação final';
    }
    for(const id of ['cel','art','diff'])el(id).width=1;
    const [a,b]=await Promise.all([loadImage(p.files.cel),p.files.pixelArt||p.files.preview?loadImage(p.files.pixelArt||p.files.preview):null]);
    if(turn!==revision)return;
    draw('cel',a);if(b)draw('art',b);if(raw)return;
    const ctx=draw('diff',b),t=g.diagnosticTransform;
    const image=ctx.getImageData(0,0,b.width,b.height);
    ctx.clearRect(0,0,b.width,b.height);ctx.imageSmoothingEnabled=false;
    if(Array.isArray(p.transform)){
      const [u,v,w,r,s,z]=p.transform;
      ctx.setTransform(u,r,v,s,w,z);ctx.drawImage(a,0,0);ctx.resetTransform();
      el('metrics').textContent+=' · IoU da matriz '+g.transformIoU;
    }else ctx.drawImage(a,t.dx,t.dy,a.width*t.scale,a.height*t.scale);
    const mask=ctx.getImageData(0,0,b.width,b.height);
    for(let i=0;i<image.data.length;i+=4){
      const g=mask.data[i+3],f=image.data[i+3];
      if(g||f)image.data.set(g&&f?[39,113,98,255]:g?[93,176,254,255]:[255,129,160,255],i);
    }
    ctx.putImageData(image,0,0);ctx.fillStyle='#ffe56a';
    for(const l of Object.values(g.landmarks))if(l.projected){ctx.beginPath();ctx.arc(...l.projected,1.5,0,2*Math.PI);ctx.fill()}
  }
  const render=()=>show().catch(()=>el('flags').textContent='Abra o painel no navegador a partir da pasta da fábrica para ler os arquivos locais.');
  filter.onchange=()=>{pick.replaceChildren();subset=data.filter(p=>!filter.value||p.status===filter.value);
    subset.forEach(p=>pick.add(new Option(p.provenance.shotId)));
    const first=subset.findIndex(p=>p.provenance.shotId==='Walk_front_r_00');
    if(first>=0)pick.selectedIndex=first;
    render()};
  pick.onchange=render;
  for(const [id,d] of [['prev',-1],['next',1]])el(id).onclick=()=>{pick.selectedIndex=(pick.selectedIndex+d+subset.length)%subset.length;render()};
  filter.onchange();
  </script></html>`;
}
