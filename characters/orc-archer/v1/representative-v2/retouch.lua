-- Retouch existing posed cels. No resampling, transforms or changes to coverage.
local base=app.params.root.."/characters/orc-archer/v1/"
local out=base.."representative-v2/"
local name="masters/attack_bow_front_r.aseprite"
local s=app.open(base.."representative-v1/"..name)
local body=s.layers[2]
assert(body.name=="body" and s.layers[4].name=="handFront")
local function lookup(c,x,y)
 return c.image:getPixel(x-c.position.x,y-c.position.y)
end
local ref=body:cel(8)
local function hex(str)
 local n=tonumber(str,16)
 return app.pixelColor.rgba(n>>16,(n>>8)&255,n&255,255)
end
local function ramp(src,dst)
 local t={}
 for i,v in ipairs(src) do t[hex(v)]=hex(dst[i]) end
 return t
end
local greens={"1A2910","2A3F16","3A541E","4D6B26","5E7B2C","748B36"}
local raised=ramp(greens,{"1A2910","1A2910","2A3F16","3A541E","4D6B26","5E7B2C"})
local far=ramp(greens,{"1A2910","1A2910","2A3F16","2A3F16","3A541E","4D6B26"})
local glove=ramp({"34373D","25282F","46494E","523B2B","6B4E36"},{"3A2921","251916","523B2B","523B2B","523B2B"})
local function shade(i,x,y,p)
 local q=lookup(ref,x,(i==6 and y<=98) and y-1 or y)
 local fixed=false
 -- The poses share head and torso registration. Preserve all hand and elbow overlaps.
 if y<=93 or (y<=98 and x>=113 and x<=140) then fixed=true end
 if y>=129 and (y>=156 or (x>=108 and x<=150)) then fixed=true end
 -- Outer flap and edge of the glove overlap in Idle. Keep the original hem outline.
 if y>=134 and y<156 and x<108 and p~=hex("0C0F12") and not raised[q] and x>=104 then fixed=true end
 if y>=129 and y<156 and x>150 and i>=2 and i<=5 and not raised[q] and x<155 then fixed=true end
 if i>=2 and i<=5 then
  local bound=({[2]=116,[3]=124,[4]=124,[5]=114})[i]
  if y>=112 and (i==3 or i==4) then bound=115 end
  if y>=123 then bound=111 end
  if y>=94 and y<129 and x>=bound and x<=143 then fixed=true end
 end
 if fixed and app.pixelColor.rgbaA(q)>0 then return q end
 if (i==3 or i==4) and y<=112 then
  if x>=106 and x<=119 and y>=100 and glove[p] then return glove[p] end
  if x>=143 then return far[p] or p end
  return raised[p] or p
 end
 if (i==2 or i==5) and x>=148 then return raised[p] or p end
 return p
end
for i=1,6 do
 local c=body:cel(i+1)
 local im=c.image:clone()
 for it in im:pixels() do
  if app.pixelColor.rgbaA(it())>0 then it(shade(i,it.x+c.position.x,it.y+c.position.y,it())) end
 end
 c.image=im
 local h=s.layers[4]:cel(i+1)
 local hi=h.image:clone()
 for it in hi:pixels() do
  if app.pixelColor.rgbaA(it())>0 then it(lookup(c,it.x+h.position.x,it.y+h.position.y)) end
 end
 h.image=hi
end
s:saveAs(out..name)
s:close()
s=app.open(out..name)
local function export(path,mask)
 for j,l in ipairs(s.layers) do l.isVisible=mask[j] end
 for f=1,8 do
  local flat=Image(s.spec)
  flat:drawSprite(s,f)
  flat:saveAs(out..path..string.format("_front_r_%02d.png",f-1))
 end
end
export("package/AttackBow/orc_archer_bow",{true,true,true,true})
export("package_body_only/orc_archer_bow_body",{false,true,false,true})
export("package_weapons_only/orc_archer_bow_weapons",{true,false,true,false})
s:close()
print("Reopened and exported 8 x 3 frames")
