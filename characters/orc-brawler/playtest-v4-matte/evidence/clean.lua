local s=app.activeSprite
local d=app.params.dir.."/"
assert(s.tags[3].name=="back_r" and s.tags[3].fromFrame.frameNumber==33)
local f=38
local count=0
for _,layer in ipairs(s.layers) do
 local cel=layer:cel(f)
 if cel then
  local im=cel.image:clone()
  for it in im:pixels() do
   local x,y=it.x+cel.position.x,it.y+cel.position.y
   local pc=app.pixelColor
   local rgb=pc.rgbaR(it())*65536+pc.rgbaG(it())*256+pc.rgbaB(it())
   if x>=45 and x<=49 and y>=57 and y<=72 and (rgb==0x87898c or rgb==0x6f7175) and pc.rgbaA(it())==255 then
    it(0)
    count=count+1
   end
  end
  cel.image=im
 end
end
assert(count==40,tostring(count))
s:saveAs(d.."Walk.aseprite")
