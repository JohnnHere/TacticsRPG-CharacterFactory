import fs from 'node:fs';
import path from 'node:path';
import {ROOT,readJSON} from '../src/core.mjs';
import {decode} from '../src/images.mjs';
const dir=path.join(ROOT,'experiments/pixel-here-v2');
const read=f=>readJSON(path.join(dir,f+'.json'));
const m=read('mcp'), w=read('W11'), b=read('B3');
const rows=[];
function pic(file,label,size=128,rect){
  const data=fs.readFileSync(file),{image}=decode(file);
  const marker=rect?'<i style="left:'+rect[0]/image.width*100+'%;top:'+rect[1]/image.height*100+'%;width:'+(1+rect[2]-rect[0])/image.width*100+'%;height:'+(1+rect[3]-rect[1])/image.height*100+'%"></i>':'';
  return '<figure><div style="width:'+size+'px"><img alt="'+label+'" src="data:image/png;base64,'+data.toString('base64')+'">'+marker+'</div><figcaption>'+label+'</figcaption></figure>';
}
const local=(f,...args)=>pic(path.join(dir,f),...args);
const hist=(clip,i,label,size,mark)=>pic(path.join(ROOT,'dist',clip.args.input_source[i].split('/dist/')[1]),label,size,mark?clip.metrics[i][1]:null);
const section=(title,items,body)=>rows.push('<section><h3>'+title+'</h3><article>'+items.join('')+'</article><p>'+body+'</p></section>');
section('Referências e ensaio em 1×',[hist(w[0],0,'Warrior V11'),hist(b[0],0,'Brawler V3'),local('control/frames/ProbeOrc_Idle_front_r_00.png','Manequim V2')],'Idle frontal direito · O ensaio usa o kit mínimo. A largura dos ombros, a guarda e a roupa ainda distinguem o Brawler histórico.');
section('O efeito de declarar o material',[
 local('retarget/blender_eval/renders_3d/idle_combat_front_r_00/cel_rgba.png','Guia 3D',192),
 local('style/00.png','Tipo genérico',192),local('mapped/00.png','Pele identificada',192)
],'Mesma pose e paleta de 15 cores. Sem material_type, a pele recebeu marrons da paleta global. Com o tipo explícito, o motor aplicou a rampa oliva.');
const times=m.master.v.durations_ms;
section('Idle da biblioteca · 2.200 ms',times.map((t,i)=>local('control/frames/ProbeOrc_Idle_front_r_0'+i+'.png','F0'+i+' · '+t+' ms')),'Cinco imagens distintas. O controle usa alturas de 118 a 120 px. A auditoria temporal passou e a de imagem alertou para o piso de 16 cores.');
section('Como ler os alertas de anatomia',[hist(w[3],5,'V11 · F05',256,true),hist(b[10],0,'V3 · F00',128,true),hist(b[10],1,'V3 · F01',128,true)],'Os retângulos mostram a região classificada como cabeça. No Warrior, o detector isolou a ponta da espada. No Brawler de costas, a área estimada salta de 331 para 585 px. A causa continua em revisão.');
section('Archer C01 · conceito pendente',[pic(path.join(ROOT,'characters/orc-archer/v1/C01/molde.png'),'Molde',224),pic(path.join(ROOT,'characters/orc-archer/v1/C01/nano_raw.png'),'Bruto histórico',224)],'Miniaturas de referência. O capuz e a fivela são visíveis. Não há clipe nativo para medir continuidade, paleta final ou escala em jogo.');
const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ensaio MCP V2</title><style>body{margin:0;font:14px/1.45 system-ui;color:var(--foreground,inherit)}section{border-top:1px solid var(--border,#8886);padding:8px 0}article{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}figure{margin:0;text-align:center;font-size:12px}figure div{position:relative;background:#868686;max-width:100%}img{display:block;width:100%;image-rendering:pixelated}i{position:absolute;outline:2px solid #ffbc42}p,h3{margin:8px 0}figcaption{padding:4px}</style>'+rows.join('')+'</html>';
fs.writeFileSync(path.join(dir,'comparison.html'),html);
