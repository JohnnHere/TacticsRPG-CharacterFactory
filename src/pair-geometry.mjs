import {measure} from './images.mjs';

export const missing='UNAVAILABLE';
const round=n=>+n.toFixed(3);
const joints=['head','shoulder.R','shoulder.L','elbow.R','elbow.L','wrist.R','wrist.L','hip','knee.R','knee.L','foot.R','foot.L'];
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const pixel=(im,x,y)=>x>=0&&x<im.width&&y>=0&&y<im.height&&im.data[4*(y*im.width+x)+3]>0;

// The archived perspective camera looks along +Y. Check the projection against
// Blender's own screen-space measurement before accepting any inferred joint.
export function brawlerProjection(shot,camera,size){
  const bones=shot.skeleton;
  if(!bones) return Object.fromEntries(['shoulder','elbow','fist'].map(k=>
    [k==='fist'?'fist.R':k+'.R',shot.right_arm_128[k].map(v=>v*size/128)]));
  const angle=camera.pitch_deg*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  function project([x,y,z]){
    z-=camera.target_z;
    const f=size*shot.lens_mm/36/(camera.distance+c*y-s*z);
    return [size/2+f*x,size/2-f*(s*y+c*z)].map(round);
  }
  const pts={head:project(bones.head[1]),hip:project(bones.pelvis[0])};
  for(const side of ['R','L']){
    for(const [key,bone] of Object.entries({shoulder:'upper_arm',elbow:'forearm',wrist:'hand',knee:'shin',foot:'foot'}))
      pts[key+'.'+side]=project(bones[bone+'.'+side][0]);
  }
  for(const k of ['shoulder','elbow']){
    if(pts[k+'.R'].some((v,i)=>Math.abs(v*128/size-shot.right_arm_128[k][i])>.15))
      throw Error('Projeção sem correspondência em '+shot.id);
  }
  return pts;
}

export function geometry(guide,final,{guidePoints={},finalPoints={},groundY,guideDirection,direction,transform}={}){
  const a=measure(guide),b=measure(final);
  if(!a.contentHeight||!b.contentHeight||!a.transparent||!b.transparent)
    throw Error('A comparação exige duas silhuetas com alfa e fundo transparente.');
  const scale=b.contentHeight/a.contentHeight;
  const dx=(b.left+b.right+1-scale*(a.left+a.right+1))/2;
  const dy=b.bottom+1-scale*(a.bottom+1);
  const mx=x=>Math.floor((x+.5-dx)/scale),my=y=>Math.floor((y+.5-dy)/scale);
  let union=0,both=0,flipped=0,mirrorUnion=0;
  const pixels=[];
  const pad=Math.ceil((a.right-a.left+1)*scale);
  for(let y=b.top;y<=b.bottom;y++) for(let x=Math.min(0,b.left-pad);x<=Math.max(final.width,b.right+pad);x++){
    const g=pixel(guide,mx(x),my(y)),m=pixel(guide,mx(b.left+b.right-x),my(y)),p=pixel(final,x,y);
    if(p) pixels.push([x+.5,y+.5]);
    if(p||g) union++;
    if(p&&g) both++;
    if(p||m) mirrorUnion++;
    if(p&&m) flipped++;
  }
  const iou=round(both/union),mirrorIoU=round(flipped/mirrorUnion);
  const issues=[],landmarks={};
  if(iou<.60) issues.push('LOW_IOU');
  if(guideDirection&&guideDirection!==direction) issues.push('DIRECTION_CONFLICT');
  if(mirrorIoU>iou+.10) issues.push('CHECK_ORIENTATION');
  if(Number.isInteger(groundY)&&groundY!==b.bottom) issues.push('GROUND_Y');
  const aspectRatio=round((b.right-b.left+1)/((a.right-a.left+1)*scale));
  if(Math.abs(1-aspectRatio)>.30) issues.push('ASPECT_DRIFT');
  const mapped=Array.isArray(transform);
  let transformIoU;
  if(mapped){
    const [u,v,w,r,s,t]=transform,det=u*s-v*r;
    if(det<0) issues.push('REFLECTION');
    let hits=0,total=0;
    for(let y=0;y<final.height;y++)for(let x=0;x<final.width;x++){
      const X=x+.5-w,Y=y+.5-t;
      const g=pixel(guide,Math.floor((s*X-v*Y)/det),Math.floor((u*Y-r*X)/det));
      const p=pixel(final,x,y);
      if(g||p)total++;
      if(g&&p)hits++;
    }
    transformIoU=round(hits/total);
    if(transformIoU<.60)issues.push('TRANSFORM_DRIFT');
  }
  for(const k of new Set([...joints,...Object.keys(guidePoints)])){
    const p=guidePoints[k],q=finalPoints[k];
    if(!point(p)){landmarks[k]=missing;continue;}
    const [u,v,w,r,s,t]=mapped?transform:[scale,0,dx,0,scale,dy];
    const x=u*p[0]+v*p[1]+w,y=r*p[0]+s*p[1]+t;
    let near=Infinity;
    for(const [u,v] of pixels) near=Math.min(near,(x-u)**2+(y-v)**2);
    const outside=round(Math.sqrt(near)),delta=point(q)?round(Math.hypot(x-q[0],y-q[1])):missing;
    if(outside>final.height*.04||delta>final.height*.04) issues.push('JOINT_'+k);
    landmarks[k]={guide:p,projected:[round(x),round(y)],observed:point(q)?q:missing,delta,outside};
  }
  return {method:'alpha-bbox-v1',guide:a,final:b,groundY:groundY??missing,...(mapped?{transformIoU}:{}),
    diagnosticTransform:{scale:round(scale),dx:round(dx),dy:round(dy)},aspectRatio,iou,mirrorIoU,
    orientation:{declared:direction,guide:guideDirection??missing,verified:false},
    landmarks,issues,verified:false};
}
