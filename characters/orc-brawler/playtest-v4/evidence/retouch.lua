local root=app.params.root
local out=root..'tmp/brawler-bald/'
local pc=app.pixelColor
local ink=pc.rgba(12,15,18,255)
local greens={}
for _,c in ipairs{{26,41,16},{42,63,22},{58,84,30},{77,107,38},{94,123,44},{116,139,54}} do table.insert(greens,pc.rgba(c[1],c[2],c[3],255)) end
local function skin(c) return pc.rgbaG(c)>pc.rgbaR(c) and pc.rgbaG(c)>pc.rgbaB(c) end
local function red(c) return pc.rgbaR(c)>1.68*pc.rgbaG(c) end
local function repair(im,n)
 local src=im:clone()
 local function box(x1,y1,x2,y2,fn)
  for y=y1,y2 do for x=x1,x2 do local c=im:getPixel(x,y)
   local v=fn(x,y,c)
   if v~=nil then im:drawPixel(x,y,v) end
  end end
 end
 local function clear(x1,y1,x2,y2)
  box(x1,y1,x2,y2,function(x,y,c) if not skin(c) then return 0 end end)
 end
 local function dome(x,y,rx,ry,bottom)
  box(x-rx,y-ry,x+rx,bottom or y+ry,function(i,j,c)
   local u,v=(i-x)/rx,(j-y)/ry
   if u*u+v*v<=1.042 then
    local h=(u+.36)^2+(v+.44)^2
    return greens[h<.065 and 6 or h<.34 and 5 or h<.77 and 4 or h<1.27 and 3 or h<1.72 and 2 or 1]
   end
  end)
 end
 if n==128 then
  clear(32,2,54,18)
  dome(55,23,12,10,18)
 elseif n==89 or n==91 or n==108 or n==99 then
  if n==89 then clear(18,16,28,36)
  elseif n==99 then clear(10,19,22,38)
  else clear(24,18,35,34) end
 elseif n==94 then clear(99,17,114,37)
 elseif n==96 or n==113 then clear(92,19,107,35)
 elseif n==100 then clear(28,15,40,36)
 elseif n==104 then clear(105,17,118,39)
 elseif n==90 or n>=109 and n<=117 and n~=113 then
  local poses={
   [90]={46,16,59,23,54,28,6,5},
   [109]={69,35,82,45,82,49,6,5},
   [110]={60,39,75,49,69,54,6,6},
   [111]={65,66,80,77,76,83,6,7},
   [112]={85,92,95,102,94,108,5,7},
   [114]={44,35,57,44,47,49,6,5},
   [115]={55,39,69,49,58,54,6,6},
   [116]={49,65,62,75,55,82,7,7},
   [117]={26,95,37,105,28,111,6,7}}
  local a=poses[n]
  if n==111 or n==116 or n==117 or n==112 then
   local bounds=({[111]={65,67,80,79},[116]={48,67,64,78},[117]={21,97,37,106},[112]={84,94,97,103}})[n]
   box(bounds[1],bounds[2],bounds[3],bounds[4],function(x,y,c)
    if not skin(c) and c~=0 then return greens[y<=bounds[2]+3 and 3 or 2] end
   end)
   if n==111 or n==116 then
    box(bounds[1]+2,bounds[2]+1,bounds[3]-1,bounds[4],function(x,y,c) if c==0 then return greens[3] end end)
   end
  else clear(a[1],a[2],a[3],a[4]) end
  dome(a[5],a[6],a[7],a[8])
 elseif n>=119 and n<=122 or n>=124 and n<=127 then
  local poses={
   [119]={62,35,77,49,76,48},[120]={66,41,81,54,81,54},
   [121]={72,59,85,68,85,69},[122]={80,52,93,61,93,63},
   [124]={48,34,63,46,46,47},[125]={42,40,56,51,41,53},
   [126]={39,58,54,69,38,70},[127]={35,53,48,63,34,65}}
  local a=poses[n]
  clear(a[1],a[2],a[3],a[4])
  dome(a[5],a[6],5,5,a[6]-1)
 else
  local back=n>=10 and n<20 or n>=52 and n<68 or n>=78 and n<88 or n>=98 and n<108 or n>=118
  local left=n>=5 and n<10 or n>=15 and n<20 or n>=36 and n<52 or n>=60 and n<68 or n>=73 and n<78 or n>=83 and n<88 or n>=93 and n<98 or n>=103 and n<108 or n==123
  local top=im:shrinkBounds().y
  local y=top
  local x1,x2=127,0
  while x2==0 do
   for x=0,127 do if skin(im:getPixel(x,y)) then x1=math.min(x1,x) x2=math.max(x2,x) end end
   if x2==0 then y=y+1 end
  end
  for j=y+1,y+2 do for x=0,127 do if skin(im:getPixel(x,j)) then x1=math.min(x1,x) x2=math.max(x2,x) end end end
  local mid=(x1+x2)//2+(left and 1 or -1)*(back and 3 or 1)
  local sign=left and 1 or -1
  box(mid-17,top,mid+17,y+10,function(x,j,c)
   local u=(x-mid)*sign
   if j<y or u>=6 and j<=y+(back and 9 or 6) and not skin(c) and not (red(c) and j>=y+5 and u<9) then return 0 end
  end)
  dome(mid,y+6,8,7,y+2)
  box(mid-8,y+3,mid+8,y+7,function(x,j,c)
   local u=(x-mid)*sign
   if u>=4 and u<=7 and not red(c) and not skin(c) and j<=y+5 then return greens[left and 2 or 3] end
  end)
 end
 local stray=({[80]={53,24},[64]={78,22},[65]={77,21},[55]={53,20}})[n]
 if stray then im:drawPixel(stray[1],stray[2],0) end
 local copy=im:clone()
 for y=1,im.height-2 do for x=1,im.width-2 do
  if copy:getPixel(x,y)~=src:getPixel(x,y) then
   for _,off in ipairs{{1,0},{-1,0},{0,1},{0,-1},{0,0}} do
    local i,j=x+off[1],y+off[2]
    local c=copy:getPixel(i,j)
    local edge=false
    for _,b in ipairs{{1,0},{-1,0},{0,1},{0,-1}} do
     local k=copy:getPixel(i+b[1],j+b[2])
     if k~=0 and k~=ink then edge=true end
    end
    if c==0 and edge then im:drawPixel(i,j,ink)
    elseif c==ink and not edge then im:drawPixel(i,j,0) end
   end
  end
 end end
 -- Detached remnants beyond the scalp, checked against the original cels.
 local fleck=({[52]={53,23,54,23},[57]={55,21,56,21},[79]={51,23,53,24},[99]={13,38,17,40},[105]={93,31,94,32}})[n]
 if fleck then box(fleck[1],fleck[2],fleck[3],fleck[4],function() return 0 end) end
 -- Rebalance deep occlusion with cool shadows in the same V11 palette.
 local budget=0
 for it in im:pixels() do
  local c=it()
  if c~=0 then
   local r,g,b=pc.rgbaR(c),pc.rgbaG(c),pc.rgbaB(c)
   local hi=math.max(r,g,b)
   budget=budget+(hi-math.min(r,g,b))/hi-.4504
  end
 end
 local shadow=pc.rgba(24,26,32,255)
 local function tone(old,cap)
  for it in im:pixels() do
   if budget<=0 then return end
   if it()==old and it.y<=cap then
    local r,g,b=pc.rgbaR(old),pc.rgbaG(old),pc.rgbaB(old)
    it(shadow)
    budget=budget-(.75-math.min(r,g,b)/math.max(r,g,b))
   end
  end
 end
 local limit=im:shrinkBounds().y+30
 for _,cap in ipairs{limit,127} do
  tone(greens[1],cap)
  tone(pc.rgba(35,14,22,255),cap)
  tone(pc.rgba(37,25,22,255),cap)
  tone(greens[2],cap)
 end
