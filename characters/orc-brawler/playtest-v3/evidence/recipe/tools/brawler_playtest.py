"""Rebuild the playtest package from the saved Blender guides, V3 punch and Nano Banana sheets."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,numpy as np
root=Path(__file__).resolve().parents[1]
o=root.parent/'Projetos Unity/TacticsRPG/Assets/Resources/Characters/OrcWarrior'
src=root/'outputs/dual_mode_surgical_poc/OrcBrawler'
out=root/'outputs/brawler_playtest_v3'
ev=out/'evidence'
ev.mkdir(exist_ok=True,parents=True)
guide=out/'guides'
guide.mkdir(exist_ok=True)
raw=ev/'nano'
raw.mkdir(exist_ok=True)
views=['front_r','front_l','back_r','back_l']
names={'Idle':'idle','Walk':'walk','AttackUnarmed':'unarmed','Hit':'hit','Defeat':'defeat'}
clips=json.loads((o/'factory-manifest.json').read_text())['clips']
def timings(act,v):return clips[v+'/'+act]['durationsMs']
def pilot(act,v,i):return Image.open(o/act/f'orc_{names[act]}_{v}_{i:02}.png').convert('RGBA')
def anchor(v):return Image.open(src/f'mode2_nano_banana_3d_guided/OrcBrawler_NB_3DGuided_{v}.png').convert('RGBA')
def grid(frames,cols,size=128,bg='#505359'):
 a=Image.new('RGB',(size*cols,size*((len(frames)+cols-1)//cols)),bg)
 for i,f in enumerate(frames):
  f=f.convert('RGBA').resize((size,size),0)
  a.paste(f,(size*(i%cols),size*(i//cols)),f)
 return a
from pixel_here.palettes import relative_luminance,save_gpl_palette
from scipy import ndimage as ndi
from pixel_here.shield.masterize import remove_bg_with_cavities,downsample_medoid_grid
def colors(im):
 a=np.asarray(im)
 return set(map(tuple,a[a[...,3]>0,:3]))
def lumin(im):
 a=np.asarray(im)
 return float(np.mean(relative_luminance(a[a[...,3]>0,:3])))
def luma(im):
 a=np.asarray(im)
 return float(np.mean(a[a[...,3]>0,:3]@[.2126,.7152,.0722]))
war=np.array(sorted(set.union(*(colors(pilot('Idle',v,i)) for v in views for i in range(5))),key=lambda c:np.dot(c,[.2126,.7152,.0722])),np.uint8)
wrgb=war.astype(float)
lum=wrgb@[.2126,.7152,.0722]
ink=war[0]
green=(wrgb[:,1]>wrgb[:,0]*1.09)&(wrgb[:,1]>wrgb[:,2])
neutral=(np.ptp(wrgb,axis=1)<=12)
red=(wrgb[:,0]>wrgb[:,1]*1.8)&~neutral
leather=~(green|neutral|red)
def colorize(im,exposure=1,direction=.18):
 a=np.array(im.convert('RGBA'))
 alpha=a[:,:,3]>127
 cc,n=ndi.label(alpha,np.ones((3,3)))
 alpha&=np.bincount(cc.ravel())[cc]>4
 a[~alpha]=0
 y,x=np.where(alpha)
 rgb=a[y,x,:3].astype(float)
 Y=rgb@[.2126,.7152,.0722]
 R,G,B=rgb.T
 green_px=(G>R*1.045)&(G>B*1.2)
 brown=(R>G*1.09)&(R>B*1.15)
 red_px=brown&((G*1.10<B)|(R>G*1.8))
 gray=~(brown|green_px)
 loc=(x-x.mean())/38
 Y=((Y-60)*1.13+60)*exposure*(1-direction*loc)
 if im.width==96:Y*=1-.008*(y-y.mean())
 Y[green_px]*=.86
 Y[brown]*=.88
 idx=np.zeros(len(x),int)
 for sel,rampid in [(gray,neutral),(green_px,green),(brown&~red_px,leather),(red_px,red)]:
  if not np.any(sel): continue
  opts=np.where(rampid | (np.arange(len(war))==0))[0]
  idx[sel]=opts[np.argmin(abs(Y[sel,None]-lum[opts]),axis=1)]
 a[y,x,:3]=war[idx]
 a[alpha&~ndi.binary_erosion(alpha),:3]=ink
 return Image.fromarray(a)
def balance(im,v,action,i):
 ref=pilot(action,v,i)
 target=np.clip(lumin(ref),.160,.182)
 # Calibrate mean reflected light against the corresponding frame, keeping hue ramps separate.
 direction=.18
 if action=="Defeat" and v=="back_r":
  direction=[.18,.29,.55,.55,.45][i]
 if (action,v,i) in [('Hit','front_l',1),('Hit','back_l',2),('Defeat','front_r',4)]:
  direction=.4 if action=='Hit' and v=='front_l' else .33
 choices=[colorize(im,e,direction) for e in [.72,.76,.8,.84,.88,.92,.96,1.,1.04,1.08,1.12,1.16]]
 return min(choices,key=lambda pic:abs(lumin(pic)-target))

from pixel_here.aseprite.bridge import pack_to_aseprite,unpack_aseprite
from pixel_here.shield.masterize import _shift_sprite_x
pkg=out/'package'
masters=out/'masters'
work=out/'work'
for d in [pkg,masters,work]:d.mkdir(exist_ok=True)
pa=save_gpl_palette(war,ev/'OrcWarrior_v11.gpl',name="OrcWarrior V11 • 27")
def png(a,v,i):return pkg/a/f'orc_{names[a]}_{v}_{i:02}.png'
def breathe(v,i):
 # Surface displacement follows the projected clavicles and chest of the Blender pose.
 shots=json.loads((guide/('Walk_'+v)/'render_manifest.json').read_text())['shots']
 poses=[s for s in shots if s['pose']=='Idle']
 tex=np.array(anchor(v))

 def span(s):
  return np.mean([s['skeleton']['upper_arm.R'][0][2]-s['skeleton']['head'][0][2], s['skeleton']['upper_arm.L'][0][2]-s['skeleton']['head'][0][2]])
 peak=span(poses[2])-span(poses[0])
 level=(span(poses[i])-span(poses[0]))/peak
 im=np.zeros_like(tex)
 # Orthographic points on the anterior relief. Resolve folds at the belt by depth.
 dep=ndi.distance_transform_edt(tex[:,:,3]>0)
 y,x=np.where(tex[:,:,3]>0)
 z=dep[y,x]
 w=np.clip((71-y)/34,0,1)
 dy=np.rint(level*w*(1.77+.42*np.minimum(z/10,1))).astype(int)
 dx=np.rint(level*w*np.clip((x-64)/26,-1,1)*np.clip((y-33)/9,0,1)*.8).astype(int)
 # Align the arm stance to the actual camera-space displacement of both wrists.
 if v.startswith("front"):
  joints=poses[0]["skeleton"]
  for side,sign in [("R",-1),("L",1)]:
   tx=64+59*joints["hand."+side][0][0]
   source=64+sign*29
   hand_weight=np.clip((sign*(x-64)-16)/10,0,1)*np.clip((y-40)/31,0,1)*np.clip((98-y)/8,0,1)
   dx+=np.rint(np.clip(tx-source,-4,4)*hand_weight).astype(int)
   dy+=np.rint((-1 if side=="R" else 1)*2.5*hand_weight).astype(int)
 order=np.argsort(z)
 im[(y-dy)[order],(x+dx)[order]]=tex[y[order],x[order]]
 gaps=ndi.binary_closing(im[:,:,3]>0,iterations=1)&(im[:,:,3]==0)
 take=ndi.distance_transform_edt(im[:,:,3]==0,return_distances=False,return_indices=True)
 im[gaps]=im[tuple(take[:,gaps])]
 return Image.fromarray(im)
def pack(a):
 frames=[];dur=[];tags=[]
 if a=='Portrait':
  frames=[pkg/'portrait.png'];dur=[400]
 else:
  for v in views:
   ms=timings(a,v)
   tags.append(dict(name=v,from_frame=len(frames)+1,to_frame=len(frames)+len(ms)))
   frames.extend(png(a,v,i) for i in range(len(ms)));dur.extend(ms)
 size=96 if a=='Portrait' else 128
 layers=[]
 if size==128:
  for layer in ['body','ink']:
   paths=[]
   for k,p in enumerate(frames):
    rgba=np.array(Image.open(p));inkmask=np.all(rgba[:,:,:3]==ink,axis=2)
    rgba[inkmask if layer=='body' else ~inkmask]=0
    fp=work/f'{layer}_{k}.png'
    Image.fromarray(rgba).save(fp);paths.append(str(fp))
   layers.append(dict(name=layer,frames=paths))
 else: layers=[dict(name='portrait',frames=[str(p) for p in frames])]
 path=masters/f'{a}.aseprite'
 pack_to_aseprite(path,layers=layers,durations_ms=dur,tags=tags,palette_gpl=pa,pivot=(size//2,126 if size==128 else 48))
 meta=unpack_aseprite(path,work/('check_'+a))
 assert meta['durations_ms']==dur
 assert [(x['name'],x['from_frame'],x['to_frame']) for x in meta['tags']]==[(x['name'],x['from_frame']-1,x['to_frame']-1) for x in tags],meta['tags']
 for p,f in zip(frames,meta['frames'],strict=True):
  decoded=Image.open(f['path']).convert('RGBA')
  assert np.array_equal(np.array(decoded),np.array(Image.open(p))),p
  decoded.save(p)
 print(a,len(frames),'RGBA OK',flush=True)
def cool_shadows(im):
 # Keep lit skin green. Use the Warrior's cool darks at contacts with ink.
 a=np.array(im)
 mask=a[:,:,3]>0
 rgb=a[mask,:3].astype(float)
 budget=(np.ptp(rgb,axis=1)/rgb.max(axis=1)).sum()-.448*len(rgb)
 if budget<=0:return im
 dist=ndi.distance_transform_edt(mask & (a[:,:,:3]!=ink).any(axis=2))
 for old,new in [(5,6),(1,2),(3,2),(4,6),(10,9)]:
  y,x=np.where(mask & (a[:,:,:3]==war[old]).all(axis=2))
  saving=np.ptp(wrgb[old])/wrgb[old].max()-np.ptp(wrgb[new])/wrgb[new].max()
  pick=np.argsort(dist[y,x]-.002*y-.001*x)[:int(np.ceil(budget/saving))]
  a[y[pick],x[pick],:3]=war[new]
  budget-=len(pick)*saving
  if budget<=0:break
 return Image.fromarray(a)

def harden_clusters(im):
 # Join isolated intermediate tones to the larger adjacent cluster.
 # The contour, alpha, highlight points and opaque local extrema stay intact.
 from pixel_here.postproc.grid import estimate_mixel_score
 a=np.array(im)
 for _ in range(3):
  if estimate_mixel_score(a)<=.075:break
  rgb=a[:,:,:3].astype(float)
  inside=ndi.binary_erosion(a[:,:,3]>0)
  score=np.zeros(inside.shape)
  picked=a.copy()
  for axis in (0,1):
   low,high=[np.roll(rgb,k,axis) for k in (-1,1)]
   delta=((low-high)**2).sum(axis=2)
   error=((rgb-(low+high)*.5)**2).sum(axis=2)
   mid=inside & (delta>45**2) & (error<.15**2*delta)
   y,x=np.where(mid)
   around=rgb[y[:,None]+np.repeat([-1,0,1],3),x[:,None]+np.tile([-1,0,1],3)]
   for side in (low,high):
    candidate=side[y,x]
    votes=(around==candidate[:,None]).all(axis=2).sum(axis=1)
    quality=votes-np.linalg.norm(candidate-rgb[y,x],axis=1)/100
    use=(quality>score[y,x]) & (votes>=2) & (candidate!=ink).any(axis=1)
    r,c=y[use],x[use]
    picked[r,c,:3]=candidate[use]
    score[r,c]=quality[use]
  a=picked
 return Image.fromarray(a)

def saveclip(a,v,frames):
 (pkg/a).mkdir(exist_ok=True)
 assert len(frames)==len(timings(a,v))
 for i,img in enumerate(frames):
  assert img.getbbox()[3]==127,(a,v,i,img.getbbox())
  assert colors(img)<=set(map(tuple,war))
  cool_shadows(harden_clusters(cool_shadows(img))).save(png(a,v,i))
def idle():
 for v in views:
  fs=[balance(breathe(v,i),v,"Idle",0) for i in range(5)]
  print(v,[f.getbbox() for f in fs])
  saveclip("Idle",v,fs)
 pack('Idle')
 portrait=Image.open(src/'mode2_nano_banana_shielded/OrcBrawler_NB_portrait_96.png').convert('RGBA')
 portrait_details(colorize(portrait,.93,.23)).save(pkg/'portrait.png')
 pack('Portrait')

def portrait_details(im):
 # Red cloth, tied hair and knot visible in the standing sprites.
 a=np.array(im)
 y,x=np.indices(a.shape[:2])
 cloth=((y>=20)&(y<=28)&(x>38))|((y>=29)&(y<=42)&(x<=37))
 for src_id,dst_id in [(3,4),(8,11),(12,15)]:
  a[cloth & (a[:,:,:3]==war[src_id]).all(axis=-1),:3]=war[dst_id]
 im=Image.fromarray(a)
 pen=ImageDraw.Draw(im)
 def poly(k,*pts):pen.polygon(pts,fill=tuple(war[k]))
 poly(0,(46,16),(44,13),(39,12),(36,15),(35,12),(38,7),(42,5),(48,5),(51,7),(54,12),(51,14))
 poly(2,(37,12),(39,8),(42,6),(47,6),(51,10),(51,12),(47,14),(44,10),(40,10))
 poly(6,(38,10),(42,6),(46,7),(49,10),(46,9),(43,8))
 poly(9,(40,8),(43,6),(45,7),(42,7))
 poly(4,(45,12),(51,9),(52,11),(47,14))
 poly(11,(45,12),(48,10),(50,10),(46,13))
 poly(15,(48,24),(54,22),(62,22),(54,23))
 return im

def retouch(im,a,v,i):
 if (a,v,i)==('AttackUnarmed','back_l',3):
  pen=ImageDraw.Draw(im)
  pen.polygon([(25,50),(29,47),(36,58),(30,61)],fill=tuple(ink))
  pen.polygon([(26,50),(29,48),(35,58),(30,60)],fill=tuple(war[8]))
  pen.polygon([(26,50),(29,48),(32,53),(28,56)],fill=tuple(war[12]))
  pen.line([(27,50),(29,49)],fill=tuple(war[16]))
  pen.point((29,52),tuple(war[21]))
 if (a,v,i)==('AttackUnarmed','back_l',2):
  # Reconstruct the lit shoulder and carry the leather strap to the same hip as F01/F03.
  pen=ImageDraw.Draw(im)
  def poly(k,*pts):pen.polygon(pts,fill=tuple(war[k]))
  poly(5,(51,59),(68,46),(77,39),(79,31),(85,30),(92,34),(90,42),(84,44),(77,43),(64,55),(57,61))
  poly(10,(51,58),(72,41),(79,34),(84,31),(91,35),(88,39),(81,41),(77,40),(68,49),(58,56))
  poly(14,(57,53),(74,40),(80,35),(78,39),(69,47))
  poly(14,(79,35),(83,31),(88,34),(84,34),(82,37))
  poly(0,(40,36),(47,29),(54,29),(61,38),(56,43),(49,44))
  poly(3,(41,36),(48,30),(54,30),(60,38),(55,42),(50,43))
  poly(8,(42,35),(48,30),(54,31),(58,36),(50,40),(46,36))
  poly(12,(44,34),(49,30),(54,31),(56,34),(50,36))
  poly(16,(45,33),(50,30),(53,31),(50,32))
  poly(6,(50,40),(57,36),(58,38),(54,41))
  poly(0,(57,38),(74,52),(72,58),(55,43))
  poly(3,(57,40),(73,52),(71,56),(56,43))
  poly(8,(58,40),(72,52),(71,53),(57,42))
  poly(0,(25,39),(31,36),(35,48),(29,51))
  poly(8,(26,39),(30,37),(34,48),(30,50))
  poly(12,(26,40),(30,37),(32,43),(28,45))
  poly(16,(26,40),(30,37),(31,39),(27,42))
  pen.point((30,42),tuple(war[21]))
  arr=np.array(im)
  mask=arr[:,:,3]>0
  arr[mask & ~ndi.binary_erosion(mask),:3]=ink
  return Image.fromarray(arr)
 if (a,v,i)==('AttackUnarmed','front_l',2):
  # Hand-pixelled leather cuff and studs missing on the generated contact frame.
  pen=ImageDraw.Draw(im)
  def poly(k,points):
   pen.polygon(points,fill=tuple(war[k])+(255,))
  poly(0,[(27,52),(39,47),(43,47),(47,52),(48,60),(32,62),(31,57)])
  poly(3,[(28,52),(39,48),(43,49),(46,54),(46,59),(33,61),(32,56)])
  poly(8,[(29,52),(40,48),(43,50),(44,55),(33,58),(32,55)])
  poly(12,[(29,53),(31,51),(39,49),(42,50),(42,52),(32,55)])
  poly(16,[(32,52),(37,50),(39,50),(36,52)])
  pen.line([(31,52),(34,55),(35,60)],fill=tuple(war[3]))
  pen.line([(40,49),(43,52),(45,59)],fill=tuple(war[3]))
  for x,y in [(33,53),(41,51),(43,56)]:
   pen.rectangle((x,y,x+1,y+1),fill=tuple(war[6]));pen.point((x,y),fill=tuple(war[21]))
 return im
from hashlib import sha256
def segments(path,rows):
 arr=np.array(Image.open(path).convert("RGB"))
 h,w=arr.shape[:2]
 neutral_bg=np.median(np.vstack([arr[:3].reshape(-1,3),arr[-3:].reshape(-1,3)]),axis=0)
 # Identify entire sprites first. Nominal cells can cut into feet or extended fists.
 solid=np.max(abs(arr-neutral_bg),axis=2)>40
 labels,n=ndi.label(solid,np.ones((3,3)))
 slots={}
 for j,box in enumerate(ndi.find_objects(labels),1):
  ys,xs=box
  if (ys.stop-ys.start)*(xs.stop-xs.start)<w*h/rows/4*.075:continue
  pos=min(rows-1,int((ys.start+ys.stop)*.5/h*rows))*4+min(3,int((xs.start+xs.stop)*.5/w*4))
  if pos in slots:raise ValueError((path.name,pos,box))
  mask=labels[box]==j
  crop=arr[box].copy()
  pad=5
  tile=np.full((len(crop)+pad*2,crop.shape[1]+pad*2,3),neutral_bg,dtype=np.uint8)
  # Keep internal color detail and give Shield a clean sample of the background.
  crop[~ndi.binary_fill_holes(mask)]=neutral_bg
  tile[pad:-pad,pad:-pad]=crop
  slots[pos]=tile
 if len(slots)!=rows*4:raise ValueError((path.name,list(slots)))
 return [slots[i] for i in range(rows*4)]
def prep(tile,height):
 clean,log=remove_bg_with_cavities(tile,delta_rgb=23,fringe_delta_rgb=36,min_cavity_area=9)
 label,n=ndi.label(clean[:,:,3]>0,np.ones((3,3)))
 clean[label!=np.argmax(np.bincount(label.ravel())[1:])+1]=0
 small,_=downsample_medoid_grid(clean,target_standing_height=int(height),ground_y=127)
 return Image.fromarray(small)
def move(im,dx):
 l,t,r,b=im.getbbox(); dx=int(np.clip(round(dx),1-l,127-r))
 return Image.fromarray(_shift_sprite_x(np.asarray(im),dx))
def foot(im):
 ys,xs=np.where(np.asarray(im)[97:,:,3]>0)
 return float(np.mean(xs))
def mid(im,y0,y1):
 ys,xs=np.where(np.asarray(im)[y0:y1,:,3]>0)
 return float(np.median(xs))
def source_frames(v,action):
 p=raw/f'{v}_{action}_raw.png'
 rows=3 if action=='actions' else len(timings('Walk',v))//4
 cells=segments(p,rows)
 cache=work/(sha256(p.read_bytes()).hexdigest()[:16]+'-v1')
 cache.mkdir(exist_ok=True)
 frames=[]
 for i,tile in enumerate(cells):
  if action=='actions':
   a,j=([('AttackUnarmed',j) for j in [0,1,2,3]]+[('Hit',j) for j in [1,2,3,4]]+[('Defeat',j) for j in [1,2,3,4]])[i]
  else:a,j='Walk',i
  ref=pilot(a,v,j)
  height=127-ref.getbbox()[1]
  if a=='Walk':height=int(np.clip(height-1,115,121))
  elif a=='Defeat':
   height=min(height,119)
   if j==4:height=round(121*(tile.shape[0]-10)/(tile.shape[1]-10))
  else:height=int(np.clip(height-2,110,120))
  target=cache/f'{i}-{height}.png'
  if not target.exists():prep(tile,height).save(target)
  im=Image.open(target).convert('RGBA')
  frames.append(im)
 return frames
def attack_anchor(i):
 return Image.open(src/'anim_surgical_attack_unarmed_v3/shielded_attack_unarmed'/f'OrcBrawler_AttackUnarmed_{i:02}.png').convert("RGBA")
def actions(v):
 actions=source_frames(v,'actions')
 base=Image.open(png("Idle",v,0)).convert("RGBA")
 for a,sequence in [('AttackUnarmed',[0,1,2,3,7]),('Hit',[0,4,5,6,7]),('Defeat',[6,8,9,10,11])]:
  frames=[]
  for i,j in enumerate(sequence):
   im=actions[j]
   if a!='Defeat' and i in (0,4):
    frames.append(base);continue
   if a=='AttackUnarmed' and v=='front_r':
    im=attack_anchor(i)
   if a!='Defeat' or i==0:
    im=move(im,foot(base)-foot(im))
   frames.append(retouch(balance(im,v,a,i),a,v,i))
  saveclip(a,v,frames)
def walk(v):
 frames=source_frames(v,'walk')
 fs=[]
 for i,im in enumerate(frames):
  im=move(im,64-mid(im,58,76))
  fs.append(balance(im,v,'Walk',i))
 saveclip('Walk',v,fs)
def view_qa(v):
 seq=[Image.open(png(a,v,i)).convert('RGBA') for a in ['Idle','Hit','AttackUnarmed','Defeat','Walk'] for i in range(len(timings(a,v)))]
 grid(seq,5,128).save(out/f'review_{v}.png')

if __name__ == "__main__":
    idle()
    for v in views:
        walk(v)
        actions(v)
        view_qa(v)
    for action in ("Walk","AttackUnarmed","Hit","Defeat"):
        pack(action)
    assert set.union(*(colors(Image.open(p)) for p in pkg.rglob("*.png"))) == set(map(tuple,war))

