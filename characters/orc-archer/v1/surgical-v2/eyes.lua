local d=app.params.dir.."/"
local s=app.open(d.."../surgical-v1/Idle.aseprite")
local cel=s.layers[2]:cel(1)
local im=cel.image:clone()
local function px(x,y,v)
 im:drawPixel(x-cel.position.x,y-cel.position.y,app.pixelColor.rgba(v>>16,(v>>8)&255,v&255,255))
end
local ink=0x0c0f12
for _,x in ipairs({62,63,64,70,71}) do px(x,19,ink) end
px(62,20,ink)
px(63,20,0xa2a4a7)
px(64,20,0xe5e4e0)
px(65,20,ink)
px(64,21,0x1a2910)
px(70,20,ink)
px(71,20,0xa2a4a7)
px(72,20,ink)
cel.image=im
s:saveAs(d.."Idle.aseprite")
s:close()
app.open(d.."Idle.aseprite"):saveCopyAs(d.."Idle.png")

