local d = app.params.dir .. "/"
local s = app.open(d .. "../playtest-v4-matte/masters/Defeat.aseprite")
assert(#s.layers == 2 and s.layers[1].name == "body" and s.layers[2].name == "ink" and #s.frames == 20)

local P = app.pixelColor
local ink = P.rgba(0x0c, 0x0f, 0x12, 255)
local pal = {
  ["."] = 0,
  ["#"] = ink,
  ["i"] = P.rgba(0x18, 0x1a, 0x20, 255),
  ["o"] = P.rgba(0x25, 0x28, 0x2f, 255),
  ["1"] = P.rgba(0x1a, 0x29, 0x10, 255),
  ["2"] = P.rgba(0x2a, 0x3f, 0x16, 255),
  ["3"] = P.rgba(0x3a, 0x54, 0x1e, 255),
  ["4"] = P.rgba(0x4d, 0x6b, 0x26, 255),
  ["5"] = P.rgba(0x5e, 0x7b, 0x2c, 255),
  ["a"] = P.rgba(0x23, 0x0e, 0x16, 255),
  ["b"] = P.rgba(0x36, 0x17, 0x1f, 255),
  ["c"] = P.rgba(0x4b, 0x22, 0x26, 255),
  ["d"] = P.rgba(0x63, 0x30, 0x2e, 255),
}

-- x = 80..101 (22 cols), y = 92..116 (25 rows) on frame 5 (orc_defeat_front_r_04)
-- Reconstructs trapezius slope (removing residual topknot hump & horizontal bands),
-- carves dark occiput/nape crease, unifies 3D bald cranium with stepped cel planes,
-- isolates pointed Orc ear, and wraps continuous wine-red cloth headband above shadowed brow.
local patch = {
  "3333332o##............", -- 92
  "233333322##...........", -- 93
  "2233333322##..........", -- 94
  "22233332222##.........", -- 95
  "332223222211###.......", -- 96
  "43332221111122###.....", -- 97
  "3332211iiiiii122##....", -- 98
  "43321i23333221i22##...", -- 99
  "43221i344443321i22##..", -- 100
  "4442124554433321i222#.", -- 101
  "4432i34554443332i2222 ", -- 102
  "232ii344444333321i222 ", -- 103
  "2i34i334443333321i222 ", -- 104
  "oi23ic33333333221iiii ", -- 105
  "oo23icb3333332221iiii ", -- 106
  "oi231cbb333322211iii2 ", -- 107
  "oii22cdcb33222111io22 ", -- 108
  "oio232cdcb22211aaioi2 ", -- 109
  "ooi233accbbb11baa#oii ", -- 110
  "ioo2332accbbbbbaa#oii ", -- 111
  "iio22321aabbbbbaaooio ", -- 112
  "#oi222211iaaaaa1#ooio ", -- 113
  "ioii222111ii11ii###oo ", -- 114
  "o#oii1211ooiiiii##### ", -- 115
  "o#oiiiioo##########   ", -- 116
}

local im = Image(s.spec)
im:drawSprite(s, 5)
local old = im:clone()

for j, row in ipairs(patch) do
  assert(#row == 22, "Invalid row length at " .. tostring(j))
  local y = 91 + j
  for i = 1, 22 do
    local ch = row:sub(i, i)
    if ch ~= " " then
      local col = pal[ch]
      assert(col ~= nil, "Unknown palette symbol: " .. ch)
      im:drawPixel(79 + i, y, col)
    end
  end
end

for z, l in ipairs(s.layers) do
  local cel = l:cel(5)
  local layer = Image(s.spec)
  layer:drawImage(cel.image, cel.position)
  for it in im:pixels() do
    local c = it()
    if c ~= old:getPixel(it.x, it.y) then
      if c == 0 then
        layer:drawPixel(it.x, it.y, 0)
      else
        local slot = (c == ink) and 2 or 1
        layer:drawPixel(it.x, it.y, (z == slot) and c or 0)
      end
    end
  end
  local bounds = layer:shrinkBounds()
  cel.image = Image(layer, bounds)
  cel.position = Point(bounds.x, bounds.y)
end

s:saveAs(d .. "Defeat.aseprite")
s:close()

local r = app.open(d .. "Defeat.aseprite")
local pic = Image(r.spec)
pic:drawSprite(r, 5)
pic:saveAs(d .. "orc_defeat_front_r_04.png")
r:close()
