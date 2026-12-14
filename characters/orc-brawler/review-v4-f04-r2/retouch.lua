local d=app.params.dir.."/"
local s=app.open(d.."../playtest-v4-matte/masters/Defeat.aseprite")
assert(s.layers[1].name=="body" and #s.frames==20)
local cel=s.layers[1]:cel(5)
local im=cel.image:clone()
local rows={"....77777..","...7333337.","..733334437",".7333444437",".7334444437","73334443337","73333333327","72333332227","72222222227","78822222287","2788888887.","2277999772.",".22377722..","..222222..."}
local colors={0x1a2910,0x2a3f16,0x3a541e,0x4d6b26,0x5e7b2c,0x748b36,0x0c0f12,0x36171f,0x230e16}
for j,row in ipairs(rows) do
 for i=1,#row do
  local col=colors[tonumber(row:sub(i,i))]
  if col then
   local x,y=87+i-cel.position.x,99+j-cel.position.y
   local p=im:getPixel(x,y)
   assert(app.pixelColor.rgbaA(p)==255 and app.pixelColor.rgbaG(p)>app.pixelColor.rgbaR(p) and app.pixelColor.rgbaG(p)>app.pixelColor.rgbaB(p),i..","..j)
   im:drawPixel(x,y,app.pixelColor.rgba(col>>16,(col>>8)&255,col&255,255))
  end
 end
end
cel.image=im
s:saveAs(d.."Defeat.aseprite")
s:close()
local r=app.open(d.."Defeat.aseprite")
local pic=Image(r.spec)
pic:drawSprite(r,5)
pic:saveAs(d.."orc_defeat_front_r_04.png")
r:close()


