local dir=app.params.dir.."/"
local ink=0x0c0f12
local function c(n) return app.pixelColor.rgba((n>>16)&255,(n>>8)&255,n&255,255) end
local function asset(id,w,h,draw)
 local s=Sprite(w,h,ColorMode.RGB)
 s.layers[1].name=id
 local im=s.cels[1].image
 local function dot(x,y,col) im:drawPixel(x,y,c(col)) end
 draw(dot)
 local original=im:clone()
 for y=1,h-2 do
  for x=1,w-2 do
   if original:getPixel(x,y)==0 then
    for _,p in ipairs({{0,-1},{0,1},{-1,0},{1,0}}) do
     local v=original:getPixel(x+p[1],y+p[2])
     if v~=0 and v~=c(ink) then dot(x,y,ink) end
    end
   end
  end
 end
 s:saveAs(dir..id..".aseprite")
 s:close()
 app.open(dir..id..".aseprite"):saveCopyAs(dir..id..".png")
 app.activeSprite:close()
end
asset("trail-bow",40,96,function(dot)
 for y=4,91 do dot(8,y,ink) end
 for y=3,92 do
  local t=math.min(y-3,92-y)
  local x=math.floor(8+21*math.sin(t*math.pi/89)-3*math.sin(t*math.pi/22)+.5)
  local r=t<4 and 1 or (t<12 and 2 or 3)
  local band=(t>=6 and t<=9) or (t>=31 and t<=34)
  for j=-r,r do
   local v=math.abs(j)==r and ink or (j<0 and 0x986444 or j==0 and 0x70432c or 0x402920)
   if math.abs(j)<r and band then v=j<0 and 0xa2a4a7 or 0x46494e end
   if t>=37 and math.abs(j)<r then v=(t+j)%4==0 and 0x7d403b or 0x36171f end
   if t==0 then v=ink end
   dot(x+j,y,v)
  end
 end
end)
asset("trail-arrow",64,16,function(dot)
 for x=3,58 do
  for y=7,9 do dot(x,y,y==8 and 0x986444 or ink) end
 end
 for x=2,15 do
  local h=math.min(4,16-x,math.floor((x+2)/2))
  for j=-h,h do if j~=0 then dot(x,8+j,math.abs(j)==h and ink or j<0 and 0x7d403b or 0x4b2226) end end
 end
 for x=50,61 do
  local h=math.floor((62-x)*.42)
  for j=-h,h do dot(x,8+j,math.abs(j)==h and ink or j<0 and 0xa2a4a7 or 0x46494e) end
 end
end)