end
local n=0
for _,state in ipairs{'Idle','Walk','AttackUnarmed','Hit','Defeat','Portrait'} do
 local s=app.open(root..'characters/orc-brawler/playtest-v3/masters/'..state..'.aseprite')
 for i,f in ipairs(s.frames) do
  local im=Image(s.spec)
  im:drawSprite(s,i)
  local old=im:clone()
  repair(im,n)
  for z,l in ipairs(s.layers) do
   local cel=l:cel(i)
   local layer=Image(s.spec)
   layer:drawImage(cel.image,cel.position)
   for it in im:pixels() do
    if it()~=old:getPixel(it.x,it.y) then
     local slot=(it()==ink and state~='Portrait') and 2 or 1
     layer:drawPixel(it.x,it.y,z==slot and it() or 0)
    end
   end
   local b=layer:shrinkBounds()
   cel.image=Image(layer,b)
   cel.position=Point(b.x,b.y)
  end
  local path='portrait.png'
  for _,t in ipairs(s.tags) do
   if state~='Portrait' and i>=t.fromFrame.frameNumber and i<=t.toFrame.frameNumber then
    path=string.format('%s/orc_%s_%s_%02d.png',state,state=='AttackUnarmed' and 'unarmed' or state:lower(),t.name,i-t.fromFrame.frameNumber)
   end
  end
  im:saveAs(out..'package/'..path)
  n=n+1
 end
 s:saveAs(out..'masters/'..state..'.aseprite')
 s:close()
end
assert(n==129)

