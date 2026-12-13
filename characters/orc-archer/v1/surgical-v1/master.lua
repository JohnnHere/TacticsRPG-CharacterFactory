local d=app.params.dir.."/"
local a=app.params.action
local s=app.open(d..a.."/"..a..".png")
local body=s.layers[1]
body.name="body"
local cel=s.cels[1]
local im=cel.image:clone()
local ramp={[0x181a20]=0x0c0f12,[0x25282f]=0x181a20,[0x34373d]=0x25282f,[0x46494e]=0x34373d,[0x3a2921]=0x251916,[0x523b2b]=0x3a2921,[0x6b4e36]=0x523b2b,[0x866445]=0x6b4e36,[0x748b36]=0x5e7b2c,[0x5e7b2c]=0x4d6b26,[0x4d6b26]=0x3a541e,[0x3a541e]=0x2a3f16,[0x2a3f16]=0x1a2910}
local pc=app.pixelColor
for it in im:pixels() do
 local v=it()
 local x,y=it.x+cel.position.x,it.y+cel.position.y
 local rgb=(pc.rgbaR(v)<<16)+(pc.rgbaG(v)<<8)+pc.rgbaB(v)
 if a=="Idle" and x>=35 and x<=45 and y>=56 and y<=79 and (rgb==0x87898c or rgb==0x6f7175) then it(0)
 elseif a=="Defeat" and ramp[rgb] then
  local t=ramp[rgb]
  it(pc.rgba(t>>16,(t>>8)&255,t&255,255))
 end
end
cel.image=im
local rear=s:newLayer()
rear.name="weaponBack"
rear.stackIndex=1
s:newLayer().name="weaponFront"
s:newLayer().name="handFront"
s.frames[1].duration=tonumber(app.params.ms)/1000
s:newTag(1,1).name=a.."_front_r_"..(a=="Idle" and "00" or "04")
s:saveAs(d..a..".aseprite")
s:close()
local reopened=app.open(d..a..".aseprite")
assert(#reopened.layers==4)
reopened:saveCopyAs(d..a..".png")
reopened:close()

