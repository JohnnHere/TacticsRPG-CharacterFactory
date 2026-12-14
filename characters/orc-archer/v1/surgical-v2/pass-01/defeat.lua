local d=app.params.dir.."/"
local a=app.params.action
local s=app.open(d..a.."/"..a..".png")
local body=s.layers[1]
body.name="body"
local cel=s.cels[1]
local im=cel.image:clone()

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


